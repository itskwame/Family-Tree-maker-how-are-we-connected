// New cutover-envelope tests only, using clones of the verified offline restore.
// No network interfaces, hosted targets, Auth services, email or development DBs.
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {spawn,spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
const vault=join(process.env.LOCALAPPDATA,'FamilyConnect','Recovery','jmsntxwkaneluqgnzzim');
const {runDir}=JSON.parse(readFileSync(join(vault,'latest-capture.json')));
const {name}=JSON.parse(readFileSync(join(runDir,'local-destination.json')));
assert(/^fc-hosted-recovery-\d+$/.test(name));
function docker(args,ok=true){const r=spawnSync('docker',args,{encoding:'utf8',maxBuffer:20e6});if(ok)assert.equal(r.status,0,'Offline Docker operation failed');return r;}
const container=JSON.parse(docker(['inspect',name]).stdout)[0];
assert.equal(container.HostConfig.NetworkMode,'none');assert.equal(Object.keys(container.HostConfig.PortBindings||{}).length,0);
const prefix='cutover_'+Date.now();
const databases={success:prefix+'_success',failure:prefix+'_failure',freeze:prefix+'_freeze'};
const runtime=JSON.parse(readFileSync('output/hosted-beta/20261127/cutover-readiness.json')).database.result[0].readiness.runtime_permissions;
assert.equal(runtime.session_preload_libraries,'supautils');
assert(JSON.parse(runtime['supautils.policy_grants']).postgres.includes('storage.objects'));
for(const setting of ['supautils.superuser','supautils.privileged_role','supautils.policy_grants','supautils.drop_trigger_grants']){
 const statement=`alter system set "${setting}" = '${runtime[setting].replaceAll("'","''")}';`;
 const configured=spawnSync('docker',['exec','-i',name,'psql','-X','-qAt','-h','/tmp','-U','supabase_admin','-d','postgres','-v','ON_ERROR_STOP=1'],{input:statement,encoding:'utf8'});
 assert.equal(configured.status,0,'Offline runtime config failed');
}
docker(['exec',name,'psql','-X','-qAt','-h','/tmp','-U','supabase_admin','-d','postgres','-c','select pg_reload_conf();']);
for(const db of Object.values(databases)){
 docker(['exec',name,'createdb','-h','/tmp','-U','supabase_admin','-O','postgres','-T','hosted_recovery',db]);
 // Reproduce observed platform permission hooks only in these isolated test DBs.
 // Ordinary pg_dump does not capture these server-level settings.
 for(const setting of ['session_preload_libraries']){
  assert(typeof runtime[setting]==='string');
  const statement=`alter database "${db}" set "${setting}" = '${runtime[setting].replaceAll("'","''")}';`;
  const configured=spawnSync('docker',['exec','-i',name,'psql','-X','-qAt','-h','/tmp','-U','supabase_admin','-d','postgres','-v','ON_ERROR_STOP=1'],{input:statement,encoding:'utf8'});
  assert.equal(configured.status,0,'Offline runtime setting failed');
 }
}
function args(db){return ['exec','-i',name,'psql','-X','-qAt','-h','/tmp','-U','postgres','-d',db,'-v','ON_ERROR_STOP=1'];}
function query(db,sql,ok=true){const r=spawnSync('docker',args(db),{input:sql,encoding:'utf8',maxBuffer:20e6,timeout:150000});if(ok&&r.status!==0){writeFileSync(join(runDir,'cutover','test-error.log'),r.stderr||'');throw Error('Offline SQL test failed; private diagnostic retained');}return r;}
const sql=readFileSync(join(runDir,'cutover','guarded-transaction.sql'),'utf8');
const guard=readFileSync(join(runDir,'cutover','freeze-guard.sql'),'utf8');
const checks=[];
const mark=name=>{checks.push({name,passed:true});console.log('PASS '+name);};
query(databases.success,sql);mark('Guarded 20-migration transaction succeeds as original postgres role');
assert.equal(query(databases.success,'select count(*) from familyconnect_migrations.ledger').stdout.trim(),'20');
mark('All 20 ledger entries committed after preservation/security checks');
const failureSql=sql.replace('-- PRE-COMMIT SAFETY:',"update fc_cutover_expected set digest='forced-mismatch' where schema_name='auth' and table_name='users';\n-- PRE-COMMIT SAFETY:");
const failed=query(databases.failure,failureSql,false);
assert.notEqual(failed.status,0);assert(failed.stderr.includes('Preservation failed'));
assert.equal(query(databases.failure,"select count(*) from pg_namespace where nspname in ('familyconnect','familyconnect_migrations')").stdout.trim(),'0');
mark('Forced preservation mismatch rolls back all migrations and ledger');
query(databases.failure,guard+'rollback;');mark('Rollback retains original 51-table data fingerprints');
const freeze=spawn('docker',args(databases.freeze),{stdio:['pipe','pipe','pipe']});
let output='',error='';freeze.stdout.on('data',x=>output+=x);freeze.stderr.on('data',x=>error+=x);
const finished=new Promise(resolve=>freeze.on('close',resolve));
freeze.stdin.end(guard+"select 'FC_FROZEN';select pg_sleep(10);rollback;");
for(let i=0;i<200&&!output.includes('FC_FROZEN');i++){await new Promise(r=>setTimeout(r,50));if(freeze.exitCode!==null)break;}
assert(output.includes('FC_FROZEN'),'Offline freeze did not acquire all locks');
for(const table of ['auth.users','auth.identities','auth.refresh_tokens','public.families','storage.objects']){
 const r=query(databases.freeze,`begin;set local lock_timeout='500ms';update ${table} set ${table==='auth.refresh_tokens'?'token=token':'id=id'} where false;rollback;`,false);
 assert.notEqual(r.status,0);assert(r.stderr.includes('lock timeout'),table+' must block');
}
mark('Concurrent Auth, legacy and Storage writes blocked by server-side locks');
assert.equal(await finished,0);
query(databases.freeze,'begin;set local lock_timeout=\'500ms\';update auth.users set id=id where false;rollback;');
mark('Rollback releases freeze without persistent permission changes');
const reentry=query(databases.success,sql,false);assert.notEqual(reentry.status,0);assert(reentry.stderr.includes('Initial-install guard'));
mark('Reexecution refuses already-installed schema/ledger');
const report={at:new Date().toISOString(),passed:true,scope:'offline cutover-envelope tests only',network:'none',ports:0,checks,databases};
writeFileSync('output/hosted-beta/20261127/cutover-tests.json',JSON.stringify(report,null,2)+'\n');
writeFileSync(join(runDir,'cutover','test-results.json'),JSON.stringify(report,null,2)+'\n');
