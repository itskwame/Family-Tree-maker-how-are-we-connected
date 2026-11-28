// Owner-authorized live validation. No signup, email sends, reviewer grants or invitations.
import {readFileSync,writeFileSync} from 'node:fs';import assert from 'node:assert/strict';import {createClient} from '@supabase/supabase-js';import sharp from 'sharp';import {chromium} from '@playwright/test';import {join} from 'node:path';
const cfg=JSON.parse(readFileSync(0,'utf8'));assert.equal(cfg.url,'https://jmsntxwkaneluqgnzzim.supabase.co');assert.equal(cfg.email,'kwameowhite@gmail.com');
const origin='https://familyconnect-test--howareweconnected.netlify.app',opts={auth:{persistSession:false,autoRefreshToken:false}};
const admin=createClient(cfg.url,cfg.service,opts),owner=createClient(cfg.url,cfg.anon,opts),anon=createClient(cfg.url,cfg.anon,opts),checks=[];
const check=(name)=>{checks.push({name,passed:true});console.log('PASS',name)};const rpc=async(c,name,args)=>{const r=await c.rpc(name,args);assert.ifError(r.error);return r.data};
let post,asset,session,browser,uploaded;
try{
 const known=await admin.auth.admin.getUserById(cfg.user);assert.ifError(known.error);assert.equal(known.data.user.email,cfg.email);assert(known.data.user.email_confirmed_at);
 // generateLink generates credentials but does not send email; this existing confirmed account is checked first.
 const link=await admin.auth.admin.generateLink({type:'magiclink',email:cfg.email,options:{redirectTo:origin+'/phase6.html'}});assert.ifError(link.error);assert.equal(link.data.user.id,cfg.user);
 const signed=await owner.auth.verifyOtp({token_hash:link.data.properties.hashed_token,type:'magiclink'});assert.ifError(signed.error);session=signed.data.session;assert.equal(session.user.id,cfg.user);check('Existing verified founder session established without email or new account');
 const denied=await anon.rpc('fc_snapshot');assert(denied.error);assert.deepEqual(await rpc(anon,'fc_group_preview',{token:'invalid-hosted-security-probe'}),{});check('Anonymous family snapshot denied and invalid group link reveals nothing');
 const family=await rpc(owner,'fc_snapshot',{});assert.equal(family.people.filter(p=>p.id===cfg.eric).length,1);check('Existing founder and Eric records remain visible without duplication');
 if(!cfg.browserOnly){
 const before=await fetch(origin+'/upload',{method:'POST',headers:{Origin:origin,'Content-Type':'image/jpeg'},body:new Uint8Array([0])});assert.equal(before.status,401);
 const cross=await fetch(origin+'/upload',{method:'POST',headers:{Origin:'https://unauthorized.example','Content-Type':'image/jpeg'},body:new Uint8Array([0])});assert.equal(cross.status,403);check('Deployed upload handler rejects unauthenticated and wrong-origin requests');
 const source=await sharp({create:{width:2400,height:1800,channels:3,background:'#426d61'}}).jpeg({quality:95}).withMetadata().toBuffer();
 post=(await rpc(owner,'fc_social',{action:'create_post',payload:{network:cfg.network,person:cfg.person,body:'Temporary owner-authorized photo validation; remove after test'}})).id;
 const response=await fetch(origin+'/upload?post='+post,{method:'POST',headers:{Origin:origin,Authorization:'Bearer '+session.access_token,'Content-Type':'image/jpeg'},body:source});assert.equal(response.status,200,'Hosted photo handler failed');uploaded=await response.json();asset=uploaded.id;assert(uploaded.bytes<=500000);assert(uploaded.width<=1600&&uploaded.height<=1600);
 const downloaded=await owner.storage.from('family-private').download(asset+'/image.webp');assert.ifError(downloaded.error);const metadata=await sharp(Buffer.from(await downloaded.data.arrayBuffer())).metadata();assert.equal(metadata.format,'webp');assert(!metadata.exif);check('Live Linux handler compresses, strips EXIF, privately stores and authorizes founder download');
 assert((await anon.storage.from('family-private').download(asset+'/image.webp')).error);assert((await owner.storage.from('family-private').upload('unauthorized-direct-'+asset+'.webp',source)).error);check('Anonymous private-photo read and direct client storage upload denied');
 }
 browser=await chromium.launch({channel:'chrome',headless:true});const browserChecks=[];
 for(const width of [1280,390]){
  const context=await browser.newContext({viewport:{width,height:900}});await context.addInitScript(s=>localStorage.setItem('familyconnect-private-beta-jmsntxwkaneluqgnzzim.supabase.co',JSON.stringify(s)),session);const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin+'/phase6.html');await page.getByRole('heading',{name:'What’s new in your family'}).waitFor({timeout:30000});await page.screenshot({path:join(cfg.privateDir,`hosted-home-${width}.png`),fullPage:true});await page.getByRole('button',{name:'Connect your family',exact:true}).click();await page.getByRole('button',{name:/Share with your family group/}).click();await page.getByRole('heading',{name:'Share with your family group',exact:true}).waitFor();assert.equal(await page.getByLabel('Link expires after').locator('option').count(),2);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.screenshot({path:join(cfg.privateDir,`hosted-sharing-${width}.png`),fullPage:true});assert.deepEqual(errors,[]);browserChecks.push({width,home:true,sharing:true,pageErrors:errors,overflow:false});await context.close();
 }
 check('Live signed-in desktop and mobile Home/sharing verified without generating invitations');
 writeFileSync('output/hosted-update/hosted-validation.json',JSON.stringify({at:new Date().toISOString(),checks,browserChecks,photo:uploaded?{bytes:uploaded.bytes,width:uploaded.width,height:uploaded.height,exifRemoved:true}:{evidence:'hosted-photo-validation.json'},newAccounts:0,emailsSent:0,invitationsSent:0},null,2));
}finally{
 if(browser)await browser.close();
 if(asset){const cleaned=await admin.storage.from('family-private').remove([asset+'/image.webp',asset+'/thumbnail.webp']);assert.ifError(cleaned.error);await rpc(owner,'fc_social',{action:'delete_media',payload:{id:asset}})}
 if(post)await rpc(owner,'fc_social',{action:'delete_post',payload:{id:post}});
 if(session)assert.ifError((await owner.auth.signOut({scope:'local'})).error);
 writeFileSync('output/hosted-update/'+(cfg.browserOnly?'hosted-browser-cleanup.json':'hosted-test-cleanup.json'),JSON.stringify({at:new Date().toISOString(),temporaryPhotoRemoved:!!asset,temporaryPostRemoved:!!post,onlyTestSessionSignedOut:!!session},null,2));
}
