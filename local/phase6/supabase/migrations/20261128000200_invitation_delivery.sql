-- LOCAL CANDIDATE. No accounts or admissions are created by applying this file.
create table familyconnect.invitation_delivery(
 id uuid primary key default gen_random_uuid(),invitation_id uuid unique not null references familyconnect.invitations,
 sender uuid not null references auth.users,network_id uuid not null references familyconnect.networks,
 recipient_email text not null,created_at timestamptz not null default now(),
 status text not null default 'queued' check(status in ('queued','attempting','accepted','uncertain','existing_verified')),
 auth_user uuid references auth.users, attempted_at timestamptz
);
create table familyconnect.invitation_admissions(
 user_id uuid primary key references auth.users, invitation_id uuid not null references familyconnect.invitations,
 policy_version int not null default 1 check(policy_version=1),created_at timestamptz not null default now()
);
create table familyconnect.invitation_intake(
 id uuid primary key default gen_random_uuid(),link_id uuid not null references familyconnect.group_links,
 email text not null check(length(email)<=254 and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
 first_name text not null check(length(first_name) between 1 and 60),last_name text not null check(length(last_name)<=60),
 known_relative text not null default '' check(length(known_relative)<=160),
 status text not null default 'pending' check(status in ('pending','approved','rejected')),
 invitation_id uuid references familyconnect.invitations, created_at timestamptz not null default now(),unique(link_id,email)
);
alter table familyconnect.invitation_delivery enable row level security;
alter table familyconnect.invitation_admissions enable row level security;
alter table familyconnect.invitation_intake enable row level security;
revoke all on familyconnect.invitation_delivery,familyconnect.invitation_admissions,familyconnect.invitation_intake from public,anon,authenticated,service_role;

-- Exact recipient/identity binding; no client flag can confer eligibility.
create function public.fc_invitation_resume(token text) returns jsonb language plpgsql security definer set search_path='' as $$
declare i familyconnect.invitations; u uuid:=auth.uid(); b familyconnect.beta_admissions;
begin
 if u is null then raise exception 'Authentication required';end if;
 perform pg_advisory_xact_lock(hashtextextended(u::text,116));
 select * into i from familyconnect.invitations where token_hash=encode(extensions.digest(token,'sha256'),'hex') for update;
 perform 1 from familyconnect.people where id=i.target_id for update;
 if i.id is null or not exists(select 1 from auth.users where id=u and email_confirmed_at is not null and lower(email)=lower(i.recipient_email) and (banned_until is null or banned_until<=now()))
  or i.approved_by=u or not familyconnect.invitation_review_current(i) then raise exception 'Current approved invitation for your verified email required';end if;
 perform pg_advisory_xact_lock(hashtextextended(i.approved_by::text,116));
 perform 1 from familyconnect.memberships where network_id=i.network_id and user_id=i.approved_by and role='admin' for share;
 if not familyconnect.invitation_review_current(i) then raise exception 'Approval changed';end if;
 select * into b from familyconnect.beta_admissions where user_id=u for update;
 if found then
  if not b.active then raise exception 'Admission suspended; independent operator review required';end if;
 else
  -- Respect any historical operator revocation, even if a row was removed.
  if exists(select 1 from familyconnect.beta_operator_audit where user_id=u and action='revoke') then raise exception 'Admission revoked';end if;
  insert into familyconnect.beta_admissions(user_id,active,can_found,reason) values(u,true,false,'Approved recipient-bound invitation policy v1');
  insert into familyconnect.invitation_admissions(user_id,invitation_id) values(u,i.id);
  insert into familyconnect.audit(actor,action,entity_id) values(u,'invitation_bound_admission',i.id);
 end if;
 return jsonb_build_object('approved',true,'profile_claimed',false);
end$$;
revoke all on function public.fc_invitation_resume(text) from public,anon,service_role;
grant execute on function public.fc_invitation_resume(text) to authenticated;

create function public.fc_invitation_enqueue(token text) returns jsonb language plpgsql security definer set search_path='' as $$
declare i familyconnect.invitations; d familyconnect.invitation_delivery; u uuid:=auth.uid();
begin
 perform pg_advisory_xact_lock(2802001);
 select * into i from familyconnect.invitations where token_hash=encode(extensions.digest(token,'sha256'),'hex') for update;
 if not exists(select 1 from auth.users where id=u and email_confirmed_at is not null and (banned_until is null or banned_until<=now()))
  or not familyconnect.member(i.network_id,array['admin']) or not familyconnect.invitation_review_current(i)
  or lower(i.recipient_email)=(select lower(email) from auth.users where id=u) then raise exception 'Current administrator approval required';end if;
 select * into d from familyconnect.invitation_delivery where invitation_id=i.id;
 if found then return jsonb_build_object('id',d.id,'status',d.status);end if;
 if (select count(*) from familyconnect.invitation_delivery where created_at>now()-interval '1 day')>=20
  or (select count(*) from familyconnect.invitation_delivery where created_at>now()-interval '7 days')>=100
  or (select count(*) from familyconnect.invitation_delivery where network_id=i.network_id and created_at>now()-interval '1 day')>=20
  or (select count(*) from familyconnect.invitation_delivery where sender=u and created_at>now()-interval '1 day')>=10
  or exists(select 1 from familyconnect.invitation_delivery where recipient_email=lower(i.recipient_email) and created_at>now()-interval '1 day')
  then raise exception 'Invitation delivery limit reached; no email requested';end if;
 insert into familyconnect.invitation_delivery(invitation_id,sender,network_id,recipient_email) values(i.id,u,i.network_id,lower(i.recipient_email)) returning * into d;
 return jsonb_build_object('id',d.id,'status',d.status);
end$$;
revoke all on function public.fc_invitation_enqueue(text) from public,anon,service_role;
grant execute on function public.fc_invitation_enqueue(text) to authenticated;

-- Only the private broker can claim an attempt; uncertain sends never retry.
create function public.fc_invitation_delivery_claim(intent uuid,token text) returns jsonb language plpgsql security definer set search_path='' as $$
declare d familyconnect.invitation_delivery;i familyconnect.invitations; a auth.users;
begin
 if auth.role() is distinct from 'service_role' then raise exception 'Private delivery broker required';end if;
 select * into d from familyconnect.invitation_delivery where id=intent for update;
 if d.id is null or d.status<>'queued' then return jsonb_build_object('send',false);end if;
 select * into i from familyconnect.invitations where id=d.invitation_id for update;
 if i.token_hash<>encode(extensions.digest(token,'sha256'),'hex') or not familyconnect.invitation_review_current(i)
  or not familyconnect.beta_active(d.sender) or not exists(select 1 from familyconnect.memberships where user_id=d.sender and network_id=i.network_id and role='admin')
  then raise exception 'Delivery authorization changed';end if;
 select * into a from auth.users where lower(email)=lower(i.recipient_email);
 if a.id is not null and ((a.banned_until is not null and a.banned_until>now()) or exists(select 1 from familyconnect.beta_admissions where user_id=a.id and not active)
  or exists(select 1 from familyconnect.beta_operator_audit where user_id=a.id and action='revoke') and not exists(select 1 from familyconnect.beta_admissions where user_id=a.id and active)) then raise exception 'Recipient requires independent review';end if;
 if a.email_confirmed_at is not null then
  update familyconnect.invitation_delivery set status='existing_verified',auth_user=a.id where id=intent;
  return jsonb_build_object('send',false,'existing_verified',true);
 end if;
 update familyconnect.invitation_delivery set status='attempting',attempted_at=now(),auth_user=a.id where id=intent;
 return jsonb_build_object('send',true,'email',lower(i.recipient_email));
end$$;
create function public.fc_invitation_delivery_result(intent uuid,accepted boolean) returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.role() is distinct from 'service_role' then raise exception 'Private delivery broker required';end if;
 update familyconnect.invitation_delivery set status=case when accepted then 'accepted' else 'uncertain' end where id=intent and status='attempting';
end$$;
revoke all on function public.fc_invitation_delivery_claim(uuid,text),public.fc_invitation_delivery_result(uuid,boolean) from public,anon,authenticated;
grant execute on function public.fc_invitation_delivery_claim(uuid,text),public.fc_invitation_delivery_result(uuid,boolean) to service_role;

-- Anonymous HTTP intake is bounded and reveals no account/profile existence.
-- It cannot provision or send; an administrator must select a profile first.
create function public.fc_invitation_intake_submit(token text,email text,first_name text,last_name text,known_relative text) returns void language plpgsql security definer set search_path='' as $$
declare l familyconnect.group_links;
begin
 if auth.role() is distinct from 'service_role' then raise exception 'Private intake broker required';end if;
 perform pg_advisory_xact_lock(2802002);
 select * into l from familyconnect.group_links where token_hash=encode(extensions.digest(token,'sha256'),'hex') for update;
 if l.id is null or public.fc_group_preview(token)='{}' then raise exception 'Group invitation unavailable';end if;
 if exists(select 1 from familyconnect.invitation_intake r where r.link_id=l.id and r.email=lower(trim(fc_invitation_intake_submit.email))) then return;end if;
 if (select count(*) from familyconnect.invitation_intake where created_at>now()-interval '1 day')>=100
  or (select count(*) from familyconnect.invitation_intake where link_id=l.id)>=100
  or (select count(*) from familyconnect.invitation_intake r where r.email=lower(trim(fc_invitation_intake_submit.email)) and created_at>now()-interval '1 day')>=5
  then raise exception 'Request limit reached';end if;
 insert into familyconnect.invitation_intake(link_id,email,first_name,last_name,known_relative)
 values(l.id,lower(trim(email)),trim(first_name),trim(last_name),trim(known_relative));
end$$;
revoke all on function public.fc_invitation_intake_submit(text,text,text,text,text) from public,anon,authenticated;
grant execute on function public.fc_invitation_intake_submit(text,text,text,text,text) to service_role;

create function public.fc_invitation_intake_review(action text,network uuid,payload jsonb default '{}') returns jsonb language plpgsql security definer set search_path='' as $$
declare r familyconnect.invitation_intake;l familyconnect.group_links;i jsonb;u uuid:=auth.uid();
begin
 if not familyconnect.member(network,array['admin']) then raise exception 'Family administrator required';end if;
 if action='list' then return coalesce((select jsonb_agg(jsonb_build_object('id',x.id,'first',x.first_name,'last',x.last_name,'known',x.known_relative,'status',x.status)) from familyconnect.invitation_intake x join familyconnect.group_links g on g.id=x.link_id where g.network_id=network),'[]');end if;
 select x.* into r from familyconnect.invitation_intake x join familyconnect.group_links g on g.id=x.link_id where x.id=(payload->>'id')::uuid and g.network_id=network for update of x;
 select * into l from familyconnect.group_links where id=r.link_id;
 if r.id is null or r.status<>'pending' or l.revoked_at is not null or l.expires_at<=now()
  or not familyconnect.beta_active(l.creator) or not exists(select 1 from familyconnect.memberships where network_id=network and user_id=l.creator and role in('admin','contributor'))
  or r.email=(select lower(email) from auth.users where id=u) then raise exception 'Cannot review this request';end if;
 if action='reject' then update familyconnect.invitation_intake set status='rejected' where id=r.id;return '{}';end if;
 if action<>'approve' or payload->>'known_adult' is distinct from 'true' then raise exception 'Known adult attestation required';end if;
 if not exists(select 1 from familyconnect.people where id=(payload->>'person')::uuid and network_id=network) then raise exception 'Profile must belong to the requested family';end if;
 i:=public.fc_action('create_invitation',jsonb_build_object('target_id',payload->>'person','inviter_id',payload->>'inviter','email',r.email));
 perform public.fc_action('approve_invitation',jsonb_build_object('id',i->>'id','known_adult',true));
 update familyconnect.invitation_reviews set link_id=l.id where invitation_id=(i->>'id')::uuid;
 update familyconnect.invitation_intake set status='approved',invitation_id=(i->>'id')::uuid where id=r.id;
 return i;
end$$;
revoke all on function public.fc_invitation_intake_review(text,uuid,jsonb) from public,anon,service_role;
grant execute on function public.fc_invitation_intake_review(text,uuid,jsonb) to authenticated;
alter function public.fc_growth(text,jsonb) rename to invitation_growth_previous;
alter function public.invitation_growth_previous(text,jsonb) set schema familyconnect;
revoke all on function familyconnect.invitation_growth_previous(text,jsonb) from public,anon,authenticated,service_role;
create function public.fc_growth(action text,payload jsonb default '{}') returns jsonb language plpgsql security definer set search_path='' as $$
declare j familyconnect.join_requests;l familyconnect.group_links;b familyconnect.group_invitation_bridge;i jsonb;result jsonb;u uuid:=auth.uid();
begin
 if action='review_join' and payload->>'decision'='approve' then
  select * into j from familyconnect.join_requests where id=(payload->>'id')::uuid for update;
  select * into l from familyconnect.group_links where id=j.link_id;
  if j.id is null or j.status='accepted' or j.requester=u or l.network_id is distinct from (payload->>'network')::uuid
   or not familyconnect.member(l.network_id,array['admin']) or l.revoked_at is not null or l.expires_at<=now()
   or not familyconnect.beta_active(l.creator) then raise exception 'Current family administrator required; no self-review';end if;
  if payload->>'known_adult' is distinct from 'true' or nullif(payload->>'person','') is null
   or not exists(select 1 from familyconnect.people where id=(payload->>'person')::uuid and network_id=l.network_id) then
   raise exception 'Select an existing adult profile and attest identity; other cases require independent review';end if;
  select * into b from familyconnect.group_invitation_bridge where request_id=j.id;
  if b.request_id is not null then raise exception 'Request already approved; revoke and review changes separately';end if;
  i:=public.fc_action('create_invitation',jsonb_build_object('target_id',payload->>'person','inviter_id',payload->>'inviter','email',(select email from auth.users where id=j.requester)));
  perform public.fc_action('approve_invitation',jsonb_build_object('id',i->>'id','known_adult',true));
  update familyconnect.invitation_reviews set link_id=l.id where invitation_id=(i->>'id')::uuid;
  insert into familyconnect.group_invitation_bridge(request_id,invitation_id,token) values(j.id,(i->>'id')::uuid,i->>'token');
  update familyconnect.join_requests set status='approved',reviewer=u,target_id=(payload->>'person')::uuid,new_person=false where id=j.id;return '{}';
 elsif action='complete_join' then
  select * into j from familyconnect.join_requests where id=(payload->>'id')::uuid for update;
  select * into b from familyconnect.group_invitation_bridge where request_id=j.id;
  if b.request_id is not null then
   if j.requester is distinct from u or j.status<>'approved' or payload->>'confirm_self' is distinct from 'true' then raise exception 'Explicit recipient acceptance required';end if;
   perform public.fc_invitation_resume(b.token);
   result:=public.fc_action('accept_invitation',jsonb_build_object('token',b.token,'confirm_self',true));
   update familyconnect.join_requests set status='accepted',accepted_at=now() where id=j.id;return result;
  end if;
  -- Historic pending requests require a new explicit review, never grandfathering.
  raise exception 'Please ask a family administrator to review this request again';
 elsif action='manage' then
  result:=familyconnect.invitation_growth_previous(action,payload);
  return jsonb_set(result,'{requests}',coalesce((select jsonb_agg(x||jsonb_build_object('reviewable',
   exists(select 1 from familyconnect.join_requests q where q.id=(x->>'id')::uuid and q.requester<>u and q.status='pending')))
   from jsonb_array_elements(result->'requests') x),'[]'));
 elsif action='my_onboarding' then
  result:=familyconnect.invitation_growth_previous(action,payload);
  return jsonb_set(result,'{requests}',coalesce((select jsonb_agg(x||jsonb_build_object('profile_label',
   (select p.first_name||' '||p.last_name from familyconnect.join_requests q join familyconnect.people p on p.id=q.target_id where q.id=(x->>'id')::uuid and q.requester=u and q.status='approved')))
   from jsonb_array_elements(result->'requests') x),'[]'));
 end if;
 return familyconnect.invitation_growth_previous(action,payload);
end$$;
revoke all on function public.fc_growth(text,jsonb) from public,anon,service_role;
grant execute on function public.fc_growth(text,jsonb) to authenticated;
notify pgrst,'reload schema';
