// Synthetic local recipients only; real SMTP and hosted services are never used.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {readFileSync,writeFileSync,unlinkSync} from 'node:fs';
import {cfg,admin,client,rpc,sql} from './beta-final-local.mjs';
const fixture=JSON.parse(readFileSync('output/growth-local/private/browser-fixture.json'));
const checks=[],tag=Date.now(),password=randomUUID()+'aA!9';
const checked=(name)=>{checks.push({name,passed:true});console.log('PASS',name)};
const run=(args)=>{const r=spawnSync('docker',args,{encoding:'utf8'});assert.equal(r.status,0,'Local Docker operation failed');return r.stdout};
const original=JSON.parse(run(['inspect','supabase_auth_fc-beta-final1']))[0];
const env=original.Config.Env.filter(s=>!s.startsWith('GOTRUE_DISABLE_SIGNUP=')).concat('GOTRUE_DISABLE_SIGNUP=true');
assert(env.some(s=>s==='GOTRUE_SMTP_HOST=supabase_inbucket_fc-beta-final1'));
const file='output/growth-local/private/update-auth.env',name='fc-update-auth-'+tag;
writeFileSync(file,env.join('\n'));const network=Object.keys(original.NetworkSettings.Networks)[0];
let started=false;
try{
 run(['run','-d','--name',name,'--network',network,'-p','127.0.0.1:60499:9999','--env-file',file,original.Config.Image]);started=true;unlinkSync(file);
 const base='http://127.0.0.1:60499';
 for(let i=0;i<30;i++){try{if((await fetch(base+'/health')).ok)break}catch{}await new Promise(r=>setTimeout(r,300))}
 const owner=client(),reviewer=client();for(const [c,n] of [[owner,'owner'],[reviewer,'reviewer']])assert.ifError((await c.auth.signInWithPassword({email:fixture.accounts[n].email,password:fixture.password})).error);
 const signup=await fetch(base+'/signup',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:`blocked-${tag}@example.test`,password})});assert.equal(signup.status,422);checked('Public signup disabled in local Auth rehearsal');
 for(const kind of ['individual','group']){
  const email=`update-${kind}-${tag}@example.test`;const made=await admin.auth.admin.createUser({email,password,email_confirm:false});assert.ifError(made.error);const uid=made.data.user.id,c=client();
  assert((await c.auth.signInWithPassword({email,password})).error);assert.equal(sql(`select familyconnect.beta_active('${uid}')`),'f');
  const sent=await fetch(base+'/resend',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,type:'signup'})});assert.equal(sent.status,200,await sent.text());
  const mailURL=cfg.INBUCKET_URL;assert(new URL(mailURL).hostname==='127.0.0.1');
  let messages;for(let i=0;i<20;i++){messages=await (await fetch(mailURL+'/api/v1/search?query='+encodeURIComponent('to:'+email))).json();if(messages.messages?.length)break;await new Promise(r=>setTimeout(r,200))}
  assert.equal(messages.messages.length,1);const message=await (await fetch(mailURL+'/api/v1/message/'+messages.messages[0].ID)).json();
  const text=message.Text||message.HTML;const match=text.match(/https?:\/\/[^\s<>"']+\/auth\/v1\/verify\?[^\s<>"']+/);assert(match,'Local confirmation URL missing');
  const url=new URL(match[0].replaceAll('&amp;','&'));assert.equal(url.origin,cfg.API_URL);
  const verified=await fetch(url,{redirect:'manual'});assert.equal(verified.status,303);assert.ifError((await c.auth.signInWithPassword({email,password})).error);checked(kind+': one local confirmation email verifies identity before sign-in');
  if(kind==='individual'){
   const person=await rpc(owner,'fc_action',{action:'add_relative',payload:{subject_id:fixture.person,relation:'other',kind:'unknown',category:'Cousin',first:'Email',last:kind+tag,age_class:'adult',request_id:randomUUID()}});
   const invite=await rpc(owner,'fc_action',{action:'create_invitation',payload:{target_id:person.person_id,inviter_id:fixture.person,email}});
   assert((await owner.rpc('fc_action',{action:'approve_invitation',payload:{id:invite.id}})).error);
   await rpc(reviewer,'fc_action',{action:'approve_invitation',payload:{id:invite.id}});
   assert((await c.rpc('fc_action',{action:'accept_invitation',payload:{token:invite.token}})).error);
   await rpc(admin,'fc_beta_authorize',{target:uid,approved:true,allow_found:false,reason:'Local email journey rehearsal'});
   await rpc(c,'fc_action',{action:'accept_invitation',payload:{token:invite.token}});
   assert((await c.rpc('fc_action',{action:'accept_invitation',payload:{token:invite.token}})).error);
  }else{
   const req=await rpc(c,'fc_growth',{action:'request_join',payload:{token:fixture.groupToken,first:'Email',last:kind+tag,known:'Alex',relationship:'Unknown',adult:true}});
   assert((await owner.rpc('fc_growth',{action:'review_join',payload:{network:fixture.network,id:req.id,decision:'approve',identity_checked:true,checked_duplicates:true}})).error);
   await rpc(reviewer,'fc_growth',{action:'review_join',payload:{network:fixture.network,id:req.id,decision:'approve',identity_checked:true,checked_duplicates:true}});
   assert((await c.rpc('fc_growth',{action:'complete_join',payload:{id:req.id,confirm_self:true}})).error);
   await rpc(admin,'fc_beta_authorize',{target:uid,approved:true,allow_found:false,reason:'Local email journey rehearsal'});
   await rpc(c,'fc_growth',{action:'complete_join',payload:{id:req.id,confirm_self:true}});
  }
  assert.equal(sql(`select count(*) from familyconnect.memberships where user_id='${uid}' and network_id='${fixture.network}'`),'1');checked(kind+': independent review, separate platform admission and explicit profile acceptance required');
 }
 writeFileSync('output/hosted-update/invitation-tests.json',JSON.stringify({checks,localMailpitOnly:true,realEmailsSent:0,hostedWrites:false},null,2));
}finally{if(started)run(['rm','-f',name]);try{unlinkSync(file)}catch{}}
