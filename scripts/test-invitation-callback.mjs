import test from 'node:test';
import assert from 'node:assert/strict';
import {restoreInvitationCallback} from '../src/phase6/invitation-callback.mjs';
const token='a'.repeat(64);
function run(hash){const saved=new Map();let replaced;const result=restoreInvitationCallback({hash,pathname:'/phase6.html',search:''},{state:null,replaceState:(_state,_title,url)=>replaced=url},{setItem:(k,v)=>saved.set(k,v)});return {result,saved,replaced}}
test('preserves individual and group context before Auth reads callback',()=>{for(const kind of ['invite','family']){const r=run(`#${kind}=${token}#access_token=synthetic&refresh_token=synthetic&type=invite`);assert(r.result);assert.equal(r.saved.get(kind==='invite'?'phase6-invitation':'familyconnect-group-invitation'),token);assert.equal(r.replaced,'/phase6.html#access_token=synthetic&refresh_token=synthetic&type=invite')}});
test('ordinary links and unrelated or malformed fragments remain untouched',()=>{for(const hash of [`#invite=${token}`,'#access_token=synthetic&refresh_token=synthetic',`#invite=${token}#access_token=synthetic`,`#invite=invalid#access_token=x&refresh_token=y`,`#invite=${token}#unrelated=yes`]){const r=run(hash);assert.equal(r.result,false);assert.equal(r.saved.size,0);assert.equal(r.replaced,undefined)}});
test('expired verification retains context but does not manufacture a session',()=>{const r=run(`#invite=${token}#error=access_denied&error_code=otp_expired`);assert(r.result);assert.equal(r.replaced,'/phase6.html#error=access_denied&error_code=otp_expired');assert(!r.replaced.includes('access_token'))});
