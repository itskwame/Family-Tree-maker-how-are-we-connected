-- LOCAL CANDIDATE. Existing approvals/records are not rewritten.
create table familyconnect.invitation_reviews(
 invitation_id uuid primary key references familyconnect.invitations,
 reviewer uuid not null references auth.users, policy_version int not null check(policy_version=1),
 person_fingerprint text not null, recipient_email text not null, link_id uuid references familyconnect.group_links,
 reviewed_at timestamptz not null default now(), known_adult boolean not null check(known_adult),invalidated_at timestamptz
);
create table familyconnect.identity_disputes(
 person_id uuid primary key references familyconnect.people, reported_by uuid not null references auth.users,
 created_at timestamptz not null default now()
);
create table familyconnect.group_invitation_bridge(
 request_id uuid primary key references familyconnect.join_requests,
 invitation_id uuid unique not null references familyconnect.invitations,
 token text not null check(token ~ '^[a-f0-9]{64}$')
);
alter table familyconnect.invitation_reviews enable row level security;
alter table familyconnect.identity_disputes enable row level security;
alter table familyconnect.group_invitation_bridge enable row level security;
revoke all on familyconnect.invitation_reviews,familyconnect.identity_disputes,familyconnect.group_invitation_bridge from public,anon,authenticated,service_role;

-- Keep evidence but invalidate it after profile/protection changes, even if
-- someone subsequently restores the original profile values.
create function familyconnect.invalidate_invitation_review() returns trigger language plpgsql security definer set search_path='' as $$
declare target uuid;
begin
 if tg_table_name='people' then
  if to_jsonb(new) is not distinct from to_jsonb(old) then return new;end if;
  target:=new.id;
 else target:=case when tg_op='DELETE' then old.person_id else new.person_id end;end if;
 update familyconnect.invitation_reviews r set invalidated_at=now() from familyconnect.invitations i where r.invitation_id=i.id and i.target_id=target;
 if tg_op='DELETE' then return old;end if;return new;
end$$;
revoke all on function familyconnect.invalidate_invitation_review() from public,anon,authenticated,service_role;
create trigger invitation_profile_changed after update on familyconnect.people for each row execute function familyconnect.invalidate_invitation_review();
create trigger invitation_guardian_changed after insert or update or delete on familyconnect.guardians for each row execute function familyconnect.invalidate_invitation_review();
create trigger invitation_guardian_request_changed after insert or update or delete on familyconnect.guardian_requests for each row execute function familyconnect.invalidate_invitation_review();
create trigger invitation_dispute_changed after insert or update or delete on familyconnect.identity_disputes for each row execute function familyconnect.invalidate_invitation_review();

create function familyconnect.ordinary_invitation(i familyconnect.invitations) returns boolean language sql stable security definer set search_path='' as $$
 select i.id is not null and i.revoked_at is null and i.consumed_at is null and i.expires_at>now()
 and exists(select 1 from familyconnect.people p where p.id=i.target_id and p.network_id=i.network_id and p.age_class='adult')
 and not exists(select 1 from familyconnect.person_accounts where person_id=i.target_id)
 and not exists(select 1 from auth.users a join familyconnect.memberships m on m.user_id=a.id where lower(a.email)=lower(i.recipient_email) and m.network_id=i.network_id)
 and not exists(select 1 from familyconnect.identity_disputes where person_id=i.target_id)
 and not exists(select 1 from familyconnect.guardians where person_id=i.target_id)
 and not exists(select 1 from familyconnect.guardian_requests where person_id=i.target_id and status in ('pending','approved'))
 and not exists(select 1 from familyconnect.invitation_reviews r join familyconnect.group_links l on l.id=r.link_id
  where r.invitation_id=i.id and (l.network_id<>i.network_id or l.revoked_at is not null or l.expires_at<=now() or not familyconnect.beta_active(l.creator)
   or not exists(select 1 from familyconnect.memberships m where m.network_id=l.network_id and m.user_id=l.creator and m.role in('admin','contributor'))));
$$;
create function familyconnect.invitation_review_current(i familyconnect.invitations) returns boolean language sql stable security definer set search_path='' as $$
 select familyconnect.ordinary_invitation(i) and exists(
 select 1 from familyconnect.invitation_reviews r join familyconnect.people p on p.id=i.target_id
 join auth.users a on a.id=r.reviewer
 where r.invitation_id=i.id and r.reviewer=i.approved_by and r.policy_version=1 and r.known_adult and r.invalidated_at is null
 and r.person_fingerprint=md5(to_jsonb(p)::text) and r.recipient_email=lower(i.recipient_email)
 and lower(a.email)<>lower(i.recipient_email) and a.email_confirmed_at is not null and (a.banned_until is null or a.banned_until<=now())
 and familyconnect.beta_active(a.id)
 and exists(select 1 from familyconnect.memberships m where m.network_id=i.network_id and m.user_id=a.id and m.role='admin'));
$$;
revoke all on function familyconnect.ordinary_invitation(familyconnect.invitations),familyconnect.invitation_review_current(familyconnect.invitations) from public,anon,authenticated,service_role;

alter function public.fc_action(text,jsonb) rename to invitation_policy_previous;
alter function public.invitation_policy_previous(text,jsonb) set schema familyconnect;
revoke all on function familyconnect.invitation_policy_previous(text,jsonb) from public,anon,authenticated,service_role;
create function public.fc_action(action text,payload jsonb default '{}') returns jsonb language plpgsql security definer set search_path='' as $$
declare i familyconnect.invitations; u uuid:=auth.uid(); mail text; result jsonb;
begin
 if action not in ('approve_invitation','accept_invitation','report_identity_dispute') then
  return familyconnect.invitation_policy_previous(action,payload);
 end if;
 -- Same lock namespace as operator revocation; no approval may race it.
 perform pg_advisory_xact_lock(hashtextextended(u::text,116));
 select lower(email) into mail from auth.users where id=u and email_confirmed_at is not null and (banned_until is null or banned_until<=now());
 if mail is null or not familyconnect.beta_active(u) then raise exception 'Verified admitted account required';end if;
 if action='report_identity_dispute' then
  perform 1 from familyconnect.people where id=(payload->>'person')::uuid and familyconnect.member(network_id) for update;
  if not found then raise exception 'Authorized family record required';end if;
  insert into familyconnect.identity_disputes(person_id,reported_by) values((payload->>'person')::uuid,u) on conflict do nothing;
  insert into familyconnect.audit(actor,action,entity_id) values(u,action,(payload->>'person')::uuid);return '{}';
 end if;
 if action='approve_invitation' then select * into i from familyconnect.invitations where id=(payload->>'id')::uuid for update;
 else select * into i from familyconnect.invitations where token_hash=encode(extensions.digest(payload->>'token','sha256'),'hex') for update;end if;
 if i.id is null then raise exception 'Invitation unavailable';end if;
 perform 1 from familyconnect.people where id=i.target_id for update;
 if action='approve_invitation' then
  if not familyconnect.member(i.network_id,array['admin']) or mail=lower(i.recipient_email)
   or exists(select 1 from familyconnect.person_accounts where person_id=i.target_id and user_id=u)
   then raise exception 'Cannot approve your own invitation or another family';end if;
  if not familyconnect.ordinary_invitation(i) or payload->>'known_adult' is distinct from 'true'
   then raise exception 'Known adult attestation required; sensitive cases require separate independent review';end if;
  update familyconnect.invitations set approved_by=u where id=i.id;
  insert into familyconnect.invitation_reviews(invitation_id,reviewer,policy_version,person_fingerprint,recipient_email,known_adult)
   select i.id,u,1,md5(to_jsonb(p)::text),lower(i.recipient_email),true from familyconnect.people p where p.id=i.target_id
   on conflict(invitation_id) do update set reviewer=excluded.reviewer,person_fingerprint=excluded.person_fingerprint,recipient_email=excluded.recipient_email,reviewed_at=now(),invalidated_at=null;
  insert into familyconnect.audit(actor,action,entity_id) values(u,'known_adult_invitation_approved',i.id);return '{}';
 end if;
 if mail<>lower(i.recipient_email) or i.approved_by=u or not familyconnect.invitation_review_current(i)
  then raise exception 'Current invitation approval for your verified email required';end if;
 -- Lock current reviewer and membership so revocation is serialized with claiming.
 perform pg_advisory_xact_lock(hashtextextended(i.approved_by::text,116));
 perform 1 from familyconnect.memberships where network_id=i.network_id and user_id=i.approved_by and role='admin' for share;
 if not familyconnect.invitation_review_current(i) then raise exception 'Approval changed';end if;
 perform pg_advisory_xact_lock(hashtextextended(u::text||i.network_id::text,2801));
 if exists(select 1 from familyconnect.person_accounts a join familyconnect.people p on p.id=a.person_id where a.user_id=u and p.network_id=i.network_id)
  or exists(select 1 from familyconnect.memberships where user_id=u and network_id=i.network_id)
  then raise exception 'Existing membership or claim requires independent review';end if;
 if payload->>'confirm_self' is distinct from 'true' then raise exception 'Explicit profile acceptance required';end if;
 insert into familyconnect.person_accounts(person_id,user_id) values(i.target_id,u);
 insert into familyconnect.memberships values(i.network_id,u,'contributor');
 insert into familyconnect.claims(invitation_id,person_id,user_id) values(i.id,i.target_id,u);
 update familyconnect.invitations set consumed_at=now(),consumed_by=u where id=i.id;
 result:=jsonb_build_object('person_id',i.target_id,'network_id',i.network_id,'inviter_id',i.inviter_id);
 insert into familyconnect.progress(user_id,draft) values(u,jsonb_build_object('reveal',result)) on conflict(user_id) do update set draft=familyconnect.progress.draft||excluded.draft,version=familyconnect.progress.version+1,updated_at=now();
 insert into familyconnect.audit(actor,action,entity_id) values(u,'explicit_invitation_claim',i.id);return result;
end$$;
revoke all on function public.fc_action(text,jsonb) from public,anon,service_role;
grant execute on function public.fc_action(text,jsonb) to authenticated;

create or replace function public.fc_review_queue() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('id',i.id,'target_id',i.target_id,'network_id',i.network_id,'ordinary',familyconnect.ordinary_invitation(i))), '[]')
 from familyconnect.invitations i where familyconnect.member(i.network_id,array['admin']) and i.consumed_at is null and i.revoked_at is null and i.expires_at>now()
 and lower(i.recipient_email)<>(select lower(email) from auth.users where id=auth.uid())
 and not familyconnect.invitation_review_current(i);
$$;
-- Public previews reveal only the existing limited inviter/network context.
-- Exact target profile is shown only to the matching verified recipient.
create or replace function public.fc_invitation_preview(token text) returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce((select jsonb_build_object('network',n.name,'inviter',p.first_name,'valid',true,
 'photo',case when i.share_inviter_photo and p.age_class='adult' and p.photo ~ '^/family-portraits/[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$' then p.photo else null end,
 'profile_label',case when exists(select 1 from auth.users where id=auth.uid() and email_confirmed_at is not null and lower(email)=lower(i.recipient_email)) then t.first_name||' '||t.last_name else null end)
 from familyconnect.invitations i join familyconnect.networks n on n.id=i.network_id join familyconnect.people p on p.id=i.inviter_id join familyconnect.people t on t.id=i.target_id
 where i.token_hash=encode(extensions.digest(token,'sha256'),'hex') and familyconnect.invitation_review_current(i)),'{}'::jsonb);
$$;
notify pgrst,'reload schema';
