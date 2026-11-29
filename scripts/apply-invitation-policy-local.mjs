// Synthetic local stack only. Never accepts a hosted connection.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {sql} from './beta-final-local.mjs';
const files=['20261128000100_invitation_risk_policy.sql','20261128000200_invitation_delivery.sql'];
assert.equal(sql("select to_regclass('familyconnect.invitation_reviews') is null"),'t','Already applied; do not replay migrations');
const body=files.map(f=>readFileSync('local/phase6/supabase/migrations/'+f,'utf8')).join('\n');
sql('begin;set local role postgres;\n'+body+'\ncommit;');
mkdirSync('output/invitation-policy/local',{recursive:true});
writeFileSync('output/invitation-policy/local/synthetic-applied.json',JSON.stringify({localOnly:true,sha256:createHash('sha256').update(body).digest('hex')}));
console.log('Applied invitation policy to synthetic local stack only');
