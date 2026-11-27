// Transport-free digest policy. Hosted scheduling and delivery are deliberately disabled.
import {createHmac,timingSafeEqual} from 'node:crypto';
export const digestLimits=Object.freeze({perDay:20,perWeek:100,perUserWeek:1});
export function unsubscribeToken(user,secret){if(!secret||secret.length<32)throw Error('Server secret required');return user+'.'+createHmac('sha256',secret).update('digest-unsubscribe:'+user).digest('hex')}
export function verifyUnsubscribe(token,secret){const i=token.lastIndexOf('.');if(i<1)return null;const user=token.slice(0,i),expected=unsubscribeToken(user,secret),a=Buffer.from(token),b=Buffer.from(expected);return a.length===b.length&&timingSafeEqual(a,b)?user:null}
export function planDigest({user,verified,admitted,hasMembership,optedIn,hasActivity,weekSent=false,daily=0,weekly=0}){
 return Boolean(user&&verified&&admitted&&hasMembership&&optedIn&&hasActivity&&!weekSent&&daily<digestLimits.perDay&&weekly<digestLimits.perWeek);
}
export function renderDigest({appOrigin,unsubscribeUrl}){
 const origin=new URL(appOrigin);if(origin.protocol!=='https:'&&origin.hostname!=='127.0.0.1')throw Error('Secure application origin required');
 return {subject:'Your optional FamilyConnect weekly check-in',text:`There may be updates in your family space. Sign in to see only what you are authorized to view.\n\n${origin.origin}/phase6.html\n\nYou can skip this week. No action is required.\n\nStop weekly emails: ${unsubscribeUrl}`};
}
