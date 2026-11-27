-- Local candidate only. Additive growth and engagement; never apply automatically to hosted.
create table familyconnect.group_links(
 id uuid primary key default gen_random_uuid(),network_id uuid not null references familyconnect.networks,
 creator uuid not null references auth.users,token_hash text unique not null,
 family_label text not null check(length(trim(family_label)) between 1 and 60),inviter_label text not null check(length(trim(inviter_label)) between 1 and 40),
 created_at timestamptz not null default now(),expires_at timestamptz not null,revoked_at timestamptz,
 check(expires_at<=created_at+interval '30 days'));
create table familyconnect.join_requests(
 id uuid primary key default gen_random_uuid(),link_id uuid not null references familyconnect.group_links,
 requester uuid not null references auth.users,first_name text not null check(length(trim(first_name)) between 1 and 60),last_name text not null default '' check(length(last_name)<=60),
 known_relative text not null default '' check(length(known_relative)<=160),relationship text not null default 'unknown' check(length(relationship)<=40),
 status text not null default 'pending' check(status in('pending','approved','rejected','accepted')),reviewer uuid references auth.users,
 target_id uuid references familyconnect.people,new_person boolean not null default false,created_at timestamptz not null default now(),accepted_at timestamptz,
 unique(link_id,requester),check(reviewer is distinct from requester));
create index join_requests_actor on familyconnect.join_requests(requester,created_at);
create table familyconnect.onboarding_progress(user_id uuid primary key references auth.users,draft jsonb not null default '{}',updated_at timestamptz not null default now(),check(pg_column_size(draft)<=4000));
create table familyconnect.engagement_preferences(user_id uuid primary key references auth.users,connections boolean not null default true,celebrations boolean not null default true,interactions boolean not null default true,prompts boolean not null default true,digest boolean not null default false,measurement boolean not null default false);
create table familyconnect.engagement_visits(user_id uuid references auth.users,network_id uuid references familyconnect.networks,last_seen timestamptz not null default now(),primary key(user_id,network_id));
create table familyconnect.family_events(id bigint generated always as identity primary key,network_id uuid not null references familyconnect.networks,kind text not null check(kind in('joined','relationship','partnership')),person_a uuid references familyconnect.people,person_b uuid references familyconnect.people,created_at timestamptz not null default now());
create index family_events_recent on familyconnect.family_events(network_id,created_at desc);
create table familyconnect.engagement_days(user_id uuid references auth.users,network_id uuid references familyconnect.networks,day date not null default current_date,kind text not null check(kind in('visit','activated','meaningful','discovered','share_opened','share_handoff','invitation_accepted','notification_opened','digest_opened','join_started','join_completed')),count int not null default 1 check(count between 1 and 100),active_seconds int not null default 0 check(active_seconds between 0 and 7200),clicks int not null default 0 check(clicks between 0 and 1000),primary key(user_id,network_id,day,kind));
do $$declare t text;begin foreach t in array array['group_links','join_requests','onboarding_progress','engagement_preferences','engagement_visits','family_events','engagement_days'] loop execute format('alter table familyconnect.%I enable row level security',t);execute format('revoke all on familyconnect.%I from public,anon,authenticated',t);end loop;end$$;

create function public.fc_group_preview(token text) returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce((select jsonb_build_object('family',family_label,'inviter',inviter_label,'valid',true) from familyconnect.group_links l where length(token)=64 and l.token_hash=encode(extensions.digest(token,'sha256'),'hex') and l.revoked_at is null and l.expires_at>now() and exists(select 1 from familyconnect.memberships m where m.network_id=l.network_id and m.user_id=l.creator and m.role in('admin','contributor')) and familyconnect.beta_active(l.creator)),'{}'::jsonb);
$$;
revoke all on function public.fc_group_preview(text) from public;grant execute on function public.fc_group_preview(text) to anon,authenticated;

create function public.fc_growth(action text,payload jsonb default '{}') returns jsonb language plpgsql security definer set search_path='' as $$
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
end$$;
revoke all on function public.fc_growth(text,jsonb) from public,anon;grant execute on function public.fc_growth(text,jsonb) to authenticated;

create function familyconnect.growth_event() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_table_name='person_accounts' then
  insert into familyconnect.family_events(network_id,kind,person_a) select network_id,'joined',id from familyconnect.people where id=new.person_id and age_class='adult';
 elsif new.status='confirmed' and old.status is distinct from new.status then
  insert into familyconnect.family_events(network_id,kind,person_a,person_b) values(new.network_id,case when new.kind='partnership' then 'partnership' else 'relationship' end,new.subject_id,new.relative_id);
 end if;return new;
end$$;
revoke all on function familyconnect.growth_event() from public,anon,authenticated;
create trigger growth_join_event after insert on familyconnect.person_accounts for each row execute function familyconnect.growth_event();
create trigger growth_relationship_event after update on familyconnect.proposals for each row execute function familyconnect.growth_event();

create function public.fc_engagement(action text,network uuid default null,payload jsonb default '{}') returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();prefs familyconnect.engagement_preferences;seen timestamptz;result jsonb;k text;
begin
 if u is null or not familyconnect.beta_active(u) then raise exception 'Verified platform admission required';end if;
 insert into familyconnect.engagement_preferences(user_id) values(u) on conflict do nothing;
 if action='preferences' then
  update familyconnect.engagement_preferences set connections=coalesce((payload->>'connections')::boolean,connections),celebrations=coalesce((payload->>'celebrations')::boolean,celebrations),interactions=coalesce((payload->>'interactions')::boolean,interactions),prompts=coalesce((payload->>'prompts')::boolean,prompts),digest=coalesce((payload->>'digest')::boolean,digest),measurement=coalesce((payload->>'measurement')::boolean,measurement) where user_id=u;
  if payload->>'measurement'='false' then delete from familyconnect.engagement_days where user_id=u;end if;
  return '{}';
 end if;
 if not familyconnect.social_reader(network) then raise exception 'Family access required';end if;
 select * into prefs from familyconnect.engagement_preferences where user_id=u;
 if action='measure' then
  if not prefs.measurement then return '{}';end if;k:=payload->>'kind';
  insert into familyconnect.engagement_days(user_id,network_id,kind,active_seconds,clicks) values(u,network,k,least(7200,greatest(0,coalesce((payload->>'seconds')::int,0))),least(1000,greatest(0,coalesce((payload->>'clicks')::int,0)))) on conflict(user_id,network_id,day,kind) do update set count=least(100,familyconnect.engagement_days.count+1),active_seconds=least(7200,familyconnect.engagement_days.active_seconds+excluded.active_seconds),clicks=least(1000,familyconnect.engagement_days.clicks+excluded.clicks);
  delete from familyconnect.engagement_days where day<current_date-90;return '{}';
 elsif action='seen' then insert into familyconnect.engagement_visits values(u,network,now()) on conflict(user_id,network_id) do update set last_seen=now();return '{}';
 elsif action<>'home' then raise exception 'Unknown engagement action';end if;
 select last_seen into seen from familyconnect.engagement_visits where user_id=u and network_id=network;
 return jsonb_build_object('preferences',to_jsonb(prefs)-'user_id','since',seen,
 'join_requests',(select count(*) from familyconnect.join_requests jr join familyconnect.group_links gl on gl.id=jr.link_id where gl.network_id=network and jr.status='pending' and jr.requester<>u and gl.creator<>u and gl.revoked_at is null and gl.expires_at>now() and familyconnect.member(network,array['admin'])),
 'new_posts',(select count(*) from familyconnect.posts p where p.network_id=network and p.status='published' and p.created_at>coalesce(seen,now()-interval '7 days') and familyconnect.social_post(p.id)),
 'events',case when prefs.connections then coalesce((select jsonb_agg(x) from (select e.id,e.kind,e.created_at,a.first_name as first,b.first_name as other from familyconnect.family_events e join familyconnect.people a on a.id=e.person_a left join familyconnect.people b on b.id=e.person_b where e.network_id=network and e.created_at>greatest(coalesce(seen,now()-interval '7 days'),now()-interval '30 days') and familyconnect.visible(a.id) and (b.id is null or familyconnect.visible(b.id)) order by e.created_at desc limit 20)x),'[]') else '[]'::jsonb end,
 'birthdays',case when prefs.celebrations then coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'name',s.display_name,'birthday',s.birthday)) from familyconnect.people p join familyconnect.social_profiles s on s.person_id=p.id where p.network_id=network and s.share_birthday and s.birthday=to_char(current_date,'MM-DD') and familyconnect.social_adult(p.id,network) and familyconnect.visible(p.id)),'[]') else '[]'::jsonb end,
 'interactions',case when prefs.interactions then jsonb_build_object('comments',(select count(*) from familyconnect.comments c join familyconnect.posts p on p.id=c.post_id where p.network_id=network and familyconnect.social_owner(p.author_id) and not familyconnect.social_owner(c.author_id) and familyconnect.social_post(p.id) and c.created_at>coalesce(seen,now()-interval '7 days')),'reactions',(select count(*) from familyconnect.reactions r join familyconnect.posts p on p.id=r.post_id where p.network_id=network and familyconnect.social_owner(p.author_id) and r.user_id<>u and familyconnect.social_post(p.id))) else '{}'::jsonb end);
end$$;
revoke all on function public.fc_engagement(text,uuid,jsonb) from public,anon;grant execute on function public.fc_engagement(text,uuid,jsonb) to authenticated;
notify pgrst,'reload schema';
