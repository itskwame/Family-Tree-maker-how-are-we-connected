import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs';
import {resolve,join,dirname} from 'node:path';
import {spawnSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const out=resolve('output/invitation-release'),cached=join(process.env.LOCALAPPDATA,'npm-cache/_npx/da5c1b6ea715e8b4/node_modules');
if(process.argv.includes('--inspect')){const r=spawnSync('docker',['ps','--filter','ancestor=node:22-bookworm-slim','--format','{{.ID}} {{.Names}} {{.Status}}'],{encoding:'utf8'});console.log(r.stdout||r.stderr);process.exit(r.status||0)}
mkdirSync(join(out,'functions'),{recursive:true});
const stage=join(out,'linux-package');mkdirSync(stage,{recursive:true});
for(const file of ['deployment/netlify/functions/invitations.mjs','server/invitation-handler.mjs']){mkdirSync(dirname(join(stage,file)),{recursive:true});copyFileSync(file,join(stage,file))}
writeFileSync(join(stage,'package.json'),JSON.stringify({type:'module'}));
writeFileSync(join(stage,'package.mjs'),`import {zipFunctions} from '@netlify/zip-it-and-ship-it';
import {writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
assert.equal(process.platform,'linux');
const result=await zipFunctions('deployment/netlify/functions','functions-dist',{basePath:process.cwd(),manifest:'functions-dist/manifest.json',config:{'*':{nodeBundler:'esbuild',nodeVersion:'22.x'}}});
const {createInvitationHandler}=await import('./server/invitation-handler.mjs');
const h=createInvitationHandler({url:'https://example.invalid',key:'local-public',secret:'local-secret',origin:'https://example.invalid'});
assert.equal((await h(new Request('https://example.invalid'))).status,403);
assert.equal((await h(new Request('https://example.invalid',{headers:{Origin:'https://example.invalid'}}))).status,405);
writeFileSync('validation.json',JSON.stringify({platform:process.platform,node:process.version,realRequests:0,originDenied:true,methodDenied:true}));`);
if(!process.argv.includes('--collect')){
 const r=spawnSync('docker',['run','--rm','--network','none','--mount',`type=bind,source=${stage},target=/work`,'--mount',`type=bind,source=${resolve('output/hosted-update/linux-package/node_modules')},target=/work/node_modules,readonly`,'-w','/work','node:22-bookworm-slim','node','package.mjs'],{encoding:'utf8',timeout:600000,maxBuffer:2e6});
 assert.equal(r.status,0,r.stderr||r.error?.message);
}
assert.equal(JSON.parse(readFileSync(join(stage,'validation.json'))).platform,'linux');
const manifest=JSON.parse(readFileSync(join(stage,'functions-dist/manifest.json')));
copyFileSync(join(stage,'functions-dist/invitations.zip'),join(out,'functions/invitations.zip'));
manifest.functions=manifest.functions.map(f=>({...f,path:join(out,'functions',f.name+'.zip')}));
copyFileSync(join(stage,'validation.json'),join(out,'linux-function-validation.json'));
assert.deepEqual(manifest.functions.map(f=>f.name),['invitations']);
assert(!manifest.functions[0].schedule);
const original=JSON.parse(readFileSync('output/hosted-update/linux-package/functions-dist/manifest.json'));
copyFileSync('output/hosted-update/functions/upload.zip',join(out,'functions/upload.zip'));
manifest.functions.push({...original.functions.find(f=>f.name==='upload'),path:join(out,'functions/upload.zip')});
// The new function bundles only JavaScript; the existing upload package remains Linux-built.
manifest.system={arch:'x64',platform:'linux'};
writeFileSync(join(out,'functions/manifest.json'),JSON.stringify(manifest,null,2));
const sha=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const uploadHash=JSON.parse(readFileSync('output/hosted-update/release-manifest.json')).uploadFunctionSha256;
assert.equal(sha(join(out,'functions/upload.zip')),uploadHash);
writeFileSync(join(out,'function-package.json'),JSON.stringify({functions:manifest.functions.map(f=>({name:f.name,sha256:sha(f.path),runtime:f.runtimeVersion,bundler:f.bundler,scheduled:false})),uploadUnchanged:true},null,2));
console.log('Packaged invitation broker and unchanged upload function; no scheduled functions.');
