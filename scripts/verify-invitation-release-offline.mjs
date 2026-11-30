import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
const vault=join(process.env.LOCALAPPDATA,'FamilyConnect/Recovery/jmsntxwkaneluqgnzzim');
const {runDir}=JSON.parse(readFileSync(join(vault,'invitation-policy-latest.json')));
const {name}=JSON.parse(readFileSync(join(runDir,'local-destination.json')));
const info=JSON.parse(spawnSync('docker',['inspect',name],{encoding:'utf8'}).stdout)[0];
assert.equal(info.HostConfig.NetworkMode,'none');assert.equal(Object.keys(info.HostConfig.PortBindings||{}).length,0);
function sql(input){const r=spawnSync('docker',['exec','-i',name,'psql','-X','-qAt','-h','/tmp','-U','supabase_admin','-d','hosted_recovery','-v','ON_ERROR_STOP=1'],{input,encoding:'utf8',maxBuffer:40e6,timeout:180000});if(r.status!==0){writeFileSync(join(runDir,'release-rehearsal-error.log'),r.stderr||'');throw Error('Offline rehearsal failed; private diagnostics retained')}return r.stdout}
const fp=readFileSync(join(runDir,'source-fingerprints.sql'),'utf8'),before=readFileSync(join(runDir,'source-fingerprints.jsonl'),'utf8');
assert.equal(sql(fp),before);
sql(readFileSync('output/invitation-policy/local/reviewed-transaction.sql','utf8'));
assert.equal(sql('select count(*) from familyconnect_migrations.ledger').trim(),'26');
sql(readFileSync('output/invitation-policy/local/rollback-reviewed-transaction.sql','utf8'));
assert.equal(sql(fp),before);
sql(readFileSync('output/invitation-policy/local/reviewed-transaction.sql','utf8'));
const report={at:new Date().toISOString(),passed:true,sourceTables:96,exactCommittedApply:true,exactCommittedRollback:true,reapply:true,network:'none',ports:0};
writeFileSync('output/invitation-release/fresh-rehearsal.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
