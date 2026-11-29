// Build and rehearse a review-only transaction. No hosted connection or deployment.
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const vault=join(process.env.LOCALAPPDATA,'FamilyConnect/Recovery/jmsntxwkaneluqgnzzim'),out='output/invitation-policy/local';
const {runDir}=JSON.parse(readFileSync(join(vault,'invitation-policy-latest.json'))),{name}=JSON.parse(readFileSync(join(runDir,'local-destination.json')));
const info=JSON.parse(spawnSync('docker',['inspect',name],{encoding:'utf8'}).stdout)[0];assert.equal(info.HostConfig.NetworkMode,'none');assert.equal(Object.keys(info.HostConfig.PortBindings||{}).length,0);
const sql=(input,ok=true)=>{const r=spawnSync('docker',['exec','-i',name,'psql','-X','-qAt','-h','/tmp','-U','supabase_admin','-d','hosted_recovery','-v','ON_ERROR_STOP=1'],{input,encoding:'utf8',maxBuffer:40e6,timeout:180000});if(ok&&r.status!==0){writeFileSync(join(runDir,'approval-package-error.log'),r.stderr||'Local process timeout');throw Error('Offline package check failed; diagnostics retained privately')}return r};
const hash=(s,algo='sha256')=>createHash(algo).update(s).digest('hex'),quote=s=>"'"+s.replaceAll("'","''")+"'",qi=s=>'"'+s.replaceAll('"','""')+'"';
const inventory=JSON.parse(readFileSync(join(runDir,'inventory-after.json'))),baseFunctions=JSON.parse(readFileSync(join(runDir,'invitation-base-functions.json')));
const files=['local/phase6/supabase/migrations/20261128000100_invitation_risk_policy.sql','local/phase6/supabase/migrations/20261128000200_invitation_delivery.sql'];
const migrations=files.map(file=>({file,version:file.split('/').at(-1),sha256:hash(readFileSync(file))}));
const versions=migrations.map(m=>quote(m.version)).join(',');
const fingerprints=readFileSync(join(runDir,'source-fingerprints.sql'),'utf8');
const before=sql(fingerprints).stdout;
assert.equal(before,readFileSync(join(runDir,'source-fingerprints.jsonl'),'utf8'),'Recovered offline rows must match current captured source');
console.log('Verified recovered copy against all captured table fingerprints');
// The rehearsal leaves the candidate installed with no new workflow rows.
if(sql("select to_regclass('familyconnect.invitation_reviews') is not null").stdout.trim()==='t')sql(readFileSync(out+'/rollback-before-activation.sql','utf8'));
console.log('Restored baseline for exact-transaction rehearsal');
assert.equal(sql(fingerprints).stdout,before);
const originalLedger=sql("select md5(coalesce(jsonb_agg(to_jsonb(l) order by version)::text,'')) from familyconnect_migrations.ledger l").stdout.trim();
const preservation=dest=>inventory.tables.map(t=>`insert into ${dest} select ${quote(t.schema+'.'+t.name)},count(*),md5(coalesce(string_agg(to_jsonb(r)::text,E'\\n' order by to_jsonb(r)::text COLLATE "C"),'')) from ${qi(t.schema)}.${qi(t.name)} r${t.schema==='familyconnect_migrations'&&t.name==='ledger'?` where version not in (${versions})`:''};`).join('\n');
const preflight=baseFunctions.map(f=>`if md5(pg_get_functiondef(${quote(f.signature)}::regprocedure))<>${quote(hash(f.definition,'md5'))} then raise exception 'Function drift: ${f.signature}';end if;`).join('\n');
const body=`-- REVIEW ONLY: project jmsntxwkaneluqgnzzim. Separate hosted approval required.
-- Execute atomically as the approved database operator, never through public RPC.
begin;
set local role postgres;
set local timezone='UTC';set local row_security=off;
set local lock_timeout='5s';set local statement_timeout='90s';set local transaction_timeout='120s';
select pg_advisory_xact_lock(28021128);
-- Strong locks cover application data and the account/object records that the
-- application can affect. Managed platform migration tables are read-checked,
-- never granted broader permissions merely to lock them.
lock table ${inventory.tables.filter(t=>['familyconnect','familyconnect_migrations'].includes(t.schema)||(t.schema==='public'&&['families','family_memberships','invites'].includes(t.name))||(t.schema==='auth'&&['users','identities'].includes(t.name))||(t.schema==='storage'&&['buckets','objects'].includes(t.name))).map(t=>qi(t.schema)+'.'+qi(t.name)).join(',')} in share row exclusive mode;
do $$begin
 if to_regclass('familyconnect.invitation_reviews') is not null then raise exception 'Candidate already installed; do not replay';end if;
 if (select count(*) from auth.users)<>${inventory.auth_users} or (select count(*) from auth.identities)<>${inventory.auth_identities} then raise exception 'Account inventory changed; refresh review';end if;
 if (select md5(coalesce(jsonb_agg(to_jsonb(l) order by version)::text,'')) from familyconnect_migrations.ledger l)<>${quote(originalLedger)} then raise exception 'Migration ledger drift';end if;
 ${preflight}
end$$;
create temporary table fc_invitation_before(name text,n bigint,digest text) on commit drop;
create temporary table fc_invitation_after(name text,n bigint,digest text) on commit drop;
${preservation('fc_invitation_before')}
${migrations.map(m=>readFileSync(m.file,'utf8')+`\ninsert into familyconnect_migrations.ledger(version,sha256) values(${quote(m.version)},${quote(m.sha256)});`).join('\n')}
${preservation('fc_invitation_after')}
do $$begin
 if exists((select * from fc_invitation_before except select * from fc_invitation_after) union all (select * from fc_invitation_after except select * from fc_invitation_before)) then raise exception 'Existing records changed; rollback';end if;
 if exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='familyconnect' and c.relkind='r' and not c.relrowsecurity) then raise exception 'RLS missing';end if;
end$$;
commit;
`;
const injected=sql(body.replace(/commit;\s*$/,'select 1/0;commit;'),false);assert.notEqual(injected.status,0);assert.match(injected.stderr,/division by zero/,'Wrapper must execute before forced rollback');assert.equal(sql(fingerprints).stdout,before);
console.log('Exact transaction forced rollback passed');
sql(body);assert.equal(sql(fingerprints.replace('from "familyconnect_migrations"."ledger" r;',`from "familyconnect_migrations"."ledger" r where version not in (${versions});`)).stdout,before);
// Remove only the exact two candidate ledger entries during pre-activation rollback.
const undoLedger=`delete from familyconnect_migrations.ledger where ${migrations.map(m=>`(version=${quote(m.version)} and sha256=${quote(m.sha256)})`).join(' or ')};`;
const exactRollback=readFileSync(out+'/rollback-before-activation.sql','utf8').replace(/commit;\s*$/,undoLedger+'\ncommit;');
sql(exactRollback);assert.equal(sql(fingerprints).stdout,before);
// Leave the offline copy at the reviewed candidate for further inspection.
sql(body);
writeFileSync(out+'/reviewed-transaction.sql',body);writeFileSync(out+'/rollback-reviewed-transaction.sql',exactRollback);
const sourceFiles=[...files,'server/invitation-handler.mjs','deployment/netlify/functions/invitations.mjs','src/phase6/invitation-delivery.js','src/phase6/InvitationRequests.jsx','src/phase6/Growth.jsx','src/phase6/main.jsx','src/phase6/BetaOnboarding.jsx',out+'/reviewed-transaction.sql',out+'/rollback-reviewed-transaction.sql',out+'/disable-preserving-data.sql'];
writeFileSync(out+'/approval-manifest.json',JSON.stringify({at:new Date().toISOString(),project:'jmsntxwkaneluqgnzzim',hostedApprovalGranted:false,hostedWrites:false,migrations,transactionSha256:hash(body),originalTablesPreserved:inventory.tables.length,wrapperForcedRollbackPassed:true,wrapperCommittedApplyPassed:true,wrapperCommittedRollbackPassed:true,files:sourceFiles.map(file=>({file,sha256:hash(readFileSync(file))})),requiredScope:['Apply this exact transaction with a refreshed read-only drift check and short maintenance window','Deploy reviewed application and inactive broker to the locked familyconnect-test draft only; preserve upload function and its scoped configuration','Approve Eric original invitation explicitly as known adult using the current family administrator','Allow invite-bound non-founder admission after verification and explicit claim of Eric existing person record','Separately authorize one replacement verification email to Eric existing unverified Auth account; no automatic retries'],excluded:['Production publishing','Public signup','Paid services','Administrator/reviewer appointments','Founder grants','Account recreation','Other recipient emails','Weekly digests'],rollback:'Exact before activation; after use disable broker and restore prior functions while retaining all new workflow/account/claim records. No automatic access revocation.'},null,2));
console.log('PASS exact approval transaction, forced rollback, committed apply/rollback; manifest prepared, no hosted writes');
