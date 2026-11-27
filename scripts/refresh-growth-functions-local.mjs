import {readFileSync} from 'node:fs';
import {sql} from './beta-final-local.mjs';
const source=readFileSync('local/phase6/supabase/migrations/20261127000100_growth_engagement.sql','utf8')+'\n'+readFileSync('local/phase6/supabase/migrations/20261127000300_onboarding_measurement.sql','utf8');
const definitions=[...source.matchAll(/create function [\s\S]*?\$\$;/g)].map(m=>m[0].replace('create function ','create or replace function '));
sql('begin;'+definitions.join('\n')+"\nrevoke all on function public.fc_onboarding_measure(text,boolean) from public,anon;grant execute on function public.fc_onboarding_measure(text,boolean) to authenticated;"+"\nnotify pgrst,'reload schema';commit;");console.log('Refreshed candidate functions on local-only test database.');
