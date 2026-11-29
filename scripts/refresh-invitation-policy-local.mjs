// Update only candidate function bodies in the synthetic local stack during development.
import {readFileSync} from 'node:fs';
import {sql} from './beta-final-local.mjs';
import assert from 'node:assert/strict';
assert.equal(sql("select to_regclass('familyconnect.invitation_reviews') is not null"),'t');
const text=['20261128000100_invitation_risk_policy.sql','20261128000200_invitation_delivery.sql'].map(f=>readFileSync('local/phase6/supabase/migrations/'+f,'utf8')).join('\n');
const definitions=[...text.matchAll(/create (?:or replace )?function [\s\S]*?\$\$;/g)].map(m=>m[0].replace(/^create (?:or replace )?function/,'create or replace function'));
const triggers=[...text.matchAll(/create trigger (\w+) [^;]+;/g)].map(m=>{const table=/ on (familyconnect\.\w+)/.exec(m[0])[1];return `drop trigger if exists ${m[1]} on ${table};\n`+m[0]});
assert(definitions.length>=10);sql('begin;set local role postgres;alter table familyconnect.invitation_reviews add column if not exists invalidated_at timestamptz;\n'+definitions.join('\n')+'\n'+triggers.join('\n')+"\nrevoke all on function familyconnect.invalidate_invitation_review() from public,anon,authenticated,service_role;notify pgrst,'reload schema';commit;");
console.log('Refreshed candidate function bodies on synthetic localhost stack');
