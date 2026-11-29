import {db} from './client';
export async function invitationDelivery(action,payload){
 const session=(await db.auth.getSession()).data.session;
 const response=await fetch('/.netlify/functions/invitations',{method:'POST',headers:{'Content-Type':'application/json',...(session?{Authorization:'Bearer '+session.access_token}:{})},body:JSON.stringify({action,...payload})});
 const data=await response.json();if(!response.ok)throw Error(data.error||'Invitation request unavailable');return data;
}
export const deliveryMessage=result=>result.status==='existing_verified'?'This relative already has a verified account. Share the invitation link; no new verification email is needed.':result.status==='accepted'?'Verification email requested. They can verify and accept this profile from that email.':result.status==='request_saved'?'Your request is saved. A family administrator will review it before an email is sent.':'This invitation already has a delivery attempt. Check its status before requesting anything else.';
