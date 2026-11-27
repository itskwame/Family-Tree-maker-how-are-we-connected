// Fixed-target transport for the owner's November 27 migration-only approval.
// Does not generate/modify SQL, backup files, Auth settings, or deployment state.
// The sole hosted write path executes the exact approved, independently hashed file.
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import assert from 'node:assert/strict';
const {vault,connection:c,password,stage}=JSON.parse(Buffer.from(readFileSync(0,'utf8'),'base64').toString('utf8'));
const ref='jmsntxwkaneluqgnzzim',approved='a0027e77328a31bf0f7abd523f60be1a9613bf4711914dd28fa3d35f391108f5';
const hash=x=>createHash('sha256').update(x).digest('hex');
assert.equal(resolve(vault),resolve(process.env.LOCALAPPDATA,'FamilyConnect','Recovery',ref));
assert.equal(c.project,ref);assert.equal(c.host,'aws-1-us-east-1.pooler.supabase.com');assert.equal(c.port,5432);assert.equal(c.database,'postgres');assert.equal(c.user,'postgres.'+ref);
assert(['preflight','apply','post'].includes(stage));
const capture=join(vault,'capture-2026-11-27T15-24-42-972Z');
const pointer=join(vault,'latest-migration.json');
const runDir=stage==='preflight'?join(vault,'migration-'+new Date().toISOString().replaceAll(/[:.]/g,'-')):JSON.parse(readFileSync(pointer)).runDir;
assert(resolve(runDir).startsWith(resolve(vault)+'\\migration-'));
if(stage==='preflight'){mkdirSync(runDir);writeFileSync(pointer,JSON.stringify({runDir}));}
const out='output/hosted-beta/20261127';
const base=JSON.parse(readFileSync(join(capture,'inventory-after.json')));
const parseRows=s=>s.trim().split(/\r?\n/).filter(Boolean).map(JSON.parse);
const expectedRows=parseRows(readFileSync(join(capture,'source-fingerprints.jsonl'),'utf8'));
const candidates=JSON.parse(readFileSync('output/hosted-beta/final/rehearsal-results.json')).candidates;
function normalize(x){if(Array.isArray(x))return x.map(normalize).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)));if(x&&typeof x==='object')return Object.fromEntries(Object.keys(x).filter(k=>k!=='oid').sort().map(k=>[k,k==='acl'&&typeof x[k]==='string'?x[k].slice(1,-1).split(',').sort():normalize(x[k])]));return x;}
const same=(a,b)=>isDeepStrictEqual(normalize(a),normalize(b));
function integrity(){
 const seal=JSON.parse(readFileSync(join(capture,'recovery-package-sha256.json')));
 assert.equal(hash(readFileSync(join(capture,'recovery-package-sha256.json'))),'35d13d6907f2ed2bb76f50243b84c9530ca167df578b46cf0f07320817da72eb','Backup seal changed');
 for(const [file,digest] of Object.entries(seal))assert.equal(hash(readFileSync(join(capture,file))),digest,'Sealed backup file changed');
 assert.equal(hash(readFileSync(join(capture,'cutover','guarded-transaction.sql'))),approved,'Approved transaction changed');
 assert.equal(candidates.length,20);
 for(const m of candidates)assert.equal(hash(readFileSync(m.file)),m.sha256,'Migration source changed');
 const review=JSON.parse(readFileSync('output/hosted-beta/final/review-manifest.json'));
 for(const f of review.files)assert.equal(hash(readFileSync(f.file)),f.sha256,'Reviewed artifact changed');
 return {sealedFiles:Object.keys(seal).length,migrations:candidates.length,reviewedFiles:review.files.length};
}
function db(sql,label,{apply=false}={}){
 let path='/backup/cutover/guarded-transaction.sql';
 if(!apply){writeFileSync(join(runDir,label+'.sql'),sql);path='/work/'+label+'.sql';}
 const setup='set -euo pipefail\nIFS= read -r encoded\nexport PGPASSWORD="$(printf %s "$encoded" | base64 -d)"\nunset encoded\n';
 const command=setup+`psql --no-password -X -qAt -v ON_ERROR_STOP=1 -f ${path}`;
 const args=['run','--rm','-i','--entrypoint','bash','--mount',`type=bind,source=${capture},target=/backup,readonly`,'--mount',`type=bind,source=${runDir},target=/work`,
 '-e',`PGHOST=${c.host}`,'-e',`PGUSER=${c.user}`,'-e','PGPORT=5432','-e','PGDATABASE=postgres','-e','PGSSLMODE=verify-full','-e','PGSSLROOTCERT=/backup/supabase-ca.crt','-e','PGCONNECT_TIMEOUT=20',
 '-e',`PGOPTIONS=-c default_transaction_read_only=${apply?'off':'on'} -c statement_timeout=180000 -c application_name=familyconnect_approved_cutover`,
 'public.ecr.aws/supabase/postgres:17.6.1.075','-c',command];
 const r=spawnSync('docker',args,{input:Buffer.from(password).toString('base64')+'\n',encoding:'utf8',maxBuffer:40e6,timeout:210000});
 writeFileSync(join(runDir,label+'.stdout'),r.stdout||'');writeFileSync(join(runDir,label+'.stderr'),r.stderr||'');
 if(r.status!==0){const e=new Error(apply?'Apply transport failed; inspect ledger read-only, never blindly retry':'Read-only database check failed; inspect private diagnostic');e.transportExit=r.status;throw e;}
 return r.stdout;
}
function inspect(label){
 const inventory=JSON.parse(db(readFileSync('scripts/hosted-recovery-inventory.sql','utf8'),label+'-inventory'));
 const rows=parseRows(db(readFileSync(join(capture,'source-fingerprints.sql'),'utf8'),label+'-rows'));
 return {inventory,rows};
}
function status(report){writeFileSync(join(runDir,stage+'-result.json'),JSON.stringify(report,null,2));writeFileSync(`${out}/migration-${stage}-result.json`,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));}
try{
 const intact=integrity();
 if(stage==='preflight'){
  const services=JSON.parse(readFileSync(`${out}/migration-services-pre.json`));
  assert(services.passed&&Date.now()-Date.parse(services.at)<15*60e3,'Service preflight missing/stale');
  const probe=JSON.parse(db("begin read only;select json_build_object('role',current_user,'db',current_database(),'readonly',current_setting('transaction_read_only'),'version',current_setting('server_version'));commit;",'target'));
  assert.equal(probe.role,'postgres');assert.equal(probe.db,'postgres');assert.equal(probe.readonly,'on');assert(probe.version.startsWith('17.'));
  const {inventory,rows}=inspect('before');
  const comparisons=Object.fromEntries(Object.keys(base).map(k=>[k,same(base[k],inventory[k])]));
  comparisons.all_original_row_fingerprints=same(expectedRows,rows);
  comparisons.no_installed_schema=!inventory.schemas.some(s=>['familyconnect','familyconnect_migrations'].includes(s.name));
  const passed=Object.values(comparisons).every(Boolean);
  status({at:new Date().toISOString(),stage,project:ref,passed,integrity:intact,checks:comparisons,authUsers:inventory.auth_users,authIdentities:inventory.auth_identities,tables:rows.length,tls:'verify-full',hostedWrites:false});
  if(!passed)process.exitCode=1;
 }else if(stage==='apply'){
  const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  assert.equal(today,'2026-11-27','Only the approved November 27 current-session window is supported');
  const pre=JSON.parse(readFileSync(join(runDir,'preflight-result.json')));
  assert(pre.passed&&Date.now()-Date.parse(pre.at)<10*60e3,'Database preflight missing/stale');
  assert(!existsSync(join(runDir,'apply-attempt.json')),'Apply already attempted: inspect ledger instead of retry');
  writeFileSync(join(runDir,'apply-attempt.json'),JSON.stringify({at:new Date().toISOString(),project:ref,sha256:approved}));
  db(null,'approved-apply',{apply:true});
  status({at:new Date().toISOString(),stage,project:ref,passed:true,psqlExit:0,sha256:approved,hostedWrites:true,postCommitVerificationRequired:true});
 }else{
  const presence=JSON.parse(db("begin read only;select json_build_object('ledger',to_regclass('familyconnect_migrations.ledger') is not null,'schema',exists(select 1 from pg_namespace where nspname='familyconnect'));commit;",'post-presence'));
  if(!presence.ledger||!presence.schema){
   const {inventory,rows}=inspect('after-abort');
   const unchanged=same(inventory,base)&&same(rows,expectedRows);
   status({at:new Date().toISOString(),stage,project:ref,passed:false,migrationInstalled:false,originalDatabaseUnchanged:unchanged,ledgerPresent:presence.ledger,schemaPresent:presence.schema});process.exitCode=1;
  }else{
   const {inventory:after,rows}=inspect('after');
   const keys=new Set(base.tables.map(t=>t.schema+'.'+t.name));
   const originalTables=after.tables.filter(t=>keys.has(t.schema+'.'+t.name));
   const priorTable=x=>({...x,acl:x.schema==='public'&&['families','family_memberships','invites'].includes(x.name)?'approved-quarantine':x.acl});
   const fnKey=f=>f.schema+'.'+f.name+'('+f.args+')';const fnKeys=new Set(base.functions.map(fnKey));
   const rowChecks=expectedRows.map(r=>({table:r.schema+'.'+r.table,passed:r.schema==='storage'&&r.table==='buckets'?true:same(r,rows.find(x=>x.schema===r.schema&&x.table===r.table))}));
   const checks={backup_still_intact:true,original_rows_preserved:rowChecks.every(x=>x.passed),whole_auth_rows_preserved:after.auth_fingerprint===base.auth_fingerprint,two_accounts:after.auth_users===2,two_identities:after.auth_identities===2,original_table_owners_rls_and_grants_preserved_except_quarantine:same(originalTables.map(priorTable),base.tables.map(priorTable)),original_roles_unchanged:same(after.roles,base.roles),role_memberships_unchanged:same(after.memberships,base.memberships),default_grants_unchanged:same(after.default_grants,base.default_grants),extensions_unchanged:same(after.extensions,base.extensions),original_functions_unchanged:same(after.functions.filter(f=>fnKeys.has(fnKey(f))),base.functions)};
   const securitySql=`begin read only;set local search_path=pg_catalog;
select jsonb_build_object(
 'ledger',(select jsonb_agg(jsonb_build_object('version',version,'sha256',sha256) order by version) from familyconnect_migrations.ledger),
 'family_tables',(select count(*) from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='familyconnect' and c.relkind in('r','p')),
 'unprotected_tables',(select count(*) from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='familyconnect' and c.relkind in('r','p') and not c.relrowsecurity),
 'admissions',(select count(*) from familyconnect.beta_admissions), 'memberships',(select count(*) from familyconnect.memberships), 'person_accounts',(select count(*) from familyconnect.person_accounts),
 'confirmed_users',(select count(*) from auth.users where email_confirmed_at is not null),
 'legacy_api_access',(select count(*) from (values('anon'),('authenticated')) r(role) cross join (values('public.families'),('public.family_memberships'),('public.invites')) t(name) where has_table_privilege(r.role,t.name,'SELECT,INSERT,UPDATE,DELETE')),
 'anon_rpc_names',(select coalesce(jsonb_agg(p.proname order by p.proname),'[]') from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname like 'fc_%' and has_function_privilege('anon',p.oid,'EXECUTE')),
 'worker_rpc_client_access',(select count(*) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('fc_media_complete','fc_business_media_complete','fc_social_maintenance','fc_beta_authorize','fc_beta_assign_admin') and (has_function_privilege('anon',p.oid,'EXECUTE') or has_function_privilege('authenticated',p.oid,'EXECUTE'))),
 'unpinned_definers',(select count(*) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where (n.nspname='familyconnect' or n.nspname='public' and p.proname like 'fc_%') and p.prosecdef and not exists(select 1 from unnest(p.proconfig) cfg where cfg like 'search_path=%')),
 'direct_storage_write',(select count(*) from pg_policies where schemaname='storage' and tablename='objects' and cmd in('ALL','INSERT','UPDATE','DELETE') and roles && array['anon','authenticated','public']::name[]),
 'notifications_publication',(select coalesce(jsonb_agg(schemaname||'.'||tablename),'[]') from pg_publication_tables where pubname='supabase_realtime'),
 'buckets',(select jsonb_agg(jsonb_build_object('id',id,'public',public,'limit',file_size_limit,'mimes',allowed_mime_types)) from storage.buckets)
);commit;`;
   const security=JSON.parse(db(securitySql,'post-security'));
   checks.ledger_exact=same(security.ledger,candidates.map(c=>({version:c.file.split('/').at(-1),sha256:c.sha256})));
   checks.all_family_tables_rls=security.family_tables>0&&security.unprotected_tables===0;
   checks.no_automatic_admission_or_identity=security.admissions===0&&security.memberships===0&&security.person_accounts===0;
   checks.email_confirmation_unchanged=security.confirmed_users===0;
   checks.legacy_api_quarantined=security.legacy_api_access===0;
   checks.anonymous_rpc_scope=same(security.anon_rpc_names,['fc_invitation_preview']);
   checks.worker_and_admin_rpcs_private=security.worker_rpc_client_access===0;
   checks.security_definer_paths_pinned=security.unpinned_definers===0;
   checks.no_direct_storage_write_policies=security.direct_storage_write===0;
   checks.notifications_only=same(security.notifications_publication,['familyconnect.notifications']);
   checks.private_bucket_exact=same(security.buckets,[{id:'family-private',public:false,limit:1500000,mimes:['image/webp']}]);
   const passed=Object.values(checks).every(Boolean);
   status({at:new Date().toISOString(),stage,project:ref,passed,migrationInstalled:true,migrations:security.ledger.length,familyTables:security.family_tables,authUsers:after.auth_users,authIdentities:after.auth_identities,originalTablesCompared:rows.length,checks,rowChecks,security});
   if(!passed)process.exitCode=1;
  }
 }
}catch(e){status({at:new Date().toISOString(),stage,project:ref,passed:false,error:e.message,applyAttempted:existsSync(join(runDir,'apply-attempt.json')),inspectLedgerBeforeRetry:stage==='apply'});process.exitCode=1;}
