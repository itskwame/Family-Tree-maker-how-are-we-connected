import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {resolve,extname} from 'node:path';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright';
const root=resolve('dist-hosted-update'),out='output/hosted-update',files=[];
function walk(dir){for(const d of readdirSync(dir,{withFileTypes:true})){const p=dir+'/'+d.name;d.isDirectory()?walk(p):files.push(p)}}walk(root);
const manifest=JSON.parse(readFileSync(root+'/release-manifest.json'));
assert.equal(manifest.signupAllowed,false);assert.equal(manifest.mediaEnabled,true);assert.equal(manifest.demonstrations,false);
const text=files.map(p=>readFileSync(p,'utf8')).join('\n');
for(const word of ['Fictional-Phase6-Only!42','emma@example.test','Emma Bennett','familyconnect-phase6-local','sb_secret_'])assert(!text.includes(word),word);
assert(text.includes('https://jmsntxwkaneluqgnzzim.supabase.co'));
assert(!files.some(p=>/\.map$|fixture|portrait|\.env|\/scripts\/|\/output\//.test(p)));
const server=createServer((req,res)=>{const path=resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!path.startsWith(root+'/')&&!path.startsWith(root+'\\')){res.writeHead(404).end();return}try{res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json'})[extname(path)]||'text/plain');res.end(readFileSync(path))}catch{res.writeHead(404).end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url=`http://127.0.0.1:${server.address().port}/phase6.html`,checks=[];
const browser=await chromium.launch({headless:true,channel:'chrome'});
try{for(const width of [1280,390]){
 const page=await browser.newPage({viewport:{width,height:900}}),calls=[],errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('https://jmsntxwkaneluqgnzzim.supabase.co/**',async route=>{const req=route.request();calls.push({url:req.url(),method:req.method(),body:req.postDataJSON()});await route.fulfill({status:200,contentType:'application/json',body:'{}'})});
 await page.goto(url);await page.getByRole('button',{name:'Explore My Family Connection'}).click();
 await page.getByRole('heading',{name:'Continue without a password'}).waitFor();
 assert.equal(await page.getByRole('button',{name:/Create account/}).count(),0);
 assert.equal(await page.locator('input[type=file]:not(:disabled)').count(),0);
 await page.getByLabel('Email address').fill('release-check@example.test');
 await page.getByRole('button',{name:'Email me a sign-in link'}).click();
 await page.getByRole('status').waitFor();
 const otp=calls.find(c=>c.url.includes('/auth/v1/otp'));assert(otp);assert.equal(otp.body.create_user,false);assert.equal(new URL(otp.url).searchParams.get('redirect_to'),url);
 assert(!calls.some(c=>c.url.includes('/rpc/')));assert.equal(errors.length,0);
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await page.screenshot({path:`${out}/personal-release-${width}.png`,fullPage:true});
 checks.push({width,existingAccountOnly:true,noPrivateDataRequests:true,noHorizontalOverflow:true,emailRequestIntercepted:true,pageErrors:errors});await page.close();
}
 const page=await browser.newPage(),calls=[];
 await page.addInitScript(()=>localStorage.setItem('familyconnect-private-beta-jmsntxwkaneluqgnzzim.supabase.co',JSON.stringify({access_token:'test-only-not-a-real-token',refresh_token:'test-only',expires_at:Math.floor(Date.now()/1000)+3600,expires_in:3600,token_type:'bearer',user:{id:'00000000-0000-4000-8000-000000000001',email:'unapproved@example.test',aud:'authenticated'}})));
 await page.route('https://jmsntxwkaneluqgnzzim.supabase.co/**',async route=>{calls.push(route.request().url());await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({approved:false,can_found:false})})});
 await page.goto(url);await page.getByRole('heading',{name:'Private beta approval required'}).waitFor();
 assert(calls.some(u=>u.includes('fc_beta_status')));assert(!calls.some(u=>u.includes('fc_snapshot')||u.includes('fc_action')||u.includes('fc_beta_start_network')));
 assert.equal(await page.getByRole('button',{name:'Create my network and become administrator'}).count(),0);
 checks.push({unapprovedSessionBlocked:true,noPrivateSnapshotRequested:true,networkCreationUnavailable:true,scope:'mocked session; no hosted account mutated'});
 await page.close();
}finally{await browser.close();await new Promise(r=>server.close(r))}
const hashes=Object.fromEntries(files.map(p=>[p.slice(root.length+1).replaceAll('\\','/'),createHash('sha256').update(readFileSync(p)).digest('hex')]));
writeFileSync(out+'/personal-release-validation.json',JSON.stringify({checkedAt:new Date().toISOString(),manifest,checks,files:hashes,liveEmailSent:false,liveSignInTested:false},null,2));
console.log(JSON.stringify({manifest,checks,fileCount:files.length},null,2));

