import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {performance} from 'node:perf_hooks';
import {createServer} from 'vite';
import react from '@vitejs/plugin-react';
import {chromium} from '@playwright/test';
import {admin,cfg,rpc} from './beta-final-local.mjs';
const fixture=JSON.parse(readFileSync('output/growth-local/private/browser-fixture.json')),checks=[],timings=[];
const server=await createServer({configFile:false,plugins:[react()],define:{__FAMILYCONNECT_DEMO__:'false',__FAMILYCONNECT_ENV__:JSON.stringify('local-growth-test'),__FAMILYCONNECT_CONFIG__:JSON.stringify({url:cfg.API_URL,key:cfg.ANON_KEY,media:'',allowSignup:false})},worker:{format:'es'},server:{host:'127.0.0.1',port:5297,strictPort:true}});
await server.listen();const browser=await chromium.launch({channel:'chrome',headless:true});
const login=async(page,name)=>{await page.evaluate(async({email,password})=>{const {db}=await import('/src/phase6/client.js');const r=await db.auth.signInWithPassword({email,password});if(r.error)throw Error(r.error.message)},{email:fixture.accounts[name].email,password:fixture.password})};
try{for(const width of [1280,390]){
 const context=await browser.newContext({viewport:{width,height:900}}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:5297/phase6.html');await login(page,'owner');await page.getByRole('heading',{name:'What’s new in your family'}).waitFor();
 await page.screenshot({path:`output/growth-local/home-${width}.png`,fullPage:true});
 await page.getByRole('button',{name:'Connect your family',exact:true}).click();await page.getByRole('button',{name:/Share with your family group/}).click();
 await page.getByRole('heading',{name:'Share with your family group',exact:true}).waitFor();assert.equal(await page.getByLabel('Link expires after').locator('option').count(),2);
 await page.locator('.growth-panel').screenshot({path:`output/growth-local/sharing-${width}.png`});await page.getByRole('button',{name:'Close family growth panel'}).click();
 await page.getByRole('button',{name:'Grow my family',exact:true}).click();for(let back=0;back<6&&!(await page.getByRole('button',{name:/Extended family or another relative/}).count());back++){await page.getByRole('button',{name:'Back',exact:true}).click();}await page.getByRole('button',{name:/Extended family or another relative/}).click();await page.getByRole('button',{name:'Cousin',exact:true}).click();await page.getByLabel('First name',{exact:true}).fill('Unknown-path cousin');await page.getByRole('button',{name:'Continue',exact:true}).click();await page.getByRole('button',{name:/figure it out later/}).waitFor();await page.screenshot({path:`output/growth-local/extended-${width}.png`,fullPage:true});
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);checks.push({width,homeAndSharing:true,sharingEntryClicks:2,extendedGuidance:true,pageErrors:errors});await context.close();
 const ctx=await browser.newContext({viewport:{width,height:900}}),join=await ctx.newPage();const who='browser'+width, last='Browser'+width+'-'+Date.now(), email='growth-'+last.toLowerCase()+'@example.test';const created=await admin.auth.admin.createUser({email,password:fixture.password,email_confirm:true});assert.ifError(created.error);fixture.accounts[who]={email,id:created.data.user.id};
 await join.goto('http://127.0.0.1:5297/phase6.html#family='+fixture.groupToken);await login(join,who);await join.getByLabel('Your first name').waitFor();
 const started=performance.now();let clicks=0;
 await join.getByLabel('Your first name').fill('Relative');await join.getByLabel('Last name (optional)').fill(last);await join.getByRole('button',{name:'Continue',exact:true}).click();clicks++;
 await join.getByLabel('Who do you know? (optional)').fill('Alex');await join.getByLabel('How are you related? (optional)').selectOption('Cousin');await join.getByRole('button',{name:/figure it out later/}).click();clicks++;
 await join.getByRole('checkbox').check();clicks++;await join.getByRole('button',{name:'Request to join',exact:true}).click();clicks++;await join.getByRole('heading',{name:'Your request is saved'}).waitFor();
 const requestSeconds=(performance.now()-started)/1000;await join.screenshot({path:`output/growth-local/join-${width}.png`,fullPage:true});
 // Independent reviewer and platform operator act outside applicant active time.
 const reviewer=(await import('./beta-final-local.mjs')).client();assert.ifError((await reviewer.auth.signInWithPassword({email:fixture.accounts.reviewer.email,password:fixture.password})).error);
 const managed=await rpc(reviewer,'fc_growth',{action:'manage',payload:{network:fixture.network}});const req=managed.requests.find(r=>r.first==='Relative'&&r.last===last);
 await rpc(reviewer,'fc_growth',{action:'review_join',payload:{network:fixture.network,id:req.id,decision:'approve',identity_checked:true,checked_duplicates:true}});await rpc(admin,'fc_beta_authorize',{target:fixture.accounts[who].id,approved:true,allow_found:false,reason:'Local browser completion scenario'});
 const resumed=performance.now();await join.getByRole('button',{name:'Check request status'}).click();clicks++;await join.getByRole('button',{name:'Confirm this is me and discover my family'}).click();clicks++;await join.getByRole('heading',{name:'What’s new in your family'}).waitFor();
 timings.push({width,requestSeconds:Number(requestSeconds.toFixed(2)),completionSeconds:Number(((performance.now()-resumed)/1000).toFixed(2)),clicks,method:'Automated browser interaction time; excludes login/email and reviewer/operator work; not a human usability measurement'});
 await join.screenshot({path:`output/growth-local/completed-${width}.png`,fullPage:true});await ctx.close();
}
writeFileSync('output/growth-local/browser-tests.json',JSON.stringify({checks,timings},null,2));console.log(JSON.stringify({checks,timings},null,2));
}finally{await browser.close();await server.close()}
