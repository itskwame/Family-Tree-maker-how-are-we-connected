// Inactive until a separately approved deployment and explicit feature flag.
import {createInvitationHandler,invitationConfig} from '../../../server/invitation-handler.mjs';
let handler;
export default request=>{
 try{handler ||= createInvitationHandler(invitationConfig(process.env));}
 catch{return new Response(JSON.stringify({error:'Invitation delivery is not enabled'}),{status:503,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}})}
 return handler(request);
};
