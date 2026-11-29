// Verify a single local Auth email preserves the original family invitation fragment.
import assert from 'node:assert/strict';import {randomUUID} from 'node:crypto';import {spawnSync} from 'node:child_process';import {readFileSync,writeFileSync,unlinkSync,mkdirSync} from 'node:fs';import {cfg,admin,sql,client,rpc} from './beta-final-local.mjs';import {createServer} from 'vite';import react from '@vitejs/plugin-react';import {chromium} from '@playwright/test';
const run=args=>{const r=spawnSync('docker',args,{encoding:'utf8'});assert.equal(r.status,0,'Local container command failed');return r.stdout};
const original=JSON.parse(run(['inspect','supabase_auth_fc-beta-final1']))[0],name='fc-invite-continuation-'+Date.now(),file='output/growth-local/private/continuation.env',origin='http://127.0.0.1:5299';
assert.equal(new URL(cfg.INBUCKET_URL).hostname,'127.0.0.1');
const env=original.Config.Env.filter(s=>!['GOTRUE_DISABLE_SIGNUP=','GOTRUE_SITE_URL=','GOTRUE_URI_ALLOW_LIST='].some(k=>s.startsWith(k))).concat('GOTRUE_DISABLE_SIGNUP=true','GOTRUE_SITE_URL='+origin,'GOTRUE_URI_ALLOW_LIST='+origin+'/phase6.html');assert(env.includes('GOTRUE_SMTP_HOST=supabase_inbucket_fc-beta-final1'));writeFileSync(file,env.join('\n'));let started=false,server,browser;
try{run(['run','-d','--name',name,'--network',Object.keys(original.NetworkSettings.Networks)[0],'-p','127.0.0.1:60499:9999','--env-file',file,original.Config.Image]);started=true;unlinkSync(file);const base='http://127.0.0.1:60499';for(let n=0;n<30;n++){try{if((await fetch(base+'/health')).ok)break}catch{}await new Promise(r=>setTimeout(r,300))}
const email=`continuation-${Date.now()}@example.test`;
const fixture=JSON.parse(readFileSync('output/growth-local/private/browser-fixture.json')),owner=client(),reviewer=client();
for(const [c,role] of [[owner,'owner'],[reviewer,'reviewer']])assert.ifError((await c.auth.signInWithPassword({email:fixture.accounts[role].email,password:fixture.password})).error);
const person=await rpc(owner,'fc_action',{action:'add_relative',payload:{subject_id:fixture.person,relation:'other',kind:'unknown',category:'Relative',first:'Continuation',last:String(Date.now()),age_class:'adult',request_id:randomUUID()}});
const invite=await rpc(owner,'fc_action',{action:'create_invitation',payload:{target_id:person.person_id,inviter_id:fixture.person,email}});
const marker=invite.token,peopleBefore=sql('select count(*) from familyconnect.people'),redirect=origin+'/phase6.html#invite='+marker;
const sent=await fetch(base+'/invite?redirect_to='+encodeURIComponent(redirect),{method:'POST',headers:{Authorization:'Bearer '+cfg.SERVICE_ROLE_KEY,'Content-Type':'application/json'},body:JSON.stringify({email})});assert.equal(sent.status,200);const user=await sent.json();
let mail;for(let n=0;n<25;n++){mail=await (await fetch(cfg.INBUCKET_URL+'/api/v1/search?query='+encodeURIComponent('to:'+email))).json();if(mail.messages?.length)break;await new Promise(r=>setTimeout(r,200))}assert.equal(mail.messages.length,1);
const content=await (await fetch(cfg.INBUCKET_URL+'/api/v1/message/'+mail.messages[0].ID)).json(),url=new URL((content.Text||content.HTML).match(/https?:\/\/[^\s<>"']+\/auth\/v1\/verify\?[^\s<>"']+/)[0].replaceAll('&amp;','&'));assert.equal(url.origin,cfg.API_URL);assert.equal(url.searchParams.get('redirect_to'),redirect);
const verified=await fetch(url,{redirect:'manual'});assert.equal(verified.status,303);const target=new URL(verified.headers.get('location')),fragment=new URLSearchParams(target.hash.slice(1));assert.equal(target.origin,origin);assert(target.hash.startsWith('#invite='+marker+'#access_token='),'Expected Auth appended-fragment callback');
server=await createServer({configFile:false,plugins:[react()],define:{__FAMILYCONNECT_DEMO__:'false',__FAMILYCONNECT_ENV__:JSON.stringify('private-beta'),__FAMILYCONNECT_CONFIG__:JSON.stringify({url:cfg.API_URL,key:cfg.ANON_KEY,media:'',allowSignup:false})},worker:{format:'es'},server:{host:'127.0.0.1',port:5299,strictPort:true}});await server.listen();browser=await chromium.launch({channel:'chrome',headless:true});const page=await browser.newPage();await page.goto(target.href,{waitUntil:'domcontentloaded',timeout:120000});await page.getByRole('heading',{name:'Private beta approval required'}).waitFor({timeout:120000});assert.equal(await page.evaluate(()=>sessionStorage.getItem('phase6-invitation')),marker);assert((await admin.auth.admin.getUserById(user.id)).data.user.email_confirmed_at);assert.equal(sql(`select familyconnect.beta_active('${user.id}')`),'f');assert.equal(sql(`select count(*) from familyconnect.person_accounts where user_id='${user.id}'`),'0');
// Satisfy today's gates only for the synthetic local account, then accept in-browser.
await page.reload();await page.getByRole('heading',{name:'Private beta approval required'}).waitFor();
assert.equal(await page.evaluate(()=>sessionStorage.getItem('phase6-invitation')),marker);
await rpc(admin,'fc_beta_authorize',{target:user.id,approved:true,allow_found:false,reason:'Local callback continuation regression'});
await page.getByRole('button',{name:'Check approval again'}).click();
const accept=page.getByRole('button',{name:'Confirm identity & reveal my connection'});await accept.waitFor();assert(await accept.isDisabled());
assert((await owner.rpc('fc_action',{action:'approve_invitation',payload:{id:invite.id}})).error);
await rpc(reviewer,'fc_action',{action:'approve_invitation',payload:{id:invite.id}});
await page.reload();await accept.waitFor();await accept.click();
await page.waitForFunction(()=>sessionStorage.getItem('phase6-invitation')===null);
assert.equal(sql(`select person_id from familyconnect.person_accounts where user_id='${user.id}'`),person.person_id);
assert.equal(sql(`select role from familyconnect.memberships where user_id='${user.id}' and network_id='${fixture.network}'`),'contributor');
assert.equal(sql('select count(*) from familyconnect.people'),peopleBefore);
assert.equal(sql(`select consumed_by from familyconnect.invitations where id='${invite.id}'`),user.id);
const authFragment=new URLSearchParams(target.hash.split('#')[2]),recipient=client();
assert.ifError((await recipient.auth.setSession({access_token:authFragment.get('access_token'),refresh_token:authFragment.get('refresh_token')})).error);
assert((await recipient.rpc('fc_action',{action:'accept_invitation',payload:{token:marker}})).error);
const finalMail=await (await fetch(cfg.INBUCKET_URL+'/api/v1/search?query='+encodeURIComponent('to:'+email))).json();assert.equal(finalMail.messages.length,1);
mkdirSync('output/invitation-policy',{recursive:true});writeFileSync('output/invitation-policy/single-email-continuation-test.json',JSON.stringify({localOnly:true,oneEmail:true,signupDisabled:true,exactCallbackAllowlist:true,originalInvitationFragmentPreserved:true,browserSavesContext:true,pendingReloadPreservesContext:true,emailVerified:true,automaticAdmission:false,automaticClaim:false,currentPolicyGatesEnforced:true,explicitAcceptanceClaimsExistingPerson:true,noDuplicatePerson:true,contributorOnly:true,replayDenied:true,hostedChanges:false},null,2));console.log('PASS local callback, pending reload, policy gates, existing-person browser acceptance, no duplicate, replay denied');
}catch(error){throw new Error('Local continuation test failed: '+String(error.message).split('\n')[0].replace(/https?:\/\/\S+/g,'[local URL omitted]'),{cause:undefined})}finally{if(browser)await browser.close();if(server)await server.close();if(started)run(['rm','-f',name]);try{unlinkSync(file)}catch{}}
