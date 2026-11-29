-- REVIEW ONLY: project jmsntxwkaneluqgnzzim. Separate hosted approval required.
-- Execute atomically as the approved database operator, never through public RPC.
begin;
set local role postgres;
set local timezone='UTC';set local row_security=off;
set local lock_timeout='5s';set local statement_timeout='90s';set local transaction_timeout='120s';
select pg_advisory_xact_lock(28021128);
-- Strong locks cover application data and the account/object records that the
-- application can affect. Managed platform migration tables are read-checked,
-- never granted broader permissions merely to lock them.
lock table "auth"."identities","auth"."users","familyconnect"."audit","familyconnect"."beta_admissions","familyconnect"."beta_operator_audit","familyconnect"."blocks","familyconnect"."builder_receipts","familyconnect"."business_links","familyconnect"."business_media","familyconnect"."business_owners","familyconnect"."business_reports","familyconnect"."business_reviews","familyconnect"."businesses","familyconnect"."claims","familyconnect"."comments","familyconnect"."connections","familyconnect"."conversation_members","familyconnect"."conversations","familyconnect"."engagement_days","familyconnect"."engagement_preferences","familyconnect"."engagement_visits","familyconnect"."family_events","familyconnect"."group_links","familyconnect"."guardian_requests","familyconnect"."guardians","familyconnect"."invitations","familyconnect"."join_requests","familyconnect"."media_cost_reservations","familyconnect"."memberships","familyconnect"."messages","familyconnect"."networks","familyconnect"."notifications","familyconnect"."onboarding_progress","familyconnect"."parentages","familyconnect"."partnership_events","familyconnect"."partnerships","familyconnect"."people","familyconnect"."person_accounts","familyconnect"."post_media","familyconnect"."posts","familyconnect"."progress","familyconnect"."proposals","familyconnect"."reactions","familyconnect"."receipts","familyconnect"."reports","familyconnect"."social_limits","familyconnect"."social_profiles","familyconnect_migrations"."ledger","public"."families","public"."family_memberships","public"."invites","storage"."buckets","storage"."objects" in share row exclusive mode;
do $$begin
 if to_regclass('familyconnect.invitation_reviews') is not null then raise exception 'Candidate already installed; do not replay';end if;
 if (select count(*) from auth.users)<>4 or (select count(*) from auth.identities)<>4 then raise exception 'Account inventory changed; refresh review';end if;
 if (select md5(coalesce(jsonb_agg(to_jsonb(l) order by version)::text,'')) from familyconnect_migrations.ledger l)<>'84b053f470f7ced82f8688acadc73651' then raise exception 'Migration ledger drift';end if;
 if md5(pg_get_functiondef('familyconnect.admin_for_person(uuid)'::regprocedure))<>'3bcc7fdef671b4c902449e028ca0038b' then raise exception 'Function drift: familyconnect.admin_for_person(uuid)';end if;
if md5(pg_get_functiondef('familyconnect.beta_action_impl(text,jsonb)'::regprocedure))<>'4fc5825a0a572af93b7f753ab4584892' then raise exception 'Function drift: familyconnect.beta_action_impl(text,jsonb)';end if;
if md5(pg_get_functiondef('familyconnect.beta_active(uuid)'::regprocedure))<>'19647326882fdea9abbdd503b232024e' then raise exception 'Function drift: familyconnect.beta_active(uuid)';end if;
if md5(pg_get_functiondef('familyconnect.beta_membership_guard()'::regprocedure))<>'a6b58d34ede7a93be631abb1bff958f6' then raise exception 'Function drift: familyconnect.beta_membership_guard()';end if;
if md5(pg_get_functiondef('familyconnect.beta_self()'::regprocedure))<>'6f0bcf058189e057ba1d523dd32c3578' then raise exception 'Function drift: familyconnect.beta_self()';end if;
if md5(pg_get_functiondef('familyconnect.beta_social_impl(text,jsonb)'::regprocedure))<>'e0c067e462792eb60aad0979150aafd3' then raise exception 'Function drift: familyconnect.beta_social_impl(text,jsonb)';end if;
if md5(pg_get_functiondef('familyconnect.business_manage(uuid)'::regprocedure))<>'ff60e3f13fdfe7c45b625fc54c6d5196' then raise exception 'Function drift: familyconnect.business_manage(uuid)';end if;
if md5(pg_get_functiondef('familyconnect.business_moderator(uuid)'::regprocedure))<>'9ff4c880dd07195edada4c8dc10f826b' then raise exception 'Function drift: familyconnect.business_moderator(uuid)';end if;
if md5(pg_get_functiondef('familyconnect.business_read(uuid)'::regprocedure))<>'d3f0027f3333850ee615d806095fc2b0' then raise exception 'Function drift: familyconnect.business_read(uuid)';end if;
if md5(pg_get_functiondef('familyconnect.business_storage(text)'::regprocedure))<>'a3ace8e5d289a05ebb17dd2a6e174088' then raise exception 'Function drift: familyconnect.business_storage(text)';end if;
if md5(pg_get_functiondef('familyconnect.controls(uuid)'::regprocedure))<>'77ce686d330b58f2ed4792442c2cdb8f' then raise exception 'Function drift: familyconnect.controls(uuid)';end if;
if md5(pg_get_functiondef('familyconnect.cost_action_limit()'::regprocedure))<>'93398601aa86322d20b755bd785dff86' then raise exception 'Function drift: familyconnect.cost_action_limit()';end if;
if md5(pg_get_functiondef('familyconnect.cost_media_limit()'::regprocedure))<>'a9635516e1c1289adce1a73319eb7929' then raise exception 'Function drift: familyconnect.cost_media_limit()';end if;
if md5(pg_get_functiondef('familyconnect.fc_phase6_action(text,jsonb)'::regprocedure))<>'919225ee7e9d7e6aff44e8be4f921488' then raise exception 'Function drift: familyconnect.fc_phase6_action(text,jsonb)';end if;
if md5(pg_get_functiondef('familyconnect.growth_action_base(text,jsonb)'::regprocedure))<>'047e3e2c6e2398f4d1d2bf69f319bdcf' then raise exception 'Function drift: familyconnect.growth_action_base(text,jsonb)';end if;
if md5(pg_get_functiondef('familyconnect.growth_event()'::regprocedure))<>'de3029aae37f7463fbb977c19f4691ea' then raise exception 'Function drift: familyconnect.growth_event()';end if;
if md5(pg_get_functiondef('familyconnect.member(uuid,text[])'::regprocedure))<>'0ae39cbfd1a49963f78cbe01dd27ce32' then raise exception 'Function drift: familyconnect.member(uuid,text[])';end if;
if md5(pg_get_functiondef('familyconnect.mutate(text,jsonb)'::regprocedure))<>'add0bc420d27fc92ebe6f27fab119605' then raise exception 'Function drift: familyconnect.mutate(text,jsonb)';end if;
if md5(pg_get_functiondef('familyconnect.notify_message_deletion()'::regprocedure))<>'8fb00af87308ae8772adf5ba82ec929d' then raise exception 'Function drift: familyconnect.notify_message_deletion()';end if;
if md5(pg_get_functiondef('familyconnect.one_identity_per_network()'::regprocedure))<>'dbc9f848c74e9ae3520ded0c81f84d10' then raise exception 'Function drift: familyconnect.one_identity_per_network()';end if;
if md5(pg_get_functiondef('familyconnect.social_adult(uuid,uuid)'::regprocedure))<>'9d820b287de8ff1820288913e11f907a' then raise exception 'Function drift: familyconnect.social_adult(uuid,uuid)';end if;
if md5(pg_get_functiondef('familyconnect.social_asset(uuid)'::regprocedure))<>'a20743d12858a7f8b429d2970953b7d8' then raise exception 'Function drift: familyconnect.social_asset(uuid)';end if;
if md5(pg_get_functiondef('familyconnect.social_blocked(uuid,uuid)'::regprocedure))<>'8156e9ccf4df3b4d6c24042486dde744' then raise exception 'Function drift: familyconnect.social_blocked(uuid,uuid)';end if;
if md5(pg_get_functiondef('familyconnect.social_chat(uuid)'::regprocedure))<>'acb02b4895e1094c38594965ed1fe209' then raise exception 'Function drift: familyconnect.social_chat(uuid)';end if;
if md5(pg_get_functiondef('familyconnect.social_notification(uuid)'::regprocedure))<>'7aaaf08ad14eaecdb3dadf8de0a07d7c' then raise exception 'Function drift: familyconnect.social_notification(uuid)';end if;
if md5(pg_get_functiondef('familyconnect.social_owner(uuid)'::regprocedure))<>'5d1772549a02627213a3b40443666154' then raise exception 'Function drift: familyconnect.social_owner(uuid)';end if;
if md5(pg_get_functiondef('familyconnect.social_post(uuid)'::regprocedure))<>'10dfd13c7e899aee808de34a2e7cc52b' then raise exception 'Function drift: familyconnect.social_post(uuid)';end if;
if md5(pg_get_functiondef('familyconnect.social_reader(uuid)'::regprocedure))<>'50ac8696f32e4e2c77012c8edc37fc7f' then raise exception 'Function drift: familyconnect.social_reader(uuid)';end if;
if md5(pg_get_functiondef('familyconnect.social_storage(text)'::regprocedure))<>'49b0c2ec2e5dacdeb4a9cbe9a576f96f' then raise exception 'Function drift: familyconnect.social_storage(text)';end if;
if md5(pg_get_functiondef('familyconnect.visible(uuid)'::regprocedure))<>'7d4ad7f00ad4173385efc288034aa5b2' then raise exception 'Function drift: familyconnect.visible(uuid)';end if;
if md5(pg_get_functiondef('fc_action(text,jsonb)'::regprocedure))<>'892fc0caa7f28249743f3e839e0af269' then raise exception 'Function drift: fc_action(text,jsonb)';end if;
if md5(pg_get_functiondef('fc_beta_assign_admin(uuid,uuid,text)'::regprocedure))<>'98fb60c90ffdbd6db5c3457c8834785e' then raise exception 'Function drift: fc_beta_assign_admin(uuid,uuid,text)';end if;
if md5(pg_get_functiondef('fc_beta_authorize(uuid,boolean,boolean,text)'::regprocedure))<>'6bb366585fb0fb5282e0dea3acf7c8e1' then raise exception 'Function drift: fc_beta_authorize(uuid,boolean,boolean,text)';end if;
if md5(pg_get_functiondef('fc_beta_start_network(text,text,text,boolean)'::regprocedure))<>'076c468a68fa88dab5f8c66f0413a440' then raise exception 'Function drift: fc_beta_start_network(text,text,text,boolean)';end if;
if md5(pg_get_functiondef('fc_beta_status()'::regprocedure))<>'4ce0490bcc636b0aabf2ff2fe075201d' then raise exception 'Function drift: fc_beta_status()';end if;
if md5(pg_get_functiondef('fc_business_media_complete(uuid,integer,integer,integer)'::regprocedure))<>'db8972fc3e80c77b6561605c02dd6fc6' then raise exception 'Function drift: fc_business_media_complete(uuid,integer,integer,integer)';end if;
if md5(pg_get_functiondef('fc_business(text,jsonb)'::regprocedure))<>'7b7b7dbd33ffe5496ef431058364c619' then raise exception 'Function drift: fc_business(text,jsonb)';end if;
if md5(pg_get_functiondef('fc_business_view(uuid,uuid,text,text,text,uuid,boolean,boolean)'::regprocedure))<>'02fd319ebb5815d6267d12ca0a8a68db' then raise exception 'Function drift: fc_business_view(uuid,uuid,text,text,text,uuid,boolean,boolean)';end if;
if md5(pg_get_functiondef('fc_engagement(text,uuid,jsonb)'::regprocedure))<>'767d26861490a82e697f82ea59043a9a' then raise exception 'Function drift: fc_engagement(text,uuid,jsonb)';end if;
if md5(pg_get_functiondef('fc_group_admin(uuid,uuid,boolean)'::regprocedure))<>'be854726520c3632048b944f4e6c5479' then raise exception 'Function drift: fc_group_admin(uuid,uuid,boolean)';end if;
if md5(pg_get_functiondef('fc_group_preview(text)'::regprocedure))<>'49c7231372262d782b6521d789cc72cd' then raise exception 'Function drift: fc_group_preview(text)';end if;
if md5(pg_get_functiondef('fc_growth(text,jsonb)'::regprocedure))<>'4232d5273f56a9ae7677375344f78242' then raise exception 'Function drift: fc_growth(text,jsonb)';end if;
if md5(pg_get_functiondef('fc_guardian(text,uuid,uuid)'::regprocedure))<>'cd986a96e60133f199205318b0e2903f' then raise exception 'Function drift: fc_guardian(text,uuid,uuid)';end if;
if md5(pg_get_functiondef('fc_invitation_preview(text)'::regprocedure))<>'f52870b29359a8bf9bd0c08ede0b629f' then raise exception 'Function drift: fc_invitation_preview(text)';end if;
if md5(pg_get_functiondef('fc_media_complete(uuid,integer,integer,integer)'::regprocedure))<>'5c0cad441511bbee4abb1c5cdc9fd504' then raise exception 'Function drift: fc_media_complete(uuid,integer,integer,integer)';end if;
if md5(pg_get_functiondef('fc_my_reveals()'::regprocedure))<>'6e8185ab2bf2fd4de5c7e68f1217dd83' then raise exception 'Function drift: fc_my_reveals()';end if;
if md5(pg_get_functiondef('fc_onboarding_measure(text,boolean)'::regprocedure))<>'42a87e8fbe8a17992615c3a8d0caa96c' then raise exception 'Function drift: fc_onboarding_measure(text,boolean)';end if;
if md5(pg_get_functiondef('fc_review_queue()'::regprocedure))<>'9b70f60c7c95cf3b4ff5b91f66cc8cdc' then raise exception 'Function drift: fc_review_queue()';end if;
if md5(pg_get_functiondef('fc_snapshot()'::regprocedure))<>'8b78913a0dcc4be2671f7a3c08705454' then raise exception 'Function drift: fc_snapshot()';end if;
if md5(pg_get_functiondef('fc_social_maintenance()'::regprocedure))<>'073c39c115de28170a31cf01861f8ed6' then raise exception 'Function drift: fc_social_maintenance()';end if;
if md5(pg_get_functiondef('fc_social(text,jsonb)'::regprocedure))<>'aa62279fca9ec1c5e344ec3203756431' then raise exception 'Function drift: fc_social(text,jsonb)';end if;
if md5(pg_get_functiondef('fc_social_view(uuid,uuid,uuid,timestamp with time zone,uuid)'::regprocedure))<>'2d927dc24451832d6bace9c0476373c6' then raise exception 'Function drift: fc_social_view(uuid,uuid,uuid,timestamp with time zone,uuid)';end if;
end$$;
create temporary table fc_invitation_before(name text,n bigint,digest text) on commit drop;
create temporary table fc_invitation_after(name text,n bigint,digest text) on commit drop;
insert into fc_invitation_before select 'auth.audit_log_entries',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."audit_log_entries" r;
insert into fc_invitation_before select 'auth.custom_oauth_providers',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."custom_oauth_providers" r;
insert into fc_invitation_before select 'auth.flow_state',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."flow_state" r;
insert into fc_invitation_before select 'auth.identities',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."identities" r;
insert into fc_invitation_before select 'auth.instances',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."instances" r;
insert into fc_invitation_before select 'auth.mfa_amr_claims',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."mfa_amr_claims" r;
insert into fc_invitation_before select 'auth.mfa_challenges',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."mfa_challenges" r;
insert into fc_invitation_before select 'auth.mfa_factors',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."mfa_factors" r;
insert into fc_invitation_before select 'auth.mfa_recovery_code_sets',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."mfa_recovery_code_sets" r;
insert into fc_invitation_before select 'auth.mfa_recovery_codes',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."mfa_recovery_codes" r;
insert into fc_invitation_before select 'auth.oauth_authorizations',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."oauth_authorizations" r;
insert into fc_invitation_before select 'auth.oauth_client_states',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."oauth_client_states" r;
insert into fc_invitation_before select 'auth.oauth_clients',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."oauth_clients" r;
insert into fc_invitation_before select 'auth.oauth_consents',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."oauth_consents" r;
insert into fc_invitation_before select 'auth.one_time_tokens',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."one_time_tokens" r;
insert into fc_invitation_before select 'auth.refresh_tokens',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."refresh_tokens" r;
insert into fc_invitation_before select 'auth.saml_providers',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."saml_providers" r;
insert into fc_invitation_before select 'auth.saml_relay_states',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."saml_relay_states" r;
insert into fc_invitation_before select 'auth.schema_migrations',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."schema_migrations" r;
insert into fc_invitation_before select 'auth.scim_tokens',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."scim_tokens" r;
insert into fc_invitation_before select 'auth.scim_users',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."scim_users" r;
insert into fc_invitation_before select 'auth.sessions',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."sessions" r;
insert into fc_invitation_before select 'auth.sso_domains',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."sso_domains" r;
insert into fc_invitation_before select 'auth.sso_providers',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."sso_providers" r;
insert into fc_invitation_before select 'auth.users',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."users" r;
insert into fc_invitation_before select 'auth.webauthn_challenges',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."webauthn_challenges" r;
insert into fc_invitation_before select 'auth.webauthn_credentials',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."webauthn_credentials" r;
insert into fc_invitation_before select 'familyconnect.audit',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."audit" r;
insert into fc_invitation_before select 'familyconnect.beta_admissions',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."beta_admissions" r;
insert into fc_invitation_before select 'familyconnect.beta_operator_audit',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."beta_operator_audit" r;
insert into fc_invitation_before select 'familyconnect.blocks',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."blocks" r;
insert into fc_invitation_before select 'familyconnect.builder_receipts',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."builder_receipts" r;
insert into fc_invitation_before select 'familyconnect.business_links',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."business_links" r;
insert into fc_invitation_before select 'familyconnect.business_media',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."business_media" r;
insert into fc_invitation_before select 'familyconnect.business_owners',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."business_owners" r;
insert into fc_invitation_before select 'familyconnect.business_reports',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."business_reports" r;
insert into fc_invitation_before select 'familyconnect.business_reviews',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."business_reviews" r;
insert into fc_invitation_before select 'familyconnect.businesses',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."businesses" r;
insert into fc_invitation_before select 'familyconnect.claims',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."claims" r;
insert into fc_invitation_before select 'familyconnect.comments',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."comments" r;
insert into fc_invitation_before select 'familyconnect.connections',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."connections" r;
insert into fc_invitation_before select 'familyconnect.conversation_members',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."conversation_members" r;
insert into fc_invitation_before select 'familyconnect.conversations',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."conversations" r;
insert into fc_invitation_before select 'familyconnect.engagement_days',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."engagement_days" r;
insert into fc_invitation_before select 'familyconnect.engagement_preferences',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."engagement_preferences" r;
insert into fc_invitation_before select 'familyconnect.engagement_visits',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."engagement_visits" r;
insert into fc_invitation_before select 'familyconnect.family_events',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."family_events" r;
insert into fc_invitation_before select 'familyconnect.group_links',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."group_links" r;
insert into fc_invitation_before select 'familyconnect.guardian_requests',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."guardian_requests" r;
insert into fc_invitation_before select 'familyconnect.guardians',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."guardians" r;
insert into fc_invitation_before select 'familyconnect.invitations',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."invitations" r;
insert into fc_invitation_before select 'familyconnect.join_requests',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."join_requests" r;
insert into fc_invitation_before select 'familyconnect.media_cost_reservations',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."media_cost_reservations" r;
insert into fc_invitation_before select 'familyconnect.memberships',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."memberships" r;
insert into fc_invitation_before select 'familyconnect.messages',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."messages" r;
insert into fc_invitation_before select 'familyconnect.networks',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."networks" r;
insert into fc_invitation_before select 'familyconnect.notifications',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."notifications" r;
insert into fc_invitation_before select 'familyconnect.onboarding_progress',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."onboarding_progress" r;
insert into fc_invitation_before select 'familyconnect.parentages',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."parentages" r;
insert into fc_invitation_before select 'familyconnect.partnership_events',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."partnership_events" r;
insert into fc_invitation_before select 'familyconnect.partnerships',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."partnerships" r;
insert into fc_invitation_before select 'familyconnect.people',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."people" r;
insert into fc_invitation_before select 'familyconnect.person_accounts',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."person_accounts" r;
insert into fc_invitation_before select 'familyconnect.post_media',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."post_media" r;
insert into fc_invitation_before select 'familyconnect.posts',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."posts" r;
insert into fc_invitation_before select 'familyconnect.progress',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."progress" r;
insert into fc_invitation_before select 'familyconnect.proposals',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."proposals" r;
insert into fc_invitation_before select 'familyconnect.reactions',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."reactions" r;
insert into fc_invitation_before select 'familyconnect.receipts',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."receipts" r;
insert into fc_invitation_before select 'familyconnect.reports',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."reports" r;
insert into fc_invitation_before select 'familyconnect.social_limits',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."social_limits" r;
insert into fc_invitation_before select 'familyconnect.social_profiles',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."social_profiles" r;
insert into fc_invitation_before select 'familyconnect_migrations.ledger',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect_migrations"."ledger" r where version not in ('20261128000100_invitation_risk_policy.sql','20261128000200_invitation_delivery.sql');
insert into fc_invitation_before select 'public.families',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "public"."families" r;
insert into fc_invitation_before select 'public.family_memberships',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "public"."family_memberships" r;
insert into fc_invitation_before select 'public.invites',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "public"."invites" r;
insert into fc_invitation_before select 'realtime.messages',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "realtime"."messages" r;
insert into fc_invitation_before select 'realtime.messages_2026_11_26',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "realtime"."messages_2026_11_26" r;
insert into fc_invitation_before select 'realtime.messages_2026_11_27',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "realtime"."messages_2026_11_27" r;
insert into fc_invitation_before select 'realtime.messages_2026_11_28',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "realtime"."messages_2026_11_28" r;
insert into fc_invitation_before select 'realtime.messages_2026_11_29',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "realtime"."messages_2026_11_29" r;
insert into fc_invitation_before select 'realtime.messages_2026_11_30',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "realtime"."messages_2026_11_30" r;
insert into fc_invitation_before select 'realtime.messages_2026_12_01',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "realtime"."messages_2026_12_01" r;
insert into fc_invitation_before select 'realtime.schema_migrations',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "realtime"."schema_migrations" r;
insert into fc_invitation_before select 'realtime.subscription',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "realtime"."subscription" r;
insert into fc_invitation_before select 'storage.bucket_lifecycle_states',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "storage"."bucket_lifecycle_states" r;
insert into fc_invitation_before select 'storage.buckets',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "storage"."buckets" r;
insert into fc_invitation_before select 'storage.buckets_analytics',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "storage"."buckets_analytics" r;
insert into fc_invitation_before select 'storage.buckets_vectors',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "storage"."buckets_vectors" r;
insert into fc_invitation_before select 'storage.lifecycle_abandoned_artifacts',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "storage"."lifecycle_abandoned_artifacts" r;
insert into fc_invitation_before select 'storage.migrations',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "storage"."migrations" r;
insert into fc_invitation_before select 'storage.objects',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "storage"."objects" r;
insert into fc_invitation_before select 'storage.s3_multipart_uploads',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "storage"."s3_multipart_uploads" r;
insert into fc_invitation_before select 'storage.s3_multipart_uploads_parts',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "storage"."s3_multipart_uploads_parts" r;
insert into fc_invitation_before select 'storage.vector_indexes',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "storage"."vector_indexes" r;
insert into fc_invitation_before select 'vault.secrets',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "vault"."secrets" r;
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

insert into familyconnect_migrations.ledger(version,sha256) values('20261128000100_invitation_risk_policy.sql','214ee727e2b3b689e1f338159e3332d87da0ed75859c82c951a1832878d97e80');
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

insert into familyconnect_migrations.ledger(version,sha256) values('20261128000200_invitation_delivery.sql','5bc09e97f534425e040f78cb68dd48df73164d6eeb0ca5adb43fe436bfdb7f68');
insert into fc_invitation_after select 'auth.audit_log_entries',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."audit_log_entries" r;
insert into fc_invitation_after select 'auth.custom_oauth_providers',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."custom_oauth_providers" r;
insert into fc_invitation_after select 'auth.flow_state',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."flow_state" r;
insert into fc_invitation_after select 'auth.identities',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."identities" r;
insert into fc_invitation_after select 'auth.instances',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."instances" r;
insert into fc_invitation_after select 'auth.mfa_amr_claims',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."mfa_amr_claims" r;
insert into fc_invitation_after select 'auth.mfa_challenges',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."mfa_challenges" r;
insert into fc_invitation_after select 'auth.mfa_factors',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."mfa_factors" r;
insert into fc_invitation_after select 'auth.mfa_recovery_code_sets',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."mfa_recovery_code_sets" r;
insert into fc_invitation_after select 'auth.mfa_recovery_codes',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."mfa_recovery_codes" r;
insert into fc_invitation_after select 'auth.oauth_authorizations',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."oauth_authorizations" r;
insert into fc_invitation_after select 'auth.oauth_client_states',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."oauth_client_states" r;
insert into fc_invitation_after select 'auth.oauth_clients',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."oauth_clients" r;
insert into fc_invitation_after select 'auth.oauth_consents',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."oauth_consents" r;
insert into fc_invitation_after select 'auth.one_time_tokens',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."one_time_tokens" r;
insert into fc_invitation_after select 'auth.refresh_tokens',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."refresh_tokens" r;
insert into fc_invitation_after select 'auth.saml_providers',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."saml_providers" r;
insert into fc_invitation_after select 'auth.saml_relay_states',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."saml_relay_states" r;
insert into fc_invitation_after select 'auth.schema_migrations',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."schema_migrations" r;
insert into fc_invitation_after select 'auth.scim_tokens',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."scim_tokens" r;
insert into fc_invitation_after select 'auth.scim_users',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."scim_users" r;
insert into fc_invitation_after select 'auth.sessions',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."sessions" r;
insert into fc_invitation_after select 'auth.sso_domains',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."sso_domains" r;
insert into fc_invitation_after select 'auth.sso_providers',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."sso_providers" r;
insert into fc_invitation_after select 'auth.users',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."users" r;
insert into fc_invitation_after select 'auth.webauthn_challenges',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."webauthn_challenges" r;
insert into fc_invitation_after select 'auth.webauthn_credentials',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "auth"."webauthn_credentials" r;
insert into fc_invitation_after select 'familyconnect.audit',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."audit" r;
insert into fc_invitation_after select 'familyconnect.beta_admissions',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."beta_admissions" r;
insert into fc_invitation_after select 'familyconnect.beta_operator_audit',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."beta_operator_audit" r;
insert into fc_invitation_after select 'familyconnect.blocks',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."blocks" r;
insert into fc_invitation_after select 'familyconnect.builder_receipts',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."builder_receipts" r;
insert into fc_invitation_after select 'familyconnect.business_links',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."business_links" r;
insert into fc_invitation_after select 'familyconnect.business_media',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."business_media" r;
insert into fc_invitation_after select 'familyconnect.business_owners',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."business_owners" r;
insert into fc_invitation_after select 'familyconnect.business_reports',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."business_reports" r;
insert into fc_invitation_after select 'familyconnect.business_reviews',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."business_reviews" r;
insert into fc_invitation_after select 'familyconnect.businesses',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."businesses" r;
insert into fc_invitation_after select 'familyconnect.claims',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."claims" r;
insert into fc_invitation_after select 'familyconnect.comments',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."comments" r;
insert into fc_invitation_after select 'familyconnect.connections',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."connections" r;
insert into fc_invitation_after select 'familyconnect.conversation_members',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."conversation_members" r;
insert into fc_invitation_after select 'familyconnect.conversations',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."conversations" r;
insert into fc_invitation_after select 'familyconnect.engagement_days',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."engagement_days" r;
insert into fc_invitation_after select 'familyconnect.engagement_preferences',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."engagement_preferences" r;
insert into fc_invitation_after select 'familyconnect.engagement_visits',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."engagement_visits" r;
insert into fc_invitation_after select 'familyconnect.family_events',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."family_events" r;
insert into fc_invitation_after select 'familyconnect.group_links',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."group_links" r;
insert into fc_invitation_after select 'familyconnect.guardian_requests',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."guardian_requests" r;
insert into fc_invitation_after select 'familyconnect.guardians',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."guardians" r;
insert into fc_invitation_after select 'familyconnect.invitations',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."invitations" r;
insert into fc_invitation_after select 'familyconnect.join_requests',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."join_requests" r;
insert into fc_invitation_after select 'familyconnect.media_cost_reservations',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."media_cost_reservations" r;
insert into fc_invitation_after select 'familyconnect.memberships',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."memberships" r;
insert into fc_invitation_after select 'familyconnect.messages',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."messages" r;
insert into fc_invitation_after select 'familyconnect.networks',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."networks" r;
insert into fc_invitation_after select 'familyconnect.notifications',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."notifications" r;
insert into fc_invitation_after select 'familyconnect.onboarding_progress',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."onboarding_progress" r;
insert into fc_invitation_after select 'familyconnect.parentages',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."parentages" r;
insert into fc_invitation_after select 'familyconnect.partnership_events',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."partnership_events" r;
insert into fc_invitation_after select 'familyconnect.partnerships',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."partnerships" r;
insert into fc_invitation_after select 'familyconnect.people',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."people" r;
insert into fc_invitation_after select 'familyconnect.person_accounts',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."person_accounts" r;
insert into fc_invitation_after select 'familyconnect.post_media',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."post_media" r;
insert into fc_invitation_after select 'familyconnect.posts',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."posts" r;
insert into fc_invitation_after select 'familyconnect.progress',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."progress" r;
insert into fc_invitation_after select 'familyconnect.proposals',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."proposals" r;
insert into fc_invitation_after select 'familyconnect.reactions',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."reactions" r;
insert into fc_invitation_after select 'familyconnect.receipts',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."receipts" r;
insert into fc_invitation_after select 'familyconnect.reports',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."reports" r;
insert into fc_invitation_after select 'familyconnect.social_limits',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."social_limits" r;
insert into fc_invitation_after select 'familyconnect.social_profiles',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect"."social_profiles" r;
insert into fc_invitation_after select 'familyconnect_migrations.ledger',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "familyconnect_migrations"."ledger" r where version not in ('20261128000100_invitation_risk_policy.sql','20261128000200_invitation_delivery.sql');
insert into fc_invitation_after select 'public.families',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "public"."families" r;
insert into fc_invitation_after select 'public.family_memberships',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "public"."family_memberships" r;
insert into fc_invitation_after select 'public.invites',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "public"."invites" r;
insert into fc_invitation_after select 'realtime.messages',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "realtime"."messages" r;
insert into fc_invitation_after select 'realtime.messages_2026_11_26',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "realtime"."messages_2026_11_26" r;
insert into fc_invitation_after select 'realtime.messages_2026_11_27',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "realtime"."messages_2026_11_27" r;
insert into fc_invitation_after select 'realtime.messages_2026_11_28',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "realtime"."messages_2026_11_28" r;
insert into fc_invitation_after select 'realtime.messages_2026_11_29',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "realtime"."messages_2026_11_29" r;
insert into fc_invitation_after select 'realtime.messages_2026_11_30',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "realtime"."messages_2026_11_30" r;
insert into fc_invitation_after select 'realtime.messages_2026_12_01',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "realtime"."messages_2026_12_01" r;
insert into fc_invitation_after select 'realtime.schema_migrations',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "realtime"."schema_migrations" r;
insert into fc_invitation_after select 'realtime.subscription',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "realtime"."subscription" r;
insert into fc_invitation_after select 'storage.bucket_lifecycle_states',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "storage"."bucket_lifecycle_states" r;
insert into fc_invitation_after select 'storage.buckets',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "storage"."buckets" r;
insert into fc_invitation_after select 'storage.buckets_analytics',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "storage"."buckets_analytics" r;
insert into fc_invitation_after select 'storage.buckets_vectors',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "storage"."buckets_vectors" r;
insert into fc_invitation_after select 'storage.lifecycle_abandoned_artifacts',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "storage"."lifecycle_abandoned_artifacts" r;
insert into fc_invitation_after select 'storage.migrations',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "storage"."migrations" r;
insert into fc_invitation_after select 'storage.objects',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "storage"."objects" r;
insert into fc_invitation_after select 'storage.s3_multipart_uploads',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "storage"."s3_multipart_uploads" r;
insert into fc_invitation_after select 'storage.s3_multipart_uploads_parts',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "storage"."s3_multipart_uploads_parts" r;
insert into fc_invitation_after select 'storage.vector_indexes',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "storage"."vector_indexes" r;
insert into fc_invitation_after select 'vault.secrets',count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\n' order by to_jsonb(r)::text COLLATE "C"),'')) from "vault"."secrets" r;
do $$begin
 if exists((select * from fc_invitation_before except select * from fc_invitation_after) union all (select * from fc_invitation_after except select * from fc_invitation_before)) then raise exception 'Existing records changed; rollback';end if;
 if exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='familyconnect' and c.relkind='r' and not c.relrowsecurity) then raise exception 'RLS missing';end if;
end$$;
commit;
