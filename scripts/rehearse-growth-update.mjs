// Current hosted snapshot, offline destination only. Never connects to hosted services.
import {readFileSync,writeFileSync,mkdirSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const vault=join(process.env.LOCALAPPDATA,'FamilyConnect/Recovery/jmsntxwkaneluqgnzzim');
const {runDir}=JSON.parse(readFileSync(join(vault,'growth-update-latest.json')));
const {name}=JSON.parse(readFileSync(join(runDir,'local-destination.json')));
assert(name.startsWith('fc-hosted-recovery-'));
const inspect=JSON.parse(spawnSync('docker',['inspect',name],{encoding:'utf8'}).stdout)[0];
assert.equal(inspect.HostConfig.NetworkMode,'none');assert.equal(Object.keys(inspect.HostConfig.PortBindings||{}).length,0);
function sql(input,ok=true){const r=spawnSync('docker',['exec','-i',name,'psql','-h','/tmp','-U','supabase_admin','-d','hosted_recovery','-X','-qAt','-v','ON_ERROR_STOP=1'],{input,encoding:'utf8',maxBuffer:30e6});if(ok&&r.status!==0){writeFileSync(join(runDir,'growth-rehearsal-error.log'),r.stderr);throw Error('Offline rehearsal failed; private diagnostics retained');}return r;}
const fingerprint=readFileSync(join(runDir,'source-fingerprints.sql'),'utf8');
const lines=s=>s.trim().split(/\r?\n/).filter(Boolean).map(x=>JSON.parse(x)).sort((a,b)=>(a.schema+'.'+a.table).localeCompare(b.schema+'.'+b.table));
const before=lines(sql(fingerprint).stdout);assert.deepEqual(before,lines(readFileSync(join(runDir,'source-fingerprints.jsonl'),'utf8')),'Snapshot differs from current source capture');
const dir='local/phase6/supabase/migrations';
const files=readdirSync(dir).filter(f=>f.startsWith('20261127')).sort();assert.equal(files.length,4);
const migrations=files.map(file=>({file,sha256:createHash('sha256').update(readFileSync(join(dir,file))).digest('hex')}));
const quote=s=>"'"+s.replaceAll("'","''")+"'";
const migrationBody=files.map(f=>{const source=readFileSync(join(dir,f),'utf8');return source+'\ninsert into familyconnect_migrations.ledger(version,sha256) values('+quote(f)+','+quote(migrations.find(m=>m.file===f).sha256)+');';}).join('\n');
const qi=s=>'"'+s.replaceAll('"','""')+'"';
const capture=(table,after=false)=>before.map(t=>`insert into ${table} select jsonb_build_object('schema',${quote(t.schema)},'table',${quote(t.table)},'rows',count(*),'digest',md5(coalesce(string_agg((to_jsonb(r)-'guidance_note')::text,E'\\n' order by (to_jsonb(r)-'guidance_note')::text COLLATE "C"),''))) from ${qi(t.schema)}.${qi(t.table)} r${after&&t.schema==='familyconnect_migrations'&&t.table==='ledger'?" where version not like '20261127%'":''};`).join('\n');
const body=`set local role postgres;
set local timezone='UTC';set local lock_timeout='5s';set local statement_timeout='90s';set local transaction_timeout='120s';
do $$begin if (select count(*) from familyconnect_migrations.ledger)<>20 or (select count(*) from auth.users)<>3 then raise exception 'Update preflight changed; stop and review';end if;end$$;
lock table ${before.filter(t=>['familyconnect','familyconnect_migrations','public'].includes(t.schema)||(t.schema==='auth'&&['users','identities'].includes(t.table))||(t.schema==='storage'&&['objects','buckets'].includes(t.table))).map(t=>qi(t.schema)+'.'+qi(t.table)).join(',')} in share row exclusive mode;
create temporary table fc_update_before(payload jsonb) on commit drop;
create temporary table fc_update_after(payload jsonb) on commit drop;
${capture('fc_update_before')}
${migrationBody}
${capture('fc_update_after',true)}
do $$begin
 if exists((select payload from fc_update_before except select payload from fc_update_after) union all (select payload from fc_update_after except select payload from fc_update_before)) then raise exception 'Existing data changed; rollback required';end if;
 if (select count(*) from familyconnect_migrations.ledger)<>24 then raise exception 'Update ledger mismatch';end if;
 if exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='familyconnect' and c.relkind='r' and not c.relrowsecurity) then raise exception 'RLS missing';end if;
end$$;`;
assert(!/^\s*(begin|commit)\s*;/im.test(body));
const failed=sql('begin;'+body+"\nselect 1/0;commit;",false);assert.notEqual(failed.status,0);assert.deepEqual(lines(sql(fingerprint).stdout),before);
assert.equal(sql("select to_regclass('familyconnect.group_links') is null").stdout.trim(),'t');
sql('begin;'+body+'\ncommit;');
// Added default guidance column is excluded only for original-record comparison.
const compatible=fingerprint.replaceAll('to_jsonb(r)::text',"(to_jsonb(r)-'guidance_note')::text");
const originalRows=compatible.replace('from "familyconnect_migrations"."ledger" r;',"from \"familyconnect_migrations\".\"ledger\" r where version not like '20261127%';");
assert.deepEqual(lines(sql(originalRows).stdout),before,'Existing record contents must remain identical');
assert.equal(sql('select count(*) from familyconnect_migrations.ledger').stdout.trim(),'24');
const rls=Number(sql("select count(*) from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='familyconnect' and c.relkind='r' and c.relrowsecurity").stdout.trim());
const report={at:new Date().toISOString(),snapshotMatched:true,originalTablesPreserved:before.length,authAccountsPreserved:true,forcedFailureRolledBack:true,network:'none',ports:0,migrations,transactionSha256:createHash('sha256').update('begin;'+body+'\ncommit;').digest('hex'),rlsTables:rls,hostedWrites:false};
mkdirSync('output/hosted-update',{recursive:true});writeFileSync('output/hosted-update/migration-candidate.sql','begin;'+body+'\ncommit;');writeFileSync('output/hosted-update/migration-rehearsal.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
