// Exact owner-approved four-migration transaction. No deployment, email or account creation.
import {readFileSync,writeFileSync,mkdirSync,copyFileSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const {vault,connection:c,password,stage}=JSON.parse(Buffer.from(readFileSync(0,'utf8'),'base64').toString());
const ref='jmsntxwkaneluqgnzzim',approved='e40bd45c81395e283a3dfa8aacdce835c7a112ae37a5b6aea3394fb06da1f47c';
assert.equal(resolve(vault),resolve(process.env.LOCALAPPDATA,'FamilyConnect/Recovery',ref));
assert.equal(c.project,ref);assert.equal(c.host,'aws-1-us-east-1.pooler.supabase.com');assert.equal(c.port,5432);assert.equal(c.database,'postgres');assert.equal(c.user,'postgres.'+ref);assert(['preflight','apply','post'].includes(stage));
const out='output/hosted-update',hash=x=>createHash('sha256').update(x).digest('hex');
const manifest=JSON.parse(readFileSync(out+'/release-manifest.json'));assert.equal(manifest.migrationTransactionSha256,approved);assert.equal(manifest.migrations.length,4);
const transaction=readFileSync(out+'/migration-candidate.sql');assert.equal(hash(transaction),approved);
for(const m of manifest.migrations)assert.equal(hash(readFileSync('local/phase6/supabase/migrations/'+m.file)),m.sha256);
const {runDir:capture}=JSON.parse(readFileSync(join(vault,'growth-update-latest.json')));assert(resolve(capture).startsWith(resolve(vault)+'\\'));
const backup=JSON.parse(readFileSync(join(capture,'manifest.json')));for(const f of backup.files)assert.equal(hash(readFileSync(join(capture,f.file))),f.sha256);
assert(Date.now()-Date.parse(backup.at)<30*60e3,'Execution snapshot is stale');
const pointer=join(vault,'growth-execution-latest.json');
const runDir=stage==='preflight'?join(vault,'growth-execution-'+new Date().toISOString().replaceAll(/[:.]/g,'-')):JSON.parse(readFileSync(pointer)).runDir;
assert(resolve(runDir).startsWith(resolve(vault)+'\\growth-execution-'));
if(stage==='preflight'){mkdirSync(runDir);writeFileSync(pointer,JSON.stringify({runDir,capture}));copyFileSync(out+'/migration-candidate.sql',join(runDir,'approved.sql'));}
assert.equal(hash(readFileSync(join(runDir,'approved.sql'))),approved);
function db(input,label,apply=false){
 if(!apply)writeFileSync(join(runDir,label+'.sql'),input);
 const command='set -euo pipefail\nIFS= read -r encoded\nexport PGPASSWORD="$(printf %s "$encoded" | base64 -d)"\nunset encoded\npsql --no-password -X -qAt -v ON_ERROR_STOP=1 -f /work/'+(apply?'approved':label)+'.sql';
 const args=['run','--rm','-i','--entrypoint','bash','--mount',`type=bind,source=${runDir},target=/work`,'--mount',`type=bind,source=${capture},target=/backup,readonly`,'-e',`PGHOST=${c.host}`,'-e',`PGUSER=${c.user}`,'-e','PGPORT=5432','-e','PGDATABASE=postgres','-e','PGSSLMODE=verify-full','-e','PGSSLROOTCERT=/backup/supabase-ca.crt','-e','PGCONNECT_TIMEOUT=20','-e',`PGOPTIONS=-c default_transaction_read_only=${apply?'off':'on'} -c statement_timeout=180000 -c application_name=familyconnect_approved_growth_update`,'public.ecr.aws/supabase/postgres:17.6.1.075','-c',command];
 const r=spawnSync('docker',args,{input:Buffer.from(password).toString('base64')+'\n',encoding:'utf8',maxBuffer:40e6,timeout:210000});writeFileSync(join(runDir,label+'.stderr'),r.stderr||'');writeFileSync(join(runDir,label+'.stdout'),r.stdout||'');if(r.status!==0)throw Error(apply?'Apply transport failed; inspect ledger read-only before any retry':'Read-only check failed; private diagnostic retained');return r.stdout;
}
const fingerprint=readFileSync(join(capture,'source-fingerprints.sql'),'utf8');
const parse=s=>s.trim().split(/\r?\n/).filter(Boolean).map(JSON.parse).sort((a,b)=>(a.schema+'.'+a.table).localeCompare(b.schema+'.'+b.table));
const expected=parse(readFileSync(join(capture,'source-fingerprints.jsonl'),'utf8'));
const probe="begin read only;select json_build_object('role',current_user,'accounts',(select count(*) from auth.users),'ledger',(select count(*) from familyconnect_migrations.ledger),'rls',(select count(*) from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='familyconnect' and c.relkind='r' and c.relrowsecurity));commit;";
function post(){const p=JSON.parse(db(probe,'post-probe'));assert.equal(p.role,'postgres');assert.equal(p.accounts,3);assert.equal(p.ledger,24);assert.equal(p.rls,45);const q=fingerprint.replaceAll('to_jsonb(r)::text',"(to_jsonb(r)-'guidance_note')::text").replace('from "familyconnect_migrations"."ledger" r;',"from \"familyconnect_migrations\".\"ledger\" r where version not like '20261127%';");const rows=parse(db(q,'post-rows'));const relevant=xs=>xs.filter(t=>['familyconnect','familyconnect_migrations','public','storage'].includes(t.schema)||t.schema==='auth'&&['users','identities'].includes(t.table));assert.deepEqual(relevant(rows),relevant(expected),'Existing application/Auth records changed');return {...p,originalDataPreserved:true};}
try{
 let result;
 if(stage==='preflight'){
  const p=JSON.parse(db(probe,'pre-probe'));assert.equal(p.role,'postgres');assert.equal(p.accounts,3);assert.equal(p.ledger,20);assert.equal(p.rls,38);assert.deepEqual(parse(db(fingerprint,'pre-rows')),expected,'Snapshot drift; stop before write');result={...p,backupVerified:true,approvedHash:approved};
 }else if(stage==='apply'){
  const pre=JSON.parse(readFileSync(join(runDir,'preflight.json')));assert(pre.passed&&Date.now()-Date.parse(pre.at)<10*60e3);assert(!existsSync(join(runDir,'apply-attempt.json')),'Never automatically repeat an apply attempt');
  assert.deepEqual(parse(db(fingerprint,'immediate-pre-rows')),expected,'Snapshot drift; stop before write');
  writeFileSync(join(runDir,'apply-attempt.json'),JSON.stringify({at:new Date().toISOString(),approved}));db(null,'apply',true);result=post();
 }else result=post();
 const report={stage,at:new Date().toISOString(),passed:true,...result};writeFileSync(join(runDir,stage+'.json'),JSON.stringify(report,null,2));writeFileSync(out+'/execution-'+stage+'.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}catch(e){writeFileSync(out+'/execution-'+stage+'.json',JSON.stringify({stage,passed:false,error:e.message}));console.error(e.message);process.exitCode=1;}
