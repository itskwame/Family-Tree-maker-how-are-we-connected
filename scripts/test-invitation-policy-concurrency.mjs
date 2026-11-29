import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import {admin,client,rpc,sql} from './beta-final-local.mjs';
const tag=Date.now(),password=randomUUID()+'Aa!9',checks=[];
const pass=s=>{checks.push(s);console.log('PASS '+s)};
async function actor(label,found=false){const email=`race-${tag}-${label}@example.test`,r=await admin.auth.admin.createUser({email,password,email_confirm:true});assert.ifError(r.error);const id=r.data.user.id,c=client();assert.ifError((await c.auth.signInWithPassword({email,password})).error);if(found)await rpc(admin,'fc_beta_authorize',{target:id,approved:true,allow_found:true,reason:'Synthetic concurrency fixture'});return {id,c,email}}
const owner=await actor('owner',true),a=await actor('a'),b=await actor('b'),same=await actor('same'),groupUser=await actor('group');
const n=await rpc(owner.c,'fc_beta_start_network',{network_name:'Concurrent policy '+tag,first_name:'Owner',last_name:'Synthetic',confirm_self:true});
const person=async label=>(await rpc(owner.c,'fc_action',{action:'add_relative',payload:{subject_id:n.person_id,relation:'other',kind:'unknown',category:'Relative',first:'Same name',last:label,age_class:'adult',different_person:true,request_id:randomUUID()}})).person_id;
const invite=async(p,email)=>{const i=await rpc(owner.c,'fc_action',{action:'create_invitation',payload:{target_id:p,inviter_id:n.person_id,email}});await rpc(owner.c,'fc_action',{action:'approve_invitation',payload:{id:i.id,known_adult:true}});return i};
const p=await person('Duplicate name'),ia=await invite(p,a.email),ib=await invite(p,b.email);
await Promise.all([rpc(a.c,'fc_invitation_resume',{token:ia.token}),rpc(b.c,'fc_invitation_resume',{token:ib.token})]);
const claimed=await Promise.all([[a,ia],[b,ib]].map(([u,i])=>u.c.rpc('fc_action',{action:'accept_invitation',payload:{token:i.token,confirm_self:true}})));
assert.equal(claimed.filter(r=>!r.error).length,1);assert.equal(sql(`select count(*) from familyconnect.person_accounts where person_id='${p}'`),'1');pass('Competing recipients cannot claim the same profile');
const s1=await invite(await person('Duplicate name'),same.email),s2=await invite(await person('Duplicate name'),same.email);
await rpc(same.c,'fc_invitation_resume',{token:s1.token});
const two=await Promise.all([s1,s2].map(i=>same.c.rpc('fc_action',{action:'accept_invitation',payload:{token:i.token,confirm_self:true}})));
assert.equal(two.filter(r=>!r.error).length,1);assert.equal(sql(`select count(*) from familyconnect.person_accounts a join familyconnect.people p on p.id=a.person_id where a.user_id='${same.id}' and p.network_id='${n.network_id}'`),'1');pass('Concurrent invitations cannot claim two profiles for one user in a family');
const queueUser=await actor('queue'),q1=await invite(await person('Queue 1'),queueUser.email),q2=await invite(await person('Queue 2'),queueUser.email);
const queued=await Promise.all([q1,q2].map(i=>owner.c.rpc('fc_invitation_enqueue',{token:i.token})));
assert.equal(queued.filter(r=>!r.error).length,1);pass('Atomic recipient cooldown prevents parallel duplicate email intents');
const index=queued.findIndex(r=>!r.error),intent=queued[index].data.id,token=[q1,q2][index].token;
// Mark account unverified only in this synthetic local test to exercise send claiming.
sql(`update auth.users set email_confirmed_at=null where id='${queueUser.id}'`);
const workers=await Promise.all([1,2].map(()=>admin.rpc('fc_invitation_delivery_claim',{intent,token})));
workers.forEach(r=>assert.ifError(r.error));assert.equal(workers.filter(r=>r.data.send).length,1);pass('Concurrent broker workers authorize exactly one email attempt');
await rpc(admin,'fc_invitation_delivery_result',{intent,accepted:false});assert.equal((await rpc(owner.c,'fc_invitation_enqueue',{token})).status,'uncertain');assert.equal((await rpc(admin,'fc_invitation_delivery_claim',{intent,token})).send,false);pass('Uncertain attempt cannot be reclaimed or retried');
const group=await rpc(owner.c,'fc_growth',{action:'create_link',payload:{network:n.network_id,days:7,family_label:'Synthetic group',inviter_label:'Owner'}});
const join=await rpc(groupUser.c,'fc_growth',{action:'request_join',payload:{token:group.token,first:'Known',last:'Adult',adult:true}});
const gp=await person('Group target');await rpc(owner.c,'fc_growth',{action:'review_join',payload:{network:n.network_id,id:join.id,person:gp,inviter:n.person_id,known_adult:true,decision:'approve'}});
const complete=await rpc(groupUser.c,'fc_growth',{action:'complete_join',payload:{id:join.id,confirm_self:true}});assert.equal(complete.person_id,gp);pass('Group creator approves known adult; verified account completes without operator admission');
const selfJoin=await rpc(owner.c,'fc_growth',{action:'request_join',payload:{token:group.token,first:'Owner',last:'Synthetic',adult:true}});
assert((await owner.c.rpc('fc_growth',{action:'review_join',payload:{network:n.network_id,id:selfJoin.id,person:await person('Self'),inviter:n.person_id,known_adult:true,decision:'approve'}})).error);pass('Group creator cannot review their own membership request');
// Group intake identity cannot be converted into an approval by that recipient.
await rpc(admin,'fc_invitation_intake_submit',{token:group.token,email:owner.email,first_name:'Owner',last_name:'Synthetic',known_relative:''});
const intake=(await rpc(owner.c,'fc_invitation_intake_review',{action:'list',network:n.network_id}))[0];
assert((await owner.c.rpc('fc_invitation_intake_review',{action:'approve',network:n.network_id,payload:{id:intake.id,person:gp,inviter:n.person_id,known_adult:true}})).error);pass('Pre-auth intake recipient cannot approve their own request');
writeFileSync('output/invitation-policy/local/concurrency-tests.json',JSON.stringify({at:new Date().toISOString(),passed:true,checks,hostedWrites:false,emailsSent:0,syntheticLocalOnly:true},null,2));
