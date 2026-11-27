-- Preserve reported context without converting it to ancestry.
alter table familyconnect.proposals add column guidance_note text not null default '' check(length(guidance_note)<=160);
alter function public.fc_action(text,jsonb) rename to growth_action_base;
alter function public.growth_action_base(text,jsonb) set schema familyconnect;
revoke all on function familyconnect.growth_action_base(text,jsonb) from public,anon,authenticated,service_role;
create function public.fc_action(action text,payload jsonb default '{}') returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb;begin
 result:=familyconnect.growth_action_base(action,payload);
 if action='add_relative' then update familyconnect.proposals set guidance_note=left(coalesce(payload->>'guidance_note',''),160) where id=(result->>'proposal_id')::uuid and created_by=auth.uid();end if;
 return result;
end$$;
revoke all on function public.fc_action(text,jsonb) from public,anon;grant execute on function public.fc_action(text,jsonb) to authenticated;
notify pgrst,'reload schema';
