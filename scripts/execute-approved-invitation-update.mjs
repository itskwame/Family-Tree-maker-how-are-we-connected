// Exact owner-approved two-migration transaction. No deployment, email or account creation.
import {readFileSync,writeFileSync,mkdirSync,copyFileSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const {vault,connection:c,password,stage}=JSON.parse(Buffer.from(readFileSync(0,'utf8'),'base64').toString());
const ref='jmsntxwkaneluqgnzzim',approved='a05ffb9ea6602d49db41c57a524418e10e33edd90b0b906b4cf83bae2ccdeef1';
assert.equal(resolve(vault),resolve(process.env.LOCALAPPDATA,'FamilyConnect/Recovery',ref));
assert.equal(c.project,ref);assert.equal(c.host,'aws-1-us-east-1.pooler.supabase.com');assert.equal(c.port,5432);assert.equal(c.database,'postgres');assert.equal(c.user,'postgres.'+ref);assert(['preflight','apply','post'].includes(stage));
const out='output/invitation-release',hash=x=>createHash('sha256').update(x).digest('hex');
mkdirSync(out,{recursive:true});
const manifest=JSON.parse(readFileSync('output/invitation-policy/local/approval-manifest.json'));assert.equal(manifest.transactionSha256,approved);assert.equal(manifest.migrations.length,2);
for(const f of manifest.files)assert.equal(hash(readFileSync(f.file)),f.sha256,'Approved file changed: '+f.file);
const transaction=readFileSync('output/invitation-policy/local/reviewed-transaction.sql');assert.equal(hash(transaction),approved);
for(const m of manifest.migrations)assert.equal(hash(readFileSync(m.file)),m.sha256);
const {runDir:capture}=JSON.parse(readFileSync(join(vault,'invitation-policy-latest.json')));assert(resolve(capture).startsWith(resolve(vault)+'\\'));
const backup=JSON.parse(readFileSync(join(capture,'manifest.json')));for(const f of backup.files)assert.equal(hash(readFileSync(join(capture,f.file))),f.sha256);
assert(Date.now()-Date.parse(backup.at)<30*60e3,'Execution snapshot is stale');
const pointer=join(vault,'invitation-execution-latest.json');
const runDir=stage==='preflight'?join(vault,'invitation-execution-'+new Date().toISOString().replaceAll(/[:.]/g,'-')):JSON.parse(readFileSync(pointer)).runDir;
assert(resolve(runDir).startsWith(resolve(vault)+'\\invitation-execution-'));
if(stage==='preflight'){mkdirSync(runDir);writeFileSync(pointer,JSON.stringify({runDir,capture}));copyFileSync('output/invitation-policy/local/reviewed-transaction.sql',join(runDir,'approved.sql'));}
assert.equal(hash(readFileSync(join(runDir,'approved.sql'))),approved);
function db(input,label,apply=false){
 if(!apply)writeFileSync(join(runDir,label+'.sql'),input);
 const command='set -euo pipefail\nIFS= read -r encoded\nexport PGPASSWORD="$(printf %s "$encoded" | base64 -d)"\nunset encoded\npsql --no-password -X -qAt -v ON_ERROR_STOP=1 -f /work/'+(apply?'approved':label)+'.sql';
 const args=['run','--rm','-i','--entrypoint','bash','--mount',`type=bind,source=${runDir},target=/work`,'--mount',`type=bind,source=${capture},target=/backup,readonly`,'-e',`PGHOST=${c.host}`,'-e',`PGUSER=${c.user}`,'-e','PGPORT=5432','-e','PGDATABASE=postgres','-e','PGSSLMODE=verify-full','-e','PGSSLROOTCERT=/backup/supabase-ca.crt','-e','PGCONNECT_TIMEOUT=20','-e',`PGOPTIONS=-c default_transaction_read_only=${apply?'off':'on'} -c statement_timeout=180000 -c application_name=familyconnect_approved_invitation_update`,'public.ecr.aws/supabase/postgres:17.6.1.075','-c',command];
 const r=spawnSync('docker',args,{input:Buffer.from(password).toString('base64')+'\n',encoding:'utf8',maxBuffer:40e6,timeout:210000});writeFileSync(join(runDir,label+'.stderr'),r.stderr||'');writeFileSync(join(runDir,label+'.stdout'),r.stdout||'');if(r.status!==0)throw Error(apply?'Apply transport failed; inspect ledger read-only before any retry':'Read-only check failed; private diagnostic retained');return r.stdout;
}
const fingerprint=readFileSync(join(capture,'source-fingerprints.sql'),'utf8');
const parse=s=>s.trim().split(/\r?\n/).filter(Boolean).map(JSON.parse).sort((a,b)=>(a.schema+'.'+a.table).localeCompare(b.schema+'.'+b.table));
const expected=parse(readFileSync(join(capture,'source-fingerprints.jsonl'),'utf8'));
const probe="begin read only;select json_build_object('role',current_user,'accounts',(select count(*) from auth.users),'ledger',(select count(*) from familyconnect_migrations.ledger),'rls',(select count(*) from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='familyconnect' and c.relkind='r' and not c.relrowsecurity));commit;";
function post(){const p=JSON.parse(db(probe,'post-probe'));assert.equal(p.role,'postgres');assert.equal(p.accounts,4);assert.equal(p.ledger,26);assert.equal(p.rls,0);const q=fingerprint.replace('from "familyconnect_migrations"."ledger" r;',"from \"familyconnect_migrations\".\"ledger\" r where version not in ('20261128000100_invitation_risk_policy.sql','20261128000200_invitation_delivery.sql');");const rows=parse(db(q,'post-rows'));const relevant=xs=>xs.filter(t=>['familyconnect','familyconnect_migrations','public','storage'].includes(t.schema)||t.schema==='auth'&&['users','identities'].includes(t.table));assert.deepEqual(relevant(rows),relevant(expected),'Existing application/Auth records changed');return {...p,originalDataPreserved:true};}
try{
 let result;
 if(stage==='preflight'){
  const p=JSON.parse(db(probe,'pre-probe'));assert.equal(p.role,'postgres');assert.equal(p.accounts,4);assert.equal(p.ledger,24);assert.equal(p.rls,0);assert.deepEqual(parse(db(fingerprint,'pre-rows')),expected,'Snapshot drift; stop before write');result={...p,backupVerified:true,approvedHash:approved};
 }else if(stage==='apply'){
  const pre=JSON.parse(readFileSync(join(runDir,'preflight.json')));assert(pre.passed&&Date.now()-Date.parse(pre.at)<10*60e3);assert(!existsSync(join(runDir,'apply-attempt.json')),'Never automatically repeat an apply attempt');
  assert.deepEqual(parse(db(fingerprint,'immediate-pre-rows')),expected,'Snapshot drift; stop before write');
  writeFileSync(join(runDir,'apply-attempt.json'),JSON.stringify({at:new Date().toISOString(),approved}));db(null,'apply',true);result=post();
 }else result=post();
 const report={stage,at:new Date().toISOString(),passed:true,...result};writeFileSync(join(runDir,stage+'.json'),JSON.stringify(report,null,2));writeFileSync(out+'/execution-'+stage+'.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}catch(e){writeFileSync(out+'/execution-'+stage+'.json',JSON.stringify({stage,passed:false,error:e.message}));console.error(e.message);process.exitCode=1;}
