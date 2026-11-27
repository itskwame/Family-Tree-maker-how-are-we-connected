import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import react from '@vitejs/plugin-react';
import {chromium} from '@playwright/test';
import {cfg} from './beta-final-local.mjs';
const f=JSON.parse(readFileSync('output/growth-local/private/browser-fixture.json'));
const server=await createServer({configFile:false,plugins:[react()],define:{__FAMILYCONNECT_DEMO__:'false',__FAMILYCONNECT_ENV__:JSON.stringify('local-growth-test'),__FAMILYCONNECT_CONFIG__:JSON.stringify({url:cfg.API_URL,key:cfg.ANON_KEY,media:'',allowSignup:false})},worker:{format:'es'},server:{host:'127.0.0.1',port:5297,strictPort:true}});
await server.listen();const browser=await chromium.launch({headless:true,channel:'chrome'}),checks=[];
try{for(const width of [1280,390]){const page=await browser.newPage({viewport:{width,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:5297/phase6.html');await page.evaluate(async({email,password})=>{const {db}=await import('/src/phase6/client.js');const r=await db.auth.signInWithPassword({email,password});if(r.error)throw Error(r.error.message)},{email:f.accounts.owner.email,password:f.password});await page.getByRole('heading',{name:'What’s new in your family'}).waitFor();await page.screenshot({path:`output/growth-local/home-${width}.png`,fullPage:true});await page.getByRole('button',{name:'Connect your family',exact:true}).click();await page.getByRole('button',{name:/Share with your family group/}).click();await page.getByLabel('Link expires after').waitFor();await page.locator('.growth-panel').screenshot({path:`output/growth-local/sharing-${width}.png`});assert.deepEqual(errors,[]);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));checks.push({width,finalUi:true,noOverflow:true,pageErrors:errors});await page.close()}}
finally{await browser.close();await server.close()}
writeFileSync('output/growth-local/final-ui-checks.json',JSON.stringify(checks,null,2));console.log(JSON.stringify(checks));
