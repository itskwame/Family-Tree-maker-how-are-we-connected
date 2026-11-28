// Package already-tested local artifacts. Never calls a provider API.
import {readFileSync,writeFileSync,copyFileSync,mkdirSync,readdirSync,renameSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const out='output/hosted-update',hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
if(existsSync(out+'/approved-candidate.sql'))renameSync(out+'/approved-candidate.sql',out+'/migration-candidate.sql');
const rehearsal=JSON.parse(readFileSync(out+'/migration-rehearsal.json'));
assert.equal(hash(out+'/migration-candidate.sql'),rehearsal.transactionSha256);
const tested=JSON.parse(readFileSync(out+'/personal-release-validation.json'));
for(const [file,digest] of Object.entries(tested.files))assert.equal(hash('dist-hosted-update/'+file),digest,'Previously tested browser assets changed');
assert.equal(readFileSync('dist-hosted-update/_redirects','utf8').replaceAll('\r\n','\n'),'/upload /.netlify/functions/upload 200\n/* /index.html 200\n');
mkdirSync(out+'/functions',{recursive:true});copyFileSync(out+'/linux-package/functions-dist/upload.zip',out+'/functions/upload.zip');
copyFileSync(out+'/linux-package/validation.json',out+'/linux-photo-validation.json');
const files=JSON.parse(readFileSync(out+'/release-files.json')).files;
for(const f of files)assert.equal(hash('dist-hosted-update/'+f.file),f.sha256);
const report={preparedAt:new Date().toISOString(),siteId:'b5106d51-ab19-4dca-b090-dbc0c791ef29',alias:'familyconnect-test',url:'https://familyconnect-test--howareweconnected.netlify.app/phase6.html',project:'jmsntxwkaneluqgnzzim',migrationTransactionSha256:rehearsal.transactionSha256,migrations:rehearsal.migrations,websiteFiles:files,websiteManifestSha256:hash(out+'/release-files.json'),uploadFunctionSha256:hash(out+'/functions/upload.zip'),functionSourceFiles:['server/media-handler.mjs','scripts/image-policy.mjs','deployment/netlify/functions/upload.mjs'].map(file=>({file,sha256:hash(file)})),functionsIncluded:['upload'],maintenanceIncluded:false,digestIncluded:false,productionPublishingLocked:true,hostedChanges:false,emailsSent:0,proposedReviewer:'ewhite1335@gmail.com',pending:['Approval for guarded migration and draft-only deployment','Function-only server configuration and hosted photo smoke test','Reviewer account creation, one confirmation email, verification and explicit administrator appointment','Approved recipient list before sending any beta invitations','Additional local photo-browser transport test was declined; physical-device checks remain pending']};
writeFileSync(out+'/release-manifest.json',JSON.stringify(report,null,2));
console.log(JSON.stringify({migrationHash:report.migrationTransactionSha256,websiteManifestHash:report.websiteManifestSha256,uploadFunctionHash:report.uploadFunctionSha256,files:files.length,functions:report.functionsIncluded,hostedChanges:false},null,2));
