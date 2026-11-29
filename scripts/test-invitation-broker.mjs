import test from 'node:test';
import assert from 'node:assert/strict';
import {createInvitationHandler,invitationConfig} from '../server/invitation-handler.mjs';
const token='a'.repeat(64),origin='http://127.0.0.1:5298';
function harness({failure=false,verified=false}={}){
 let status='queued',calls=0,redirect,email;
 const json=value=>new Response(JSON.stringify(value),{status:200,headers:{'Content-Type':'application/json'}});
 const transport=async(input,options)=>{const url=new URL(typeof input==='string'?input:input.url||String(input));const body=options?.body?JSON.parse(options.body):{};
  if(url.pathname.endsWith('/user'))return json({id:'synthetic',email_confirmed_at:'2026-01-01'});
  if(url.pathname.endsWith('/fc_invitation_enqueue'))return json({id:'synthetic-intent',status});
  if(url.pathname.endsWith('/fc_invitation_delivery_claim')){if(status!=='queued')return json({send:false});status=verified?'existing_verified':'attempting';return json({send:!verified,existing_verified:verified,email:'recipient@example.test'})}
  if(url.pathname.endsWith('/invite')){calls++;redirect=url.searchParams.get('redirect_to');email=body.email;if(failure)throw Error('Synthetic transport timeout');return json({id:'synthetic-recipient'})}
  if(url.pathname.endsWith('/fc_invitation_delivery_result')){status=body.accepted?'accepted':'uncertain';return json(null)}
  throw Error('Unexpected test endpoint');
 };
 const handler=createInvitationHandler({url:'http://127.0.0.1:60321',origin,key:'synthetic-anon',secret:'synthetic-service',fetch:transport});
 const send=()=>handler(new Request(origin+'/.netlify/functions/invitations',{method:'POST',headers:{Origin:origin,Authorization:'Bearer synthetic','Content-Type':'application/json'},body:JSON.stringify({action:'send',token,email:'attacker@example.test',redirectTo:'https://attacker.example'})}));
 return {send,state:()=>({status,calls,redirect,email})};
}
test('feature is disabled unless separately activated with an exact approved origin',()=>{assert.throws(()=>invitationConfig({}));assert.throws(()=>invitationConfig({FC_INVITATIONS_ENABLED:'true',FC_APP_ORIGIN:'https://attacker.example'}))});
test('uncertain send is durable and cannot be automatically retried',async()=>{const h=harness({failure:true});assert.equal((await h.send()).status,202);assert.equal((await h.send()).status,200);assert.equal(h.state().calls,1);assert.equal(h.state().status,'uncertain')});
test('verified identities receive no extra verification email',async()=>{const h=harness({verified:true});const r=await h.send();assert.equal((await r.json()).status,'existing_verified');assert.equal(h.state().calls,0)});
test('recipient and redirect come from validated server state',async()=>{const h=harness();await h.send();assert.equal(h.state().email,'recipient@example.test');assert.equal(h.state().redirect,origin+'/phase6.html#invite='+token);await h.send();assert.equal(h.state().calls,1)});
