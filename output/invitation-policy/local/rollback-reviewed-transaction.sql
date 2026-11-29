begin;do $$begin if exists(select 1 from familyconnect.group_invitation_bridge) then raise exception 'New invitation data exists; use preserving disable rollback';end if;
if exists(select 1 from familyconnect.invitation_delivery) then raise exception 'New invitation data exists; use preserving disable rollback';end if;
if exists(select 1 from familyconnect.invitation_admissions) then raise exception 'New invitation data exists; use preserving disable rollback';end if;
if exists(select 1 from familyconnect.invitation_intake) then raise exception 'New invitation data exists; use preserving disable rollback';end if;
if exists(select 1 from familyconnect.invitation_reviews) then raise exception 'New invitation data exists; use preserving disable rollback';end if;
if exists(select 1 from familyconnect.identity_disputes) then raise exception 'New invitation data exists; use preserving disable rollback';end if;end$$;
drop trigger "invitation_guardian_request_changed" on "familyconnect"."guardian_requests";
drop trigger "invitation_guardian_changed" on "familyconnect"."guardians";
drop trigger "invitation_dispute_changed" on "familyconnect"."identity_disputes";
drop trigger "invitation_profile_changed" on "familyconnect"."people";
CREATE OR REPLACE FUNCTION public.fc_action(action text, payload jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare result jsonb; i familyconnect.invitations; u uuid:=auth.uid(); mail text;
begin
 if action in ('approve_invitation','accept_invitation') then
  select lower(email) into mail from auth.users where id=u and email_confirmed_at is not null;
  if mail is null or not familyconnect.beta_active(u) then raise exception 'Verified private beta account required';end if;
  if action='approve_invitation' then
   select * into i from familyconnect.invitations where id=(payload->>'id')::uuid for update;
   if not found or i.created_by=u or lower(i.recipient_email)=mail
      or exists(select 1 from familyconnect.person_accounts where person_id=i.target_id and user_id=u)
      or not familyconnect.member(i.network_id,array['admin'])
      or i.consumed_at is not null or i.revoked_at is not null or i.expires_at<=now()
   then raise exception 'Independent administrator verification required';end if;
  else
   select * into i from familyconnect.invitations where token_hash=encode(extensions.digest(payload->>'token','sha256'),'hex') for update;
   if not found or i.approved_by is null or i.approved_by=u or i.approved_by=i.created_by
      or not familyconnect.beta_active(i.approved_by)
      or not exists(select 1 from familyconnect.memberships where network_id=i.network_id and user_id=i.approved_by and role='admin')
   then raise exception 'Invitation awaits independent identity approval';end if;
  end if;
 end if;
 result:=familyconnect.growth_action_base(action,payload);
 if action='add_relative' then update familyconnect.proposals set guidance_note=left(coalesce(payload->>'guidance_note',''),160) where id=(result->>'proposal_id')::uuid and created_by=auth.uid();end if;
 return result;
end$function$
;
alter function fc_action(text,jsonb) owner to postgres;revoke all on function fc_action(text,jsonb) from public,anon,authenticated,service_role;grant execute on function fc_action(text,jsonb) to postgres;grant execute on function fc_action(text,jsonb) to authenticated;grant execute on function fc_action(text,jsonb) to service_role;
CREATE OR REPLACE FUNCTION public.fc_growth(action text, payload jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare u uuid:=auth.uid();n uuid;raw text;l familyconnect.group_links;j familyconnect.join_requests;p uuid;days int;outcome jsonb;prop familyconnect.proposals;
begin
 if u is null or not exists(select 1 from auth.users where id=u and email_confirmed_at is not null) then raise exception 'Verify your email first';end if;
 perform pg_advisory_xact_lock(hashtextextended(u::text,2701));
 if action='save_onboarding' then
  if pg_column_size(payload)>4000 then raise exception 'Draft too large';end if;
  insert into familyconnect.onboarding_progress values(u,jsonb_build_object('first',left(coalesce(payload->>'first',''),60),'last',left(coalesce(payload->>'last',''),60),'known',left(coalesce(payload->>'known',''),160),'relationship',left(coalesce(payload->>'relationship','unknown'),40),'step',least(3,greatest(1,coalesce((payload->>'step')::int,1)))),now()) on conflict(user_id) do update set draft=excluded.draft,updated_at=now();return '{}';
 elsif action='my_onboarding' then
  return jsonb_build_object('draft',coalesce((select draft from familyconnect.onboarding_progress where user_id=u),'{}'),'requests',coalesce((select jsonb_agg(jsonb_build_object('id',r.id,'status',r.status,'profile_label',case when r.status='approved' and familyconnect.beta_active(u) then coalesce((select first_name||' '||last_name from familyconnect.people where id=r.target_id),r.first_name||' '||r.last_name) else null end,'family',g.family_label,'available',g.revoked_at is null and g.expires_at>now())) from familyconnect.join_requests r join familyconnect.group_links g on g.id=r.link_id where requester=u and (payload->>'token' is null or g.token_hash=encode(extensions.digest(payload->>'token','sha256'),'hex'))),'[]'));
 elsif action='request_join' then
  select * into l from familyconnect.group_links where token_hash=encode(extensions.digest(payload->>'token','sha256'),'hex') for update;
  if not found or public.fc_group_preview(payload->>'token')='{}' then raise exception 'Invitation unavailable';end if;
  if coalesce((payload->>'adult')::boolean,false) is not true then raise exception 'Adult self-confirmation required; protected profiles use guardian review';end if;
  select * into j from familyconnect.join_requests where link_id=l.id and requester=u;
  if found then return jsonb_build_object('id',j.id,'status',j.status);end if;
  if (select count(*) from familyconnect.join_requests where requester=u and created_at>now()-interval '1 day')>=5 or (select count(*) from familyconnect.join_requests where link_id=l.id)>=100 then raise exception 'Request limit reached';end if;
  insert into familyconnect.join_requests(link_id,requester,first_name,last_name,known_relative,relationship) values(l.id,u,trim(payload->>'first'),trim(coalesce(payload->>'last','')),trim(coalesce(payload->>'known','')),coalesce(payload->>'relationship','unknown')) returning id into p;
  return jsonb_build_object('id',p,'status','pending');
 elsif action='complete_join' then
  select * into j from familyconnect.join_requests where id=(payload->>'id')::uuid for update;
  if not found or j.requester<>u then raise exception 'Request unavailable';end if;
  if j.status='accepted' then return jsonb_build_object('person_id',j.target_id,'network_id',(select network_id from familyconnect.group_links where id=j.link_id));end if;
  select * into l from familyconnect.group_links where id=j.link_id for update;
  if not familyconnect.beta_active(l.creator) or not exists(select 1 from familyconnect.memberships where network_id=l.network_id and user_id=l.creator and role in('admin','contributor')) or j.status<>'approved' or l.revoked_at is not null or l.expires_at<=now() or not familyconnect.beta_active(u) or not exists(select 1 from familyconnect.memberships where network_id=l.network_id and user_id=j.reviewer and role='admin') or not familyconnect.beta_active(j.reviewer) then raise exception 'Verified email, current independent review and platform admission required';end if;
  if coalesce((payload->>'confirm_self')::boolean,false) is not true then raise exception 'Confirm your identity';end if;
  perform pg_advisory_xact_lock(hashtextextended(l.network_id::text,2702));
  if exists(select 1 from familyconnect.person_accounts a join familyconnect.people x on x.id=a.person_id where a.user_id=u and x.network_id=l.network_id) then raise exception 'You already have a profile in this family';end if;
  p:=j.target_id;
  if j.new_person then
   if exists(select 1 from familyconnect.people where network_id=l.network_id and lower(trim(first_name))=lower(trim(j.first_name)) and lower(trim(last_name))=lower(trim(j.last_name))) then raise exception 'Possible duplicate; ask the reviewer to select the existing profile';end if;
   insert into familyconnect.people(network_id,first_name,last_name,age_class,created_by) values(l.network_id,j.first_name,j.last_name,'adult',u) returning id into p;
  else
   perform 1 from familyconnect.people where id=p and network_id=l.network_id and age_class='adult' for update;
   if not found or exists(select 1 from familyconnect.person_accounts where person_id=p) then raise exception 'Profile unavailable or already claimed';end if;
  end if;
  insert into familyconnect.memberships values(l.network_id,u,'contributor');
  insert into familyconnect.person_accounts(person_id,user_id) values(p,u);
  update familyconnect.join_requests set status='accepted',target_id=p,accepted_at=now() where id=j.id;
  insert into familyconnect.audit(actor,action,entity_id) values(u,'group_join_claim',j.id);
  return jsonb_build_object('person_id',p,'network_id',l.network_id);
 end if;
 n:=(payload->>'network')::uuid;
 if not familyconnect.member(n,array['admin','contributor']) then raise exception 'Authorized family member required';end if;
 if action='create_link' then
  days:=coalesce((payload->>'days')::int,7);if days not in(7,30) then raise exception 'Choose seven or thirty days';end if;
  if (select count(*) from familyconnect.group_links where creator=u and created_at>now()-interval '1 day')>=5 or (select count(*) from familyconnect.group_links where creator=u and revoked_at is null and expires_at>now())>=3 then raise exception 'Link limit reached';end if;
  if not exists(select 1 from familyconnect.person_accounts a join familyconnect.people x on x.id=a.person_id where a.user_id=u and x.network_id=n and x.age_class='adult') then raise exception 'Verified adult profile required';end if;
  raw:=encode(extensions.gen_random_bytes(32),'hex');
  insert into familyconnect.group_links(network_id,creator,token_hash,family_label,inviter_label,expires_at) values(n,u,encode(extensions.digest(raw,'sha256'),'hex'),trim(payload->>'family_label'),trim(payload->>'inviter_label'),now()+make_interval(days=>days)) returning id into p;
  return jsonb_build_object('id',p,'token',raw);
 elsif action='manage' then
  return jsonb_build_object('admin',familyconnect.member(n,array['admin']),'links',coalesce((select jsonb_agg(jsonb_build_object('id',id,'family',family_label,'expires_at',expires_at,'status',case when revoked_at is not null then 'revoked' when expires_at<=now() then 'expired' else 'active' end,'requests',(select count(*) from familyconnect.join_requests where link_id=gl.id))) from familyconnect.group_links gl where network_id=n and (creator=u or familyconnect.member(n,array['admin']))),'[]'),'requests',coalesce((select jsonb_agg(jsonb_build_object('id',r.id,'first',r.first_name,'last',r.last_name,'known',r.known_relative,'relationship',r.relationship,'status',r.status,'reviewable',r.requester<>u and gl.creator<>u)) from familyconnect.join_requests r join familyconnect.group_links gl on gl.id=r.link_id where gl.network_id=n and familyconnect.member(n,array['admin'])),'[]'),'individual',coalesce((select jsonb_agg(jsonb_build_object('id',id,'target_id',target_id,'expires_at',expires_at,'status',case when consumed_at is not null then 'accepted' when revoked_at is not null then 'revoked' when expires_at<=now() then 'expired' when approved_by is null then 'pending review' else 'ready' end)) from familyconnect.invitations where network_id=n and created_by=u),'[]'));
 elsif action='revoke_link' then
  update familyconnect.group_links set revoked_at=now() where id=(payload->>'id')::uuid and network_id=n and (creator=u or familyconnect.member(n,array['admin']));if not found then raise exception 'Link unavailable';end if;
 elsif action='review_join' then
  select r.* into j from familyconnect.join_requests r join familyconnect.group_links g on g.id=r.link_id where r.id=(payload->>'id')::uuid and g.network_id=n for update of r;
  select * into l from familyconnect.group_links where id=j.link_id;
  if j.id is null or not familyconnect.member(n,array['admin']) or j.requester=u or l.creator=u or j.status='accepted' or l.revoked_at is not null or l.expires_at<=now() then raise exception 'Current independent family administrator required';end if;
  if payload->>'decision'='reject' then update familyconnect.join_requests set status='rejected',reviewer=u where id=j.id;
  else
   if coalesce((payload->>'identity_checked')::boolean,false) is not true then raise exception 'Independent identity verification required';end if;
   p:=nullif(payload->>'person','')::uuid;
   if p is not null and not exists(select 1 from familyconnect.people x where x.id=p and x.network_id=n and x.age_class='adult' and familyconnect.visible(x.id) and not exists(select 1 from familyconnect.person_accounts where person_id=x.id)) then raise exception 'Adult unclaimed profile required';end if;
   if p is null and (coalesce((payload->>'checked_duplicates')::boolean,false) is not true or exists(select 1 from familyconnect.people where network_id=n and lower(trim(first_name))=lower(trim(j.first_name)) and lower(trim(last_name))=lower(trim(j.last_name)))) then raise exception 'Review existing records before creating a profile';end if;
   update familyconnect.join_requests set status='approved',reviewer=u,target_id=p,new_person=p is null where id=j.id;
  end if;
 elsif action='review_partnership' then
  select * into prop from familyconnect.proposals where id=(payload->>'id')::uuid and network_id=n for update;
  if not found or not familyconnect.member(n,array['admin']) or prop.created_by=u or prop.kind<>'partnership' or prop.status<>'pending' or familyconnect.controls(prop.subject_id) or familyconnect.controls(prop.relative_id) then raise exception 'Independent partnership review required';end if;
  if not familyconnect.visible(prop.subject_id) or not familyconnect.visible(prop.relative_id) or exists(select 1 from familyconnect.people where id in(prop.subject_id,prop.relative_id) and age_class<>'adult') then raise exception 'Verified adult records required';end if;
  if payload->>'decision'='reject' then update familyconnect.proposals set status='rejected',reviewed_by=u where id=prop.id;
  else
   if coalesce((payload->>'evidence_checked')::boolean,false) is not true then raise exception 'Verify the partnership before confirming';end if;
   insert into familyconnect.partnerships(network_id,person_a,person_b,kind,status) values(n,least(prop.subject_id,prop.relative_id),greatest(prop.subject_id,prop.relative_id),case when payload->>'kind'='marriage' then 'marriage' else 'partnership' end,'partnered') on conflict(person_a,person_b) do nothing;
   update familyconnect.proposals set status='confirmed',reviewed_by=u where id=prop.id;
  end if;
 else raise exception 'Unknown growth action';end if;
 insert into familyconnect.audit(actor,action,entity_id) values(u,'growth_'||action,coalesce(j.id,prop.id,nullif(payload->>'id','')::uuid));return '{}';
end$function$
;
alter function fc_growth(text,jsonb) owner to postgres;revoke all on function fc_growth(text,jsonb) from public,anon,authenticated,service_role;grant execute on function fc_growth(text,jsonb) to postgres;grant execute on function fc_growth(text,jsonb) to authenticated;grant execute on function fc_growth(text,jsonb) to service_role;
CREATE OR REPLACE FUNCTION public.fc_invitation_preview(token text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select coalesce((select jsonb_build_object('network',n.name,'inviter',p.first_name,'valid',true,
 'photo',case when i.share_inviter_photo and p.age_class='adult' and p.photo ~ '^/family-portraits/[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$' then p.photo else null end)
 from familyconnect.invitations i join familyconnect.networks n on n.id=i.network_id join familyconnect.people p on p.id=i.inviter_id
 where i.token_hash=encode(extensions.digest(token,'sha256'),'hex') and i.approved_by is not null
 and i.expires_at>now() and i.revoked_at is null and i.consumed_at is null),'{}'::jsonb);
$function$
;
alter function fc_invitation_preview(text) owner to postgres;revoke all on function fc_invitation_preview(text) from public,anon,authenticated,service_role;grant execute on function fc_invitation_preview(text) to postgres;grant execute on function fc_invitation_preview(text) to service_role;grant execute on function fc_invitation_preview(text) to anon;grant execute on function fc_invitation_preview(text) to authenticated;
CREATE OR REPLACE FUNCTION public.fc_review_queue()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select coalesce(jsonb_agg(jsonb_build_object('id',i.id,'target_id',i.target_id,'network_id',i.network_id)), '[]') from familyconnect.invitations i where familyconnect.member(i.network_id,array['admin']) and i.created_by<>auth.uid() and i.approved_by is null and i.consumed_at is null and i.revoked_at is null and i.expires_at>now(); $function$
;
alter function fc_review_queue() owner to postgres;revoke all on function fc_review_queue() from public,anon,authenticated,service_role;grant execute on function fc_review_queue() to postgres;grant execute on function fc_review_queue() to authenticated;grant execute on function fc_review_queue() to service_role;
drop function familyconnect.invalidate_invitation_review();
drop function familyconnect.invitation_growth_previous(text,jsonb);
drop function familyconnect.invitation_policy_previous(text,jsonb);
drop function familyconnect.invitation_review_current(familyconnect.invitations);
drop function familyconnect.ordinary_invitation(familyconnect.invitations);
drop function fc_invitation_delivery_claim(uuid,text);
drop function fc_invitation_delivery_result(uuid,boolean);
drop function fc_invitation_enqueue(text);
drop function fc_invitation_intake_review(text,uuid,jsonb);
drop function fc_invitation_intake_submit(text,text,text,text,text);
drop function fc_invitation_resume(text);
drop table familyconnect.group_invitation_bridge;
drop table familyconnect.invitation_delivery;
drop table familyconnect.invitation_admissions;
drop table familyconnect.invitation_intake;
drop table familyconnect.invitation_reviews;
drop table familyconnect.identity_disputes;
delete from familyconnect_migrations.ledger where (version='20261128000100_invitation_risk_policy.sql' and sha256='214ee727e2b3b689e1f338159e3332d87da0ed75859c82c951a1832878d97e80') or (version='20261128000200_invitation_delivery.sql' and sha256='5bc09e97f534425e040f78cb68dd48df73164d6eeb0ca5adb43fe436bfdb7f68');
commit;