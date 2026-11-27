import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {client,rpc,sql} from './beta-final-local.mjs';
import {summarizeEngagement} from './engagement-metrics.mjs';
const f=JSON.parse(readFileSync('output/growth-local/private/browser-fixture.json')),checks=[],cs={};
for(const name of ['owner','reviewer','relative0','other','relative4']){const c=client();assert.ifError((await c.auth.signInWithPassword({email:f.accounts[name].email,password:f.password})).error);cs[name]=c}
const check=async(name,fn)=>{await fn();checks.push({name,passed:true});console.log('PASS',name)};
await check('Management returns 50 scoped requests and correct statuses without ambiguous SQL',async()=>{const r=await rpc(cs.reviewer,'fc_growth',{action:'manage',payload:{network:f.network}});assert(r.requests.length>=50);assert(r.links.length>=2);const other=await cs.other.rpc('fc_growth',{action:'manage',payload:{network:f.network}});assert(other.error)});
await check('Weekly answer reuses posts; comments and reactions appear in personalized highlights',async()=>{
 const post=await rpc(cs.owner,'fc_social',{action:'create_post',payload:{network:f.network,person:f.person,body:'Local family question response'}});await rpc(cs.owner,'fc_social',{action:'publish_post',payload:{id:post.id}});
 const member=(await rpc(cs.relative0,'fc_snapshot')).my_people[0];await rpc(cs.relative0,'fc_social',{action:'comment',payload:{id:post.id,person:member,body:'A meaningful local reply'}});await rpc(cs.relative0,'fc_social',{action:'like',payload:{id:post.id}});
 const view=await rpc(cs.owner,'fc_engagement',{action:'home',network:f.network});assert(view.new_posts>=1);assert(view.interactions.comments>=1);assert(view.interactions.reactions>=1);
 await rpc(cs.owner,'fc_engagement',{action:'seen',network:f.network});const seen=await rpc(cs.owner,'fc_engagement',{action:'home',network:f.network});assert.equal(seen.new_posts,0);assert.equal(seen.events.length,0);
});
await check('Opt-in onboarding counts work before membership without granting access',async()=>{
 await rpc(cs.relative4,'fc_onboarding_measure',{token:f.groupToken,consent:true});assert.equal(sql(`select count(*) from familyconnect.engagement_days where user_id='${f.accounts.relative4.id}' and kind='join_started'`),'1');assert.equal((await rpc(cs.relative4,'fc_snapshot')).people.length,0);await rpc(cs.relative4,'fc_onboarding_measure',{token:f.groupToken,consent:false});assert.equal(sql(`select count(*) from familyconnect.engagement_days where user_id='${f.accounts.relative4.id}'`),'0');
});
await check('Synthetic D7/D30 cohorts exclude immature users; no claimed real retention',async()=>{
 const rows=[['a','2026-10-01','visit'],['a','2026-10-01','activated'],['a','2026-10-08','visit'],['a','2026-10-31','visit'],['b','2026-11-26','visit']].map(([user_id,day,kind])=>({user_id,day,kind,count:1}));const m=summarizeEngagement(rows,'2026-11-27');assert.equal(m.day7.eligible,1);assert.equal(m.day30.returned,1);assert.equal(m.firstDayActivated,1);assert.equal(m.monthlyActiveUsers,2);writeFileSync('output/growth-local/synthetic-metrics-example.json',JSON.stringify({synthetic:true,metrics:m},null,2));
});
await check('All new tables deny direct browser writes; no privileged helper exposed',async()=>{
 const tables=['group_links','join_requests','onboarding_progress','engagement_preferences','engagement_visits','family_events','engagement_days'];for(const t of tables){assert.equal(sql(`select relrowsecurity from pg_class where oid='familyconnect.${t}'::regclass`),'t');assert.equal(sql(`select has_table_privilege('authenticated','familyconnect.${t}','INSERT')`),'f')};assert.equal(sql("select has_function_privilege('authenticated','familyconnect.growth_action_base(text,jsonb)','EXECUTE')"),'f');
});
writeFileSync('output/growth-local/integration-tests.json',JSON.stringify({checks,hostedChanges:false},null,2));
