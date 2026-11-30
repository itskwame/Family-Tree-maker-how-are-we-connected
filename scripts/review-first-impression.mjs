// Local presentation checks. All backend traffic is intercepted; no real accounts or mail.
import {createServer} from 'vite';import react from '@vitejs/plugin-react';
import {chromium} from '@playwright/test';import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
const out='output/first-impression',checks=[];mkdirSync(out+'/screenshots',{recursive:true});
const reviewOnly={name:'local-review-only',configureServer(s){s.middlewares.use(async(req,res,next)=>{if(req.url==='/__observation'){res.setHeader('Content-Type','text/html');res.end(readFileSync(out+'/user-test.html'));return}if(req.url==='/__review-share'){res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/__review-share',`<html><head></head><body><div id="root"></div><script type="module">import React from '/node_modules/.vite/deps/react.js';import ReactDOM from '/node_modules/.vite/deps/react-dom_client.js';import {GrowthPanel} from '/src/phase6/Growth.jsx';import '/src/phase6/style.css';ReactDOM.createRoot(document.getElementById('root')).render(React.createElement(GrowthPanel,{network:'synthetic',networkName:'Example family',onClose(){},onAdd(){}}));</script></body></html>`));return}next()})}};
const server=await createServer({configFile:false,plugins:[react(),reviewOnly],define:{__FAMILYCONNECT_DEMO__:'false',__FAMILYCONNECT_ENV__:JSON.stringify('private-beta'),__FAMILYCONNECT_CONFIG__:JSON.stringify({url:'https://example.invalid',key:'local-public',media:'',allowSignup:false})},worker:{format:'es'},server:{host:'127.0.0.1',port:5296,strictPort:true}});
await server.listen();const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 for(const width of (process.argv.includes('--share-only')?[]:[1280,390,320]))for(const kind of ['home','personal','group']){
  const page=await browser.newPage({viewport:{width,height:900}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://example.invalid/**',async r=>{const url=r.request().url();let data={};if(url.includes('fc_invitation_preview'))data={valid:true,inviter:'Your relative',network:'Your family'};if(url.includes('fc_group_preview'))data={valid:true,family:'Your family',inviter:'Your relative'};await r.fulfill({contentType:'application/json',body:JSON.stringify(data)})});
  await page.goto('http://127.0.0.1:5296/phase6.html'+(kind==='home'?'':kind==='personal'?'#invite='+'a'.repeat(64):'#family='+'b'.repeat(64)),{waitUntil:'networkidle'});
  await page.getByRole('heading',{level:1}).waitFor();
  await page.getByText(kind==='home'?/FamilyConnect brings your family tree/:/private family tree/).first().waitFor();
  assert.equal(await page.getByLabel('Email address',{exact:true}).count(),0,'No unexplained authentication form');
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'No horizontal page overflow');
  assert.equal(errors.length,0,errors.join('\n'));
  await page.screenshot({path:`${out}/screenshots/${kind}-${width}.png`,fullPage:true});
  if(kind==='home'){
   await page.getByRole('button',{name:'Sign in to your family',exact:true}).click();
   assert(await page.locator('.welcome>section').isVisible(),'Mobile explanation survives opening sign-in');
   await page.getByLabel('Email address',{exact:true}).fill('synthetic@example.test');
   // Test the recovery copy without an actual email request.
   await page.route('https://example.invalid/auth/v1/otp**',r=>r.fulfill({status:422,contentType:'application/json',body:JSON.stringify({msg:'Test rejection',code:'otp_disabled'})}));
   await page.getByRole('button',{name:'Email me a sign-in link'}).click();await page.getByRole('alert').waitFor();
   await page.screenshot({path:`${out}/screenshots/signin-recovery-${width}.png`,fullPage:true});
  }
  checks.push({kind,width,noOverflow:true,contextVisible:true,runtimeErrors:0});await page.close();
 }
 const sharing=await browser.newPage();sharing.on('pageerror',e=>console.log('Review harness: '+e.message));sharing.on('console',m=>{if(m.type()==='error')console.log('Review console: '+m.text())});await sharing.addInitScript(()=>{Object.defineProperty(navigator,'share',{value:undefined});Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.copiedRecommendation=text}}})});
 await sharing.route('https://example.invalid/**',r=>r.fulfill({contentType:'application/json',body:JSON.stringify({admin:false,links:[],individual:[],requests:[]})}));
 await sharing.goto('http://127.0.0.1:5296/__review-share#family=private-token');await sharing.getByRole('button',{name:/Recommend to a friend/}).click();
 assert.equal(await sharing.evaluate(()=>window.copiedRecommendation),'http://127.0.0.1:5296/phase6.html');
 await sharing.screenshot({path:out+'/screenshots/general-sharing.png',fullPage:true});checks.push({generalRecommendation:'Copied in one click from sharing panel; two from app',privateTokenAbsent:true});await sharing.close();
 const sheet=await browser.newPage();await sheet.goto('http://127.0.0.1:5296/__observation');await sheet.getByRole('button',{name:'Start session'}).click();assert.match(await sheet.locator('#status').textContent(),/consent first/);await sheet.locator('#code').fill('AUTOMATED-CHECK');await sheet.locator('#consent').check();await sheet.getByRole('button',{name:'Start session'}).click();await sheet.getByRole('button',{name:'Understood the application',exact:true}).click();assert.equal(await sheet.locator('#rows tr').count(),1);await sheet.getByRole('button',{name:'Pause active time'}).click();assert(await sheet.getByRole('button',{name:'Resume active time'}).isVisible());await sheet.close();checks.push({worksheetConsentAndPause:true});
 writeFileSync(out+(process.argv.includes('--share-only')?'/sharing-worksheet-tests.json':'/presentation-tests.json'),JSON.stringify({passed:true,checks,hostedRequests:0,emailsSent:0,humanUsabilityEvidence:false},null,2));console.log('PASS requested local presentation, sharing and worksheet checks; backend requests mocked.');
}finally{await browser.close();await server.close()}
