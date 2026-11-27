import {readFileSync} from 'node:fs';
import {sql} from './beta-final-local.mjs';
sql('begin;'+readFileSync('local/phase6/supabase/migrations/20261127000400_independent_invitation_review.sql','utf8')+'commit;');
console.log('Applied independent-review fix to guarded local beta only');
