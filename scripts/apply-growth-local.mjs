import {readFileSync} from 'node:fs';
import {sql} from './beta-final-local.mjs';
if(sql("select to_regclass('familyconnect.group_links') is not null")==='t')throw Error('Growth candidate already applied; do not replay');
const files=['20261127000100_growth_engagement.sql','20261127000200_growth_guidance.sql','20261127000300_onboarding_measurement.sql','20261127000400_independent_invitation_review.sql'];
sql('begin;'+files.map(file=>readFileSync('local/phase6/supabase/migrations/'+file,'utf8')).join('\n')+'\ncommit;');
console.log('Applied growth candidate only to guarded localhost:60321 test stack.');
