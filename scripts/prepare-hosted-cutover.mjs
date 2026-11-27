// Local preparation only. Reads verified protected backup; never connects hosted.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const hash=x=>createHash('sha256').update(x).digest('hex');
const vault=join(process.env.LOCALAPPDATA,'FamilyConnect','Recovery','jmsntxwkaneluqgnzzim');
const {runDir}=JSON.parse(readFileSync(join(vault,'latest-capture.json')));
assert(resolve(runDir).startsWith(resolve(vault)+'\\'));
const verification=JSON.parse(readFileSync(join(runDir,'recovery-verification.json')));
assert(verification.passed);assert.equal(verification.authUsers,2);assert.equal(verification.authIdentities,2);
const inv=JSON.parse(readFileSync(join(runDir,'inventory-after.json')));
const rows=readFileSync(join(runDir,'source-fingerprints.jsonl'),'utf8').trim().split(/\r?\n/).map(JSON.parse);
const readiness=JSON.parse(readFileSync('output/hosted-beta/20261127/cutover-readiness.json')).database.result[0].readiness;
const excluded=['auth.schema_migrations','storage.migrations','storage.buckets_vectors','storage.vector_indexes'];
const tables=readiness.tables.filter(t=>!excluded.includes(t.schema+'.'+t.table));
assert(tables.every(t=>t.lock_allowed));assert.equal(tables.length,36);
assert.deepEqual(readiness.tables.filter(t=>!t.lock_allowed).map(t=>t.schema+'.'+t.table).sort(),excluded.toSorted());
assert(!readiness.cron_present&&!readiness.pg_net_present);
const qi=x=>'"'+x.replaceAll('"','""')+'"';
const qs=x=>"'"+x.replaceAll("'","''")+"'";
const reviewed=readFileSync('output/hosted-beta/final/reviewed-transaction.sql','utf8');
const originalHash=hash(reviewed);
assert.equal(originalHash,'a165f5b51208d64fc61b761505af2f8b09603fad26aac3ae4f3c539d5a6b4390');
assert(reviewed.endsWith('\ncommit;\n'));
const manifest=JSON.parse(readFileSync('output/hosted-beta/final/rehearsal-results.json')).candidates;
for(const c of manifest)assert.equal(hash(readFileSync(c.file)),c.sha256);
const expected=rows.map(r=>`(${qs(r.schema)},${qs(r.table)},${r.rows},${qs(r.digest)})`).join(',\n');
const ledger=manifest.map(m=>`(${qs(m.file.split('/').at(-1))},${qs(m.sha256)})`).join(',\n');
const guard=`
-- CUTOVER ENVELOPE: 20 source migrations unchanged. Fixed initial-install only.
set local timezone='UTC';
set local transaction_timeout='120s';
set local idle_in_transaction_session_timeout='30s';
set local row_security=off;
do $fc_guard$ begin
 if current_user<>'postgres' then raise exception 'Expected postgres operator role'; end if;
 if exists(select 1 from pg_namespace where nspname in ('familyconnect','familyconnect_migrations')) then raise exception 'Initial-install guard: schema or ledger already present'; end if;
end $fc_guard$;
-- Blocks app/Auth/ordinary Storage writes, including background writers, until transaction end.
lock table ${tables.map(t=>qi(t.schema)+'.'+qi(t.table)).join(',\n ')} in share row exclusive mode;
create temporary table fc_cutover_expected(schema_name text,table_name text,row_count bigint,digest text) on commit drop;
insert into fc_cutover_expected values ${expected};
do $fc_preserve$ declare r record; actual_count bigint; actual_digest text; begin
 for r in select * from fc_cutover_expected loop
  execute format('select count(*),md5(coalesce(string_agg(to_jsonb(t)::text,E''\\n'' order by to_jsonb(t)::text COLLATE "C"),'''')) from %I.%I t',r.schema_name,r.table_name) into actual_count,actual_digest;
  if actual_count<>r.row_count or actual_digest<>r.digest then raise exception 'Backup drift: %.%',r.schema_name,r.table_name; end if;
 end loop;
end $fc_preserve$;
`;
const safety=`
-- PRE-COMMIT SAFETY: compare all original data, including both whole Auth records.
do $fc_preserve$ declare r record; actual_count bigint; actual_digest text; begin
 for r in select * from fc_cutover_expected where not(schema_name='storage' and table_name='buckets') loop
  execute format('select count(*),md5(coalesce(string_agg(to_jsonb(t)::text,E''\\n'' order by to_jsonb(t)::text COLLATE "C"),'''')) from %I.%I t',r.schema_name,r.table_name) into actual_count,actual_digest;
  if actual_count<>r.row_count or actual_digest<>r.digest then raise exception 'Preservation failed: %.%',r.schema_name,r.table_name; end if;
 end loop;
 if not exists(select 1 from fc_cutover_expected where schema_name='storage' and table_name='buckets' and row_count=0) then raise exception 'Expected empty prior Storage'; end if;
 if (select count(*) from storage.buckets)<>1 or not exists(select 1 from storage.buckets where id='family-private' and public=false and file_size_limit=1500000 and allowed_mime_types=array['image/webp']) then raise exception 'Private bucket check failed'; end if;
 if (select count(*) from familyconnect.beta_admissions)<>0 or (select count(*) from familyconnect.memberships)<>0 or (select count(*) from familyconnect.person_accounts)<>0 then raise exception 'Unexpected admission or ownership'; end if;
 if exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='familyconnect' and c.relkind in('r','p') and not c.relrowsecurity) then raise exception 'RLS missing'; end if;
 if exists(select 1 from (values('anon'),('authenticated')) roles(role) cross join (values('public.families'),('public.family_memberships'),('public.invites')) tables(name) where has_table_privilege(roles.role,tables.name,'SELECT,INSERT,UPDATE,DELETE')) then raise exception 'Legacy access remains'; end if;
 if (select count(*) from familyconnect_migrations.ledger)<>20 then raise exception 'Ledger count mismatch'; end if;
 if exists(select 1 from (values ${ledger}) expected(version,sha256) left join familyconnect_migrations.ledger l using(version) where l.sha256 is distinct from expected.sha256) then raise exception 'Ledger hash mismatch'; end if;
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='familyconnect' and tablename='notifications') or exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and (schemaname<>'familyconnect' or tablename<>'notifications')) then raise exception 'Realtime membership mismatch'; end if;
end $fc_preserve$;
`;
assert.equal(rows.find(r=>r.schema==='storage'&&r.table==='buckets').rows,0);
assert.equal((inv.publication_tables||[]).filter(p=>p.pubname==='supabase_realtime').length,0);
const boundary=reviewed.indexOf('\n');
const body=reviewed.slice(0,boundary+1)+guard+reviewed.slice(boundary+1,-'commit;\n'.length)+safety;
const sql=body+'commit;\n';
const destination=join(runDir,'cutover');mkdirSync(destination,{recursive:true});
writeFileSync(join(destination,'guarded-transaction.sql'),sql);
writeFileSync(join(destination,'freeze-guard.sql'),reviewed.slice(0,boundary+1)+guard);
const report={preparedAt:new Date().toISOString(),project:'jmsntxwkaneluqgnzzim',capture:runDir.split(/[\\/]/).at(-1),sourceMigrations:20,sourceTransactionSha256:originalHash,guardedTransactionSha256:hash(sql),guardedTransactionPath:join(destination,'guarded-transaction.sql'),freezeGuardSha256:hash(reviewed.slice(0,boundary+1)+guard),lockedTables:tables.length,originalTablesCompared:rows.length,lockMode:'SHARE ROW EXCLUSIVE',lockTimeout:'5s',transactionTimeout:'120s',excludedManagedTables:excluded,hostedExecuted:false};
writeFileSync('output/hosted-beta/20261127/cutover-package.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
