import {execFileSync} from 'node:child_process';
import {cfg} from './beta-final-local.mjs';
const env={...process.env,VITE_FC_URL:'http://127.0.0.1:56321',VITE_FC_ANON_KEY:cfg.ANON_KEY,VITE_FC_MEDIA_URL:'',VITE_FC_ALLOW_SIGNUP:'false'};
delete env.VITE_FC_ENABLE_DEMO;delete env.FAMILYCONNECT_DEMO;
execFileSync(process.execPath,['node_modules/vite/bin/vite.js','build','--config','vite.release.config.mjs','--mode','cleancheck'],{env,stdio:'inherit'});
console.log('Built non-deployable dist-cleancheck; approved dist-release untouched.');
