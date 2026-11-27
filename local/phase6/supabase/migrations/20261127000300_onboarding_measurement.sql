-- Optional coarse funnel measurement before membership; never identity or content.
create function public.fc_onboarding_measure(token text,consent boolean) returns void language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();n uuid;begin
 if u is null or not exists(select 1 from auth.users where id=u and email_confirmed_at is not null) then raise exception 'Verified email required';end if;
 if not consent then update familyconnect.engagement_preferences set measurement=false where user_id=u;delete from familyconnect.engagement_days where user_id=u;return;end if;
 if public.fc_group_preview(token)='{}' then raise exception 'Invitation unavailable';end if;
 select network_id into n from familyconnect.group_links where token_hash=encode(extensions.digest(token,'sha256'),'hex');
 insert into familyconnect.engagement_preferences(user_id,measurement) values(u,true) on conflict(user_id) do update set measurement=true;
 insert into familyconnect.engagement_days(user_id,network_id,kind) values(u,n,'join_started') on conflict(user_id,network_id,day,kind) do nothing;
end$$;
revoke all on function public.fc_onboarding_measure(text,boolean) from public,anon;grant execute on function public.fc_onboarding_measure(text,boolean) to authenticated;
notify pgrst,'reload schema';
