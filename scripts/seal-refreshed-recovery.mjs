// Finalize protected backup artifacts. No hosted connection or deployment.
import {readFileSync,writeFileSync,copyFileSync,mkdirSync,readdirSync,existsSync} from 'node:fs';
import {join,relative,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const hash=x=>createHash('sha256').update(x).digest('hex');
const vault=join(process.env.LOCALAPPDATA,'FamilyConnect','Recovery','jmsntxwkaneluqgnzzim');
const {runDir}=JSON.parse(readFileSync(join(vault,'latest-capture.json')));
assert(resolve(runDir).startsWith(resolve(vault)+'\\'));
assert(!existsSync(join(runDir,'recovery-package-sha256.json')),'Do not silently reseal an existing capture');
const verification=JSON.parse(readFileSync(join(runDir,'recovery-verification.json')));
assert(verification.passed&&verification.checks.every(c=>c.passed));
const tests=JSON.parse(readFileSync('output/hosted-beta/20261127/cutover-tests.json'));
assert(tests.passed&&tests.checks.every(c=>c.passed));
const manifest=JSON.parse(readFileSync(join(runDir,'manifest.json')));
for(const f of manifest.files)assert.equal(hash(readFileSync(join(runDir,f.file))),f.sha256);
const settings=JSON.parse(readFileSync(join(runDir,'settings-manifest.json')));
assert(Object.values(settings.results).every(x=>x.status===200&&x.captured));
const readiness=JSON.parse(readFileSync('output/hosted-beta/20261127/cutover-readiness.json')).database.result[0].readiness;
writeFileSync(join(runDir,'settings-runtime-permissions.json'),JSON.stringify(readiness.runtime_permissions,null,2)+'\n');
const files=['scripts/restore-hosted-offline.mjs','scripts/verify-hosted-recovery.mjs','scripts/hosted-recovery-inventory.sql','scripts/hosted-recovery-runner.mjs','scripts/Invoke-FamilyConnectHostedRecovery.ps1','scripts/Set-FamilyConnectRecoveryCredential.ps1','scripts/Verify-FamilyConnectRecoveryCopy.ps1','scripts/New-FamilyConnectEncryptedBackup.ps1','scripts/Test-FamilyConnectEncryptedCopy.ps1','scripts/prepare-hosted-cutover.mjs','scripts/test-hosted-cutover-offline.mjs','scripts/hosted-migration-sql.mjs','scripts/verify-hosted-approval-package.mjs','HOSTED-MANUAL-BACKUP-STATUS.md','HOSTED-MIGRATION-EXECUTION-REQUEST.md','HOSTED-ENCRYPTED-COPY-INSTRUCTIONS.md','output/hosted-beta/20261127/cutover-package.json','output/hosted-beta/20261127/cutover-tests.json','output/hosted-beta/20261127/cutover-readiness.json','output/hosted-beta/20261127/approval-integrity.json','output/hosted-beta/final/reviewed-transaction.sql','output/hosted-beta/final/post-migration-readonly.sql','output/hosted-beta/final/review-manifest.json','output/hosted-beta/final/rehearsal-results.json'];
for(const c of JSON.parse(readFileSync('output/hosted-beta/final/rehearsal-results.json')).candidates)files.push(c.file);
for(const file of files){const target=join(runDir,'companion',file);mkdirSync(join(target,'..'),{recursive:true});copyFileSync(file,target);}
function walk(dir){return readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(join(dir,e.name)):[join(dir,e.name)]);}
const sealed=Object.fromEntries(walk(runDir).sort().map(f=>[relative(runDir,f).replaceAll('\\','/'),hash(readFileSync(f))]));
writeFileSync(join(runDir,'recovery-package-sha256.json'),JSON.stringify(sealed,null,2)+'\n');
for(const [file,digest] of Object.entries(sealed))assert.equal(hash(readFileSync(join(runDir,file))),digest);
const inv=JSON.parse(readFileSync(join(runDir,'inventory-after.json')));
const old=JSON.parse(readFileSync(join(vault,'capture-2026-11-17T02-10-14-640Z','inventory-after.json')));
assert.equal(inv.auth_fingerprint,old.auth_fingerprint,'Original account rows changed');
const report={at:new Date().toISOString(),capture:runDir,passed:true,restoreChecks:verification.checks.length,tables:verification.tables,authUsers:verification.authUsers,authIdentities:verification.authIdentities,originalAuthRowsMatchNovember17:true,storageObjects:inv.storage_object_count,addedStorageIndexIncluded:inv.indexes.some(x=>x.indexname==='idx_multipart_uploads_parts_upload_part'),settingsExports:Object.keys(settings.results).length,sealedFiles:Object.keys(sealed).length,allSealedHashesMatch:true,databaseSha256:hash(readFileSync(join(runDir,'database.dump'))),sealSha256:hash(readFileSync(join(runDir,'recovery-package-sha256.json'))),offMachineCopyVerified:false,cutoverTests:tests.checks.length,hostedWrites:false};
writeFileSync('output/hosted-beta/20261127/refreshed-backup.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
