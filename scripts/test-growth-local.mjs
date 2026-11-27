import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {admin,client,sql,rpc,cfg} from './beta-final-local.mjs';
const out='output/growth-local';mkdirSync(out,{recursive:true});mkdirSync(out+'/private',{recursive:true});
if(sql("select count(*) from information_schema.columns where table_schema='familyconnect' and table_name='proposals' and column_name='guidance_note'")==='0')sql('begin;'+readFileSync('local/phase6/supabase/migrations/20261127000200_growth_guidance.sql','utf8')+'commit;');
const checks=[],accounts={},tag=Date.now(),password=randomUUID()+'Aa!9';
const check=async(name,fn)=>{await fn();checks.push({name,passed:true});console.log('PASS',name)};
const denied=async p=>assert((await p).error,'Expected denial');
async function make(name){const email=`growth-${tag}-${name}@example.test`;const r=await admin.auth.admin.createUser({email,password,email_confirm:true});assert.ifError(r.error);const c=client();assert.ifError((await c.auth.signInWithPassword({email,password})).error);return accounts[name]={id:r.data.user.id,email,c};}
for(const name of ['owner','reviewer','outsider','other','pending',...Array.from({length:50},(_,i)=>'relative'+i)])await make(name);
const admit=name=>rpc(admin,'fc_beta_authorize',{target:accounts[name].id,approved:true,allow_found:name==='owner'||name==='other',reason:'Local growth scenario only'});
for(const name of ['owner','reviewer','other'])await admit(name);
const family=await rpc(accounts.owner.c,'fc_beta_start_network',{network_name:'Cedar family — local test',first_name:'Alex',last_name:'Cedar',confirm_self:true});
const second=await rpc(accounts.other.c,'fc_beta_start_network',{network_name:'River family — local test',first_name:'Sam',last_name:'River',confirm_self:true});
await rpc(admin,'fc_beta_assign_admin',{target:accounts.reviewer.id,network:family.network_id,reason:'Independent local family reviewer'});
const g=(name,action,payload={})=>rpc(accounts[name].c,'fc_growth',{action,payload});const n=family.network_id;
let link,requests=[];
await check('Seven and thirty day reusable links; no arbitrary expiry; hashed tokens only',async()=>{
 link=await g('owner','create_link',{network:n,days:7,family_label:'Cedar family',inviter_label:'Alex'});
 await g('owner','create_link',{network:n,days:30,family_label:'Cedar family',inviter_label:'Alex'});
 await denied(accounts.owner.c.rpc('fc_growth',{action:'create_link',payload:{network:n,days:365,family_label:'Bad',inviter_label:'Bad'}}));
 assert.equal(sql(`select count(*) from familyconnect.group_links where token_hash='${link.token}'`),'0');
 const p=await rpc(client(),'fc_group_preview',{token:link.token});assert.deepEqual(Object.keys(p).sort(),['family','inviter','valid']);
});
await check('Fifty relatives can reuse one group-chat link without receiving family access',async()=>{
 for(let i=0;i<50;i++){requests.push(await g('relative'+i,'request_join',{token:link.token,first:'Relative',last:String(i),known:'Alex',relationship:'Cousin',adult:true}));}
 assert.equal(new Set(requests.map(r=>r.id)).size,50);
 assert.equal(sql(`select count(*) from familyconnect.memberships where network_id='${n}'`),'2');
 assert.equal((await rpc(accounts.relative0.c,'fc_snapshot')).people.length,0);
});
await check('Repeated requests idempotent; forwarded link grants no claim or admission',async()=>{
 const again=await g('relative0','request_join',{token:link.token,first:'Other',adult:true});assert.equal(again.id,requests[0].id);
 await denied(accounts.relative0.c.rpc('fc_growth',{action:'complete_join',payload:{id:requests[0].id,confirm_self:true}}));
 await denied(accounts.outsider.c.rpc('fc_growth',{action:'manage',payload:{network:n}}));
 await denied(client().rpc('fc_growth',{action:'request_join',payload:{token:link.token,first:'Anonymous',adult:true}}));
});
await check('Link creator cannot review; different branch administrator cannot review',async()=>{
 const payload={network:n,id:requests[0].id,decision:'approve',identity_checked:true,checked_duplicates:true};
 await denied(accounts.owner.c.rpc('fc_growth',{action:'review_join',payload}));await denied(accounts.other.c.rpc('fc_growth',{action:'review_join',payload}));
 await g('reviewer','review_join',payload);
 await denied(accounts.relative0.c.rpc('fc_growth',{action:'complete_join',payload:{id:requests[0].id,confirm_self:true}}));
});
await check('Verified independent review plus platform admission plus self-confirmation required',async()=>{
 await admit('relative0');await denied(accounts.relative0.c.rpc('fc_growth',{action:'complete_join',payload:{id:requests[0].id,confirm_self:false}}));
 const results=await Promise.all([g('relative0','complete_join',{id:requests[0].id,confirm_self:true}),g('relative0','complete_join',{id:requests[0].id,confirm_self:true})]);assert.equal(results[0].person_id,results[1].person_id);
 assert.equal(sql(`select count(*) from familyconnect.person_accounts where user_id='${accounts.relative0.id}'`),'1');
});
await check('Cousin with unknown path joins without fabricated ancestry',async()=>{
 assert.equal(sql(`select count(*) from familyconnect.parentages where network_id='${n}'`),'0');
 const r=await rpc(accounts.owner.c,'fc_action',{action:'add_relative',payload:{subject_id:family.person_id,relation:'other',kind:'unknown',category:'Cousin',guidance_note:'We do not know our shared ancestor',first:'Taylor',last:'Cedar',age_class:'adult',request_id:randomUUID()}});
 assert.equal(sql(`select status from familyconnect.proposals where id='${r.proposal_id}'`),'pending');assert.equal(sql(`select guidance_note from familyconnect.proposals where id='${r.proposal_id}'`),'We do not know our shared ancestor');
});
let duplicate;
await check('Duplicate names require existing record review; no automatic merge or second profile',async()=>{
 duplicate=await rpc(accounts.owner.c,'fc_action',{action:'add_relative',payload:{subject_id:family.person_id,relation:'other',kind:'unknown',category:'Cousin',first:'Relative',last:'1',age_class:'adult',request_id:randomUUID()}});
 await denied(accounts.reviewer.c.rpc('fc_growth',{action:'review_join',payload:{network:n,id:requests[1].id,decision:'approve',identity_checked:true,checked_duplicates:true}}));
 await g('reviewer','review_join',{network:n,id:requests[1].id,decision:'approve',identity_checked:true,checked_duplicates:true,person:duplicate.person_id});await admit('relative1');await g('relative1','complete_join',{id:requests[1].id,confirm_self:true});
 assert.equal(sql(`select count(*) from familyconnect.people where network_id='${n}' and first_name='Relative' and last_name='1'`),'1');
 await denied(accounts.reviewer.c.rpc('fc_growth',{action:'review_join',payload:{network:n,id:requests[2].id,decision:'approve',identity_checked:true,person:duplicate.person_id}}));
});
await check('Revocation and expiration invalidate preview and pending admission',async()=>{
 const rev=await g('owner','create_link',{network:n,days:7,family_label:'Revocable',inviter_label:'Alex'});const req=await g('pending','request_join',{token:rev.token,first:'Pending',adult:true});await g('reviewer','review_join',{network:n,id:req.id,decision:'approve',identity_checked:true,checked_duplicates:true});await admit('pending');await g('owner','revoke_link',{network:n,id:rev.id});assert.deepEqual(await rpc(client(),'fc_group_preview',{token:rev.token}),{});await denied(accounts.pending.c.rpc('fc_growth',{action:'complete_join',payload:{id:req.id,confirm_self:true}}));
 sql(`update familyconnect.group_links set expires_at=now()-interval '1 second' where id='${rev.id}'`);assert.deepEqual(await rpc(client(),'fc_group_preview',{token:rev.token}),{});
});
await check('Independent partnership review creates partnership only; no parentage',async()=>{
 const r=await rpc(accounts.owner.c,'fc_action',{action:'add_relative',payload:{subject_id:family.person_id,relation:'other',kind:'partnership',category:'Spouse',first:'Morgan',last:'Cedar',age_class:'adult',request_id:randomUUID()}});
 await denied(accounts.owner.c.rpc('fc_growth',{action:'review_partnership',payload:{network:n,id:r.proposal_id,evidence_checked:true,kind:'marriage'}}));
 await g('reviewer','review_partnership',{network:n,id:r.proposal_id,evidence_checked:true,kind:'marriage'});assert.equal(sql(`select count(*) from familyconnect.partnerships where network_id='${n}'`),'1');assert.equal(sql(`select count(*) from familyconnect.parentages where network_id='${n}'`),'0');
});
await check('Saved onboarding is private, resumable and bounded',async()=>{await g('relative3','save_onboarding',{first:'Saved',known:'Not sure',step:2});assert.equal((await g('relative3','my_onboarding')).draft.first,'Saved');assert.notEqual((await g('relative4','my_onboarding')).draft.first,'Saved');await denied(accounts.relative3.c.rpc('fc_growth',{action:'save_onboarding',payload:{known:'x'.repeat(5000)}}));});
await check('Family events isolated; birthday visibility respected; preferences default to no digest/measurement',async()=>{
 const e=await rpc(accounts.owner.c,'fc_engagement',{action:'home',network:n});assert(e.events.some(x=>x.kind==='partnership'));assert.equal(e.preferences.digest,false);assert.equal(e.preferences.measurement,false);
 await denied(accounts.other.c.rpc('fc_engagement',{action:'home',network:n}));
 sql(`insert into familyconnect.social_profiles(person_id,display_name,birthday,share_birthday) values('${family.person_id}','Alex',to_char(current_date,'MM-DD'),false)`);
 assert.equal((await rpc(accounts.owner.c,'fc_engagement',{action:'home',network:n})).birthdays.length,0);sql(`update familyconnect.social_profiles set share_birthday=true where person_id='${family.person_id}'`);assert.equal((await rpc(accounts.owner.c,'fc_engagement',{action:'home',network:n})).birthdays.length,1);
});
await check('Measurements opt-in; no text metadata; opting out deletes usage',async()=>{
 await rpc(accounts.owner.c,'fc_engagement',{action:'measure',network:n,payload:{kind:'visit'}});assert.equal(sql(`select count(*) from familyconnect.engagement_days where user_id='${accounts.owner.id}'`),'0');
 await rpc(accounts.owner.c,'fc_engagement',{action:'preferences',payload:{measurement:true}});await rpc(accounts.owner.c,'fc_engagement',{action:'measure',network:n,payload:{kind:'visit',seconds:10,clicks:3}});assert.equal(sql(`select count(*) from familyconnect.engagement_days where user_id='${accounts.owner.id}'`),'1');
 await rpc(accounts.owner.c,'fc_engagement',{action:'preferences',payload:{measurement:false}});assert.equal(sql(`select count(*) from familyconnect.engagement_days where user_id='${accounts.owner.id}'`),'0');
});
writeFileSync(out+'/database-tests.json',JSON.stringify({localUrl:cfg.API_URL,checks,groupSize:50,hostedChanges:false},null,2));
writeFileSync(out+'/private/browser-fixture.json',JSON.stringify({password,network:n,person:family.person_id,groupToken:link.token,accounts:Object.fromEntries(Object.entries(accounts).map(([k,v])=>[k,{email:v.email,id:v.id}]))}));
console.log('Completed',checks.length,'local scenario checks');
