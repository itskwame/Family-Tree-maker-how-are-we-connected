import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
const browser=await chromium.launch({headless:true,channel:'chrome'}),checks=[];
try{for(const width of [1280,390]){
 const page=await browser.newPage({viewport:{width,height:900}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('https://jmsntxwkaneluqgnzzim.supabase.co/**',route=>route.abort());
 await page.goto('https://familyconnect-test--howareweconnected.netlify.app/phase6.html');
 await page.getByRole('button',{name:'Explore My Family Connection'}).click();
 await page.getByRole('heading',{name:'Continue without a password'}).waitFor();
 assert.equal(await page.getByRole('button',{name:/Create account/}).count(),0);
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.equal(errors.length,0);
 await page.screenshot({path:`output/hosted-beta/20261127/hosted-personal-${width}.png`,fullPage:true});
 checks.push({width,passed:true,hostedPage:true,noAuthRequestSent:true});await page.close();
}}finally{await browser.close()}
writeFileSync('output/hosted-beta/20261127/hosted-browser-checks.json',JSON.stringify(checks,null,2));console.log(JSON.stringify(checks));
