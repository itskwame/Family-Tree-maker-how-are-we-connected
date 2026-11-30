// Deploy-scoped function secrets arrive on stdin, never OS arguments or files.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';import {resolve,join} from 'node:path';import {pathToFileURL} from 'node:url';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
const input=JSON.parse(readFileSync(0,'utf8')),siteId='b5106d51-ab19-4dca-b090-dbc0c791ef29';
const root=resolve('.'),out=resolve('output/invitation-release'),vault=join(process.env.LOCALAPPDATA,'FamilyConnect/Recovery/jmsntxwkaneluqgnzzim/invitation-release');
const cached=join(process.env.LOCALAPPDATA,'npm-cache/_npx/da5c1b6ea715e8b4/node_modules');
const {NetlifyAPI}=await import(pathToFileURL(join(cached,'@netlify/api/lib/index.js')));
const {deploySite}=await import(pathToFileURL(join(cached,'netlify-cli/dist/utils/deploy/deploy-site.js')));
const api=new NetlifyAPI(input.netlifyToken);delete input.netlifyToken;
const manifest=JSON.parse(readFileSync(join(out,'release-manifest.json'))),sha=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
for(const f of manifest.websiteFiles)assert.equal(sha(join(root,'dist-invitation-release',f.file)),f.sha256);
assert.equal(sha(join(out,'functions/upload.zip')),manifest.uploadFunctionSha256);
const check=async()=>{const s=await api.getSite({siteId});assert.equal(s.published_deploy.id,'695bc980d7f29b00080a8b97');assert.equal(s.published_deploy.locked,true);assert.equal(s.premium,false)};await check();
assert.deepEqual(input.environment.map(e=>e.key).sort(),['FC_APP_ORIGIN','FC_INVITATIONS_ENABLED','FC_MEDIA_ENABLED','FC_SUPABASE_ANON_KEY','FC_SUPABASE_SERVICE_KEY','FC_SUPABASE_URL']);for(const e of input.environment)assert.deepEqual(e.scopes,['functions']);
const cachedManifest=JSON.parse(readFileSync(join(out,'functions/manifest.json')));assert.deepEqual(cachedManifest.functions.map(f=>f.name).sort(),['invitations','upload']);assert(cachedManifest.functions.every(f=>!f.schedule));
for(const f of manifest.functions)assert.equal(sha(join(out,'functions',f.name+'.zip')),f.sha256);
// CLI caches expire after two minutes. Refresh metadata after verifying frozen ZIPs;
// otherwise re-scanning ZIPs loses the required streaming invocation mode.
assert(cachedManifest.functions.every(f=>f.invocationMode==='stream'&&f.buildData.runtimeAPIVersion===2));
cachedManifest.timestamp=Date.now();
const manifestPath=join(vault,'function-cache.json');writeFileSync(manifestPath,JSON.stringify(cachedManifest));
const command={project:{frameworks:new Map()},workspacePackage:'',getPathInProject:name=>join(root,'.netlify',name)};
let deployId;
try{
 const created=await api.createSiteDeploy({siteId,body:{draft:true,branch:'familyconnect-test'},title:'Approved invitation-only onboarding; unchanged photo function'});deployId=created.id;writeFileSync(join(out,'deployment-attempt.json'),JSON.stringify({deployId,at:new Date().toISOString(),draft:true}));
 const result=await deploySite(command,api,siteId,resolve('dist-invitation-release'),{deployId,draft:true,branch:'familyconnect-test',config:{build:{publish:resolve('dist-invitation-release')},functions:{},redirects:[{from:'/upload',to:'/.netlify/functions/upload',status:200},{from:'/*',to:'/index.html',status:200}]},fnDir:[join(out,'functions')],functionsConfig:{},manifestPath,workingDir:root,siteRoot:root,environment:input.environment,tmpDir:join(out,'deployment-temp'),deployTimeout:180000,statusCb:s=>{if(s.phase==='stop')console.log(s.type)}});
 await check();const report={deploy_id:deployId,deploy_url:result.deploy.deploy_ssl_url,url:'https://familyconnect-test--howareweconnected.netlify.app',state:result.deploy.state,functionSecretsScope:'this deployment, functions only',productionLocked:true,emailsSent:0};writeFileSync(join(out,'deployment-result.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}catch(e){const message=e.json?.message||e.message||'Deployment failed';writeFileSync(join(out,'deployment-failure.json'),JSON.stringify({deployId,status:e.status,message}));console.error(JSON.stringify({deployId,status:e.status,message}));process.exitCode=1;}
