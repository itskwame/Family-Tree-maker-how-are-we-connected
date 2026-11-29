// Fresh hosted COPY only, offline Docker database; no hosted credentials or calls.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const vault=join(process.env.LOCALAPPDATA,'FamilyConnect/Recovery/jmsntxwkaneluqgnzzim');
const {runDir}=JSON.parse(readFileSync(join(vault,'invitation-policy-latest.json')));
const {name}=JSON.parse(readFileSync(join(runDir,'local-destination.json')));
assert(name.startsWith('fc-hosted-recovery-'));
const info=JSON.parse(spawnSync('docker',['inspect',name],{encoding:'utf8'}).stdout)[0];
assert.equal(info.HostConfig.NetworkMode,'none');assert.equal(Object.keys(info.HostConfig.PortBindings||{}).length,0);
const sql=(input,ok=true)=>{const r=spawnSync('docker',['exec','-i',name,'psql','-X','-qAt','-h','/tmp','-U','supabase_admin','-d','hosted_recovery','-v','ON_ERROR_STOP=1'],{input,encoding:'utf8',maxBuffer:40e6});if(ok&&r.status!==0){writeFileSync(join(runDir,'invitation-rehearsal-error.log'),r.stderr);throw Error('Offline SQL failed; private diagnostic saved')}return r};
const rows=s=>s.trim().split(/\r?\n/).filter(Boolean).map(JSON.parse).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)));
const fingerprints=readFileSync(join(runDir,'source-fingerprints.sql'),'utf8');
if(process.argv.includes('--rollback-candidate')){
 sql(readFileSync('output/invitation-policy/local/rollback-before-activation.sql','utf8'));
}
const before=rows(sql(fingerprints).stdout);
assert.deepEqual(before,rows(readFileSync(join(runDir,'source-fingerprints.jsonl'),'utf8')),'Current capture must match restored rows');
const catalogSQL=readFileSync('scripts/hosted-recovery-inventory.sql','utf8');
const catalog=JSON.parse(sql(catalogSQL).stdout);
const sourceCatalog=JSON.parse(readFileSync(join(runDir,'inventory-after.json')));
// PostgreSQL patch versions deparse this restored BETWEEN check with different
// redundant parentheses. Reparse the captured expression on the destination;
// compare its canonical form, rather than stripping meaningful parentheses.
const birthday=sourceCatalog.constraints.find(c=>c.schema==='familyconnect'&&c.name==='valid_birthday');
if(birthday)birthday.definition=sql('begin;create temporary table fc_birthday_compare(birthday text,constraint fc_birthday_source '+birthday.definition+");select pg_get_constraintdef(oid) from pg_constraint where conname='fc_birthday_source';rollback;").stdout.trim();
const normalize=x=>Array.isArray(x)?x.map(normalize).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).filter(k=>!['oid','ordinal'].includes(k)&&!(k==='last_value'&&x.schemaname==='graphql'&&x.sequencename==='seq_schema_version')).sort().map(k=>[k,k==='acl'&&typeof x[k]==='string'?x[k].slice(1,-1).split(',').sort():normalize(x[k])])):x;
for(const key of Object.keys(sourceCatalog))assert(JSON.stringify(normalize(catalog[key]))===JSON.stringify(normalize(sourceCatalog[key])),'Restore catalog '+key);
const funcSQL="select coalesce(jsonb_agg(jsonb_build_object('signature',p.oid::regprocedure::text,'definition',pg_get_functiondef(p.oid),'owner',pg_get_userbyid(p.proowner),'acl',coalesce(p.proacl,acldefault('f',p.proowner))::text) order by p.oid::regprocedure::text),'[]') from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='familyconnect' or (n.nspname='public' and p.proname like 'fc_%')";
const funcs=JSON.parse(sql(funcSQL).stdout);
writeFileSync(join(runDir,'invitation-base-functions.json'),JSON.stringify(funcs));
const files=['20261128000100_invitation_risk_policy.sql','20261128000200_invitation_delivery.sql'];
const migrations=files.map(file=>({file,sha256:createHash('sha256').update(readFileSync('local/phase6/supabase/migrations/'+file)).digest('hex')}));
const body=files.map(f=>readFileSync('local/phase6/supabase/migrations/'+f,'utf8')).join('\n');
const apply='begin;set local role postgres;set local lock_timeout=\'5s\';\n'+body;
const failed=sql(apply+'\nselect 1/0;commit;',false);assert.notEqual(failed.status,0);assert.match(failed.stderr,/division by zero/,'Migrations must run before injected failure');
assert.deepEqual(rows(sql(fingerprints).stdout),before);assert.deepEqual(JSON.parse(sql(funcSQL).stdout),funcs);
sql(apply+'\ncommit;');assert.deepEqual(rows(sql(fingerprints).stdout),before);
const afterFuncs=JSON.parse(sql(funcSQL).stdout);
const newFunctions=afterFuncs.filter(x=>!funcs.some(y=>y.signature===x.signature));
const changed=funcs.filter(x=>JSON.stringify(x)!==JSON.stringify(afterFuncs.find(y=>y.signature===x.signature)));
const aclSQL="select coalesce(string_agg(format('revoke all on function %s from public,anon,authenticated,service_role;',p.oid::regprocedure)||coalesce((select string_agg(format('grant %s on function %s to %s%s;',a.privilege_type,p.oid::regprocedure,case when a.grantee=0 then 'public' else quote_ident(pg_get_userbyid(a.grantee)) end,case when a.is_grantable then ' with grant option' else '' end),E'\\n') from aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a),''),E'\\n'),'') from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='familyconnect' or (n.nspname='public' and p.proname like 'fc_%')";
// Renamed originals retain ownership; exact grants below are restored from the captured catalog.
const grantSQL=f=>{const entries=f.acl.slice(1,-1).split(',');let out=`alter function ${f.signature} owner to ${f.owner};revoke all on function ${f.signature} from public,anon,authenticated,service_role;`;
 for(const e of entries){const [grantee,rights]=e.split('=');if(rights?.startsWith('X'))out+=`grant execute on function ${f.signature} to ${grantee||'public'}${rights.startsWith('X*')?' with grant option':''};`}return out};
const afterCatalog=JSON.parse(sql(catalogSQL).stdout);
const newTriggers=afterCatalog.triggers.filter(t=>!catalog.triggers.some(b=>b.schema===t.schema&&b.table===t.table&&b.name===t.name));
const rollback=newTriggers.map(t=>`drop trigger "${t.name}" on "${t.schema}"."${t.table}";`).join('\n')+'\n'+changed.map(f=>f.definition+';\n'+grantSQL(f)).join('\n')+'\n'+newFunctions.map(f=>'drop function '+f.signature+';').join('\n');
const newTables=['group_invitation_bridge','invitation_delivery','invitation_admissions','invitation_intake','invitation_reviews','identity_disputes'];
const dropTables=newTables.map(t=>'drop table familyconnect.'+t+';').join('\n');
// Pre-activation rollback is exact, and refuses to discard any newly written rows.
const guard=newTables.map(t=>`if exists(select 1 from familyconnect.${t}) then raise exception 'New invitation data exists; use preserving disable rollback';end if;`).join('\n');
const exactRollback='begin;do $$begin '+guard+'end$$;\n'+rollback+'\n'+dropTables+'\ncommit;';
sql(exactRollback);assert.deepEqual(rows(sql(fingerprints).stdout),before);assert.deepEqual(JSON.parse(sql(funcSQL).stdout),funcs);
assert(JSON.stringify(normalize(JSON.parse(sql(catalogSQL).stdout)))===JSON.stringify(normalize(catalog)),'Rollback catalog mismatch');
sql(apply+'\ncommit;');assert.deepEqual(rows(sql(fingerprints).stdout),before);
assert.equal(sql("select count(*) from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='familyconnect' and c.relkind='r' and not c.relrowsecurity").stdout.trim(),'0');
mkdirSync('output/invitation-policy/local',{recursive:true});
writeFileSync('output/invitation-policy/local/rollback-before-activation.sql',exactRollback);
writeFileSync('output/invitation-policy/local/disable-preserving-data.sql','begin;\n'+rollback+"\nnotify pgrst,'reload schema';commit;");
writeFileSync('output/invitation-policy/local/migration-rehearsal.json',JSON.stringify({at:new Date().toISOString(),currentHostedCopy:true,tablesPreserved:before.length,authAccounts:catalog.auth_users,authIdentities:catalog.auth_identities,fullCatalogMatched:true,normalizationNotes:['Reparsed birthday CHECK on destination PostgreSQL','GraphQL schema-cache sequence advances on DDL, including rolled-back DDL; application sequences preserved'],forcedFailureRolledBack:true,committedApplyPreservedRows:true,exactPreactivationRollbackPassed:true,reapplyPassed:true,allApplicationTablesRLS:true,network:'none',ports:0,hostedWrites:false,migrations},null,2));
console.log('PASS current hosted copy, full catalog, '+before.length+' table fingerprints, injected rollback, committed rollback and reapply');
