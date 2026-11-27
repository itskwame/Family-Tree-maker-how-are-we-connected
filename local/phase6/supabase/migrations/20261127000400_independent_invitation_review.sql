-- Close recipient self-review in the legacy individual invitation path.
-- No accounts, invitations, memberships or profile records are rewritten.
create or replace function public.fc_action(action text,payload jsonb default '{}') returns jsonb language plpgsql security definer set search_path='' as $$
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
end$$;
revoke all on function public.fc_action(text,jsonb) from public,anon;
grant execute on function public.fc_action(text,jsonb) to authenticated;
notify pgrst,'reload schema';
