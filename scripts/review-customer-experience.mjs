// Local-only UX review. Synthetic fixtures; all non-local requests blocked or mocked.
import {createServer} from 'vite';
import react from '@vitejs/plugin-react';
import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
const out='output/customer-experience';mkdirSync(out+'/screenshots',{recursive:true});
const server=await createServer({configFile:false,envFile:false,optimizeDeps:{entries:['phase6.html']},plugins:[react()],define:{__FAMILYCONNECT_DEMO__:'false',__FAMILYCONNECT_ENV__:JSON.stringify('private-beta'),__FAMILYCONNECT_CONFIG__:JSON.stringify({url:'https://example.invalid',key:'local-public',media:'',allowSignup:false})},worker:{format:'es'},server:{host:'127.0.0.1',port:5297,strictPort:true}});
const person={id:'synthetic-person',network_id:'synthetic-family',first_name:'Alex',last_name:'Example',age_class:'adult',gender:'unknown'};
const snapshot={networks:[{id:'synthetic-family',name:'Example family'}],people:[person],my_people:[person.id],parentages:[],partnerships:[],guardian_requests:[],progress:null,connections:[]};
const directory=[{id:person.id,name:'Alex Example',mine:true}];
const checks=[];const external=[];
await server.listen();const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 for(const width of [1440,1280,390,320])for(const kind of ['landing','family-empty','family-active']){
  const context=await browser.newContext({viewport:{width,height:900},deviceScaleFactor:1,isMobile:width<500,hasTouch:width<500,serviceWorkers:'block'});
  await context.routeWebSocket(/.*/,ws=>ws.close());
  const page=await context.newPage();page.setDefaultTimeout(15000);const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.log('PAGE ERROR',e.message)});console.log('Review',kind,width);
  await page.route('**/*',async route=>{
   const url=new URL(route.request().url());if(url.hostname==='127.0.0.1')return route.continue();
   if(url.hostname!=='example.invalid'){external.push(url.origin);return route.abort();}
   const name=url.pathname.split('/').at(-1);let data={};
   if(name==='fc_beta_status')data={approved:true};
   else if(name==='fc_snapshot')data={...snapshot,guardian_requests:kind==='family-active'?[{id:'synthetic-self-review',status:'pending',requester:'synthetic-user',person_id:'protected-synthetic'}]:[]};
   else if(name==='fc_my_reveals')data=[];
   else if(name==='fc_review_queue')data=kind==='family-active'?[{id:'synthetic-review',target_id:person.id}]:[];
   else if(name==='fc_engagement')data={preferences:{prompts:true},new_posts:0,events:[],birthdays:[],interactions:{comments:0,reactions:0},join_requests:0};
   else if(name==='fc_growth')data={admin:false,links:[],individual:[],requests:[]};
   else if(name==='fc_social_view')data={directory,chats:[],posts:kind==='family-active'?[{id:'synthetic-post',author:'Alex Example',author_id:person.id,mine:true,created_at:'2026-11-30T12:00:00Z',body:'What is a family tradition you would love to pass on? I would love to hear your stories.',media:[],liked:false,likes:0,comments:[]}]:[]};
   await route.fulfill({contentType:'application/json',body:JSON.stringify(data)});
  });
  await page.addInitScript(({signedIn})=>{
   Object.defineProperty(navigator,'share',{value:undefined});Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.reviewCopied=text}}});
   if(signedIn)localStorage.setItem('familyconnect-private-beta-example.invalid',JSON.stringify({access_token:'synthetic-review-access',refresh_token:'synthetic-review-refresh',expires_at:Math.floor(Date.now()/1000)+3600,token_type:'bearer',user:{id:'synthetic-user',email:'synthetic@example.test',aud:'authenticated',role:'authenticated'}}));
  },{signedIn:kind!=='landing'});
  await page.goto('http://127.0.0.1:5297/phase6.html',{waitUntil:'networkidle',timeout:90000});
  await page.getByRole('heading',{name:kind==='landing'?/Discover your family/:/Welcome home, Alex/}).waitFor();
  if(kind!=='landing')await page.getByRole('button',{name:/Explore your family/}).waitFor();
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'No page overflow');
  assert.equal(await page.evaluate(()=>visualViewport.scale),1,'100% browser viewport scale');
  assert.equal(errors.length,0,errors.join('\n'));
  await page.screenshot({path:`${out}/screenshots/${kind}-${width}.png`,fullPage:true});
  if(kind==='landing'){
   await page.getByRole('button',{name:'Sign in to your family',exact:true}).click();await page.getByLabel('Email address',{exact:true}).waitFor();
   assert.equal(await page.getByRole('button',{name:'Create account',exact:true}).count(),0);
  }else{
   assert.equal(await page.locator('details.engagement').getAttribute('open'),null);
   if(kind==='family-active'){
    const admin=page.locator('details').filter({has:page.locator('summary', {hasText:'Administrator identity reviews'})});
    assert.equal(await admin.getAttribute('open'),null);
    assert((await admin.boundingBox()).y>(await page.locator('.social-title').boundingBox()).y);
    await page.getByText('Guardian authorization requests',{exact:true}).click();
    assert.equal(await page.getByRole('button',{name:/I verified guardianship/}).count(),0,'Self review remains unavailable');
   }
   await page.getByRole('button',{name:/How are we related/}).click();await page.getByLabel('Discover a connection with').waitFor();
   await page.getByRole('button',{name:'Family Home',exact:true}).click();
   await page.getByRole('button',{name:/Explore your family/}).click();await page.getByRole('region',{name:'Your family tree'}).waitFor();
   await page.getByRole('button',{name:'Family Home',exact:true}).click();
   await page.getByRole('button',{name:/Invite family & share/}).click();
   await page.getByRole('button',{name:/Recommend to a friend/}).click();
   assert.equal(await page.evaluate(()=>window.reviewCopied),'http://127.0.0.1:5297/phase6.html');
   await page.getByRole('button',{name:'Close family growth panel'}).click();
   await page.locator('details.engagement>summary').click();await page.getByRole('heading',{name:'A family question for this week'}).waitFor();
  }
  assert.equal(errors.length,0,errors.join('\n'));checks.push({kind,width,scale:1,noOverflow:true,runtimeErrors:0});await context.close();
 }
 assert.equal(external.length,0,'No unexpected external requests');
 writeFileSync(out+'/validation.json',JSON.stringify({passed:true,checks,backend:'intercepted synthetic fixtures',hostedRequests:0,humanUsabilityEvidence:false},null,2));
 console.log('PASS local desktop/mobile presentation and existing navigation; no hosted access.');
}finally{await browser.close();await server.close()}

