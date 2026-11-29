import {createClient} from '@supabase/supabase-js';

export function invitationConfig(env){
 if(env.FC_INVITATIONS_ENABLED!=='true')throw Error('Invitations disabled');
 const origin=env.FC_APP_ORIGIN;
 if(!['https://familyconnect-test--howareweconnected.netlify.app'].includes(origin))throw Error('Unapproved invitation origin');
 if(env.FC_SUPABASE_URL!=='https://jmsntxwkaneluqgnzzim.supabase.co')throw Error('Unapproved backend');
 if(!env.FC_SUPABASE_SERVICE_KEY||!env.FC_SUPABASE_ANON_KEY)throw Error('Server configuration required');
 return {url:env.FC_SUPABASE_URL,origin,key:env.FC_SUPABASE_ANON_KEY,secret:env.FC_SUPABASE_SERVICE_KEY};
}

export function createInvitationHandler(config){
 const options={global:{fetch:config.fetch},auth:{persistSession:false,autoRefreshToken:false}};
 const admin=createClient(config.url,config.secret,options);
 return async request=>{
  const headers={'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Vary':'Origin'};
  const reply=(status,body)=>new Response(JSON.stringify(body),{status,headers});
  if(request.headers.get('origin')!==config.origin)return reply(403,{error:'Application origin required'});
  headers['Access-Control-Allow-Origin']=config.origin;
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers:{...headers,'Access-Control-Allow-Methods':'POST','Access-Control-Allow-Headers':'authorization,content-type'}});
  if(request.method!=='POST')return reply(405,{error:'POST required'});
  if(!request.headers.get('content-type')?.startsWith('application/json'))return reply(415,{error:'JSON required'});
  // Bound streamed bodies too, rather than trusting Content-Length.
  let intent;
  try{
   const reader=request.body?.getReader();if(!reader)return reply(400,{error:'Request required'});
   let size=0;const chunks=[];
   while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>4096){await reader.cancel();return reply(413,{error:'Request too large'})}chunks.push(Buffer.from(value))}
   const body=JSON.parse(Buffer.concat(chunks).toString('utf8'));
   if(!/^[a-f0-9]{64}$/.test(body.token||''))return reply(400,{error:'Valid invitation required'});
   if(body.action==='request'){
    if(body.adult!==true)return reply(400,{error:'Adult self-request required'});
    const result=await admin.rpc('fc_invitation_intake_submit',{token:body.token,email:body.email,first_name:body.first,last_name:body.last||'',known_relative:body.known||''});
    if(result.error)return reply(400,{error:'Request unavailable or limit reached'});
    return reply(202,{status:'request_saved'});
   }
   if(body.action!=='send')return reply(400,{error:'Unknown action'});
   const bearer=request.headers.get('authorization')?.match(/^Bearer (\S+)$/)?.[1];
   if(!bearer)return reply(401,{error:'Sign in required'});
   const user=createClient(config.url,config.key,{...options,global:{fetch:config.fetch,headers:{Authorization:'Bearer '+bearer}}});
   const identity=await user.auth.getUser(bearer);if(identity.error||!identity.data.user?.email_confirmed_at)return reply(401,{error:'Verified account required'});
   const queued=await user.rpc('fc_invitation_enqueue',{token:body.token});
   if(queued.error)return reply(403,{error:'Current administrator approval required or delivery limit reached'});
   // A replay reports the durable state; never recontacts Auth.
   if(queued.data.status!=='queued')return reply(200,{status:queued.data.status});
   const claimed=await admin.rpc('fc_invitation_delivery_claim',{intent:queued.data.id,token:body.token});
   if(claimed.error)return reply(403,{error:'Delivery authorization changed'});
   if(!claimed.data.send)return reply(200,{status:claimed.data.existing_verified?'existing_verified':'already_attempted'});
   intent=queued.data.id;
   // No caller-provided email or redirect is trusted here.
   const sent=await (config.fetch||fetch)(config.url+'/auth/v1/invite?redirect_to='+encodeURIComponent(config.origin+'/phase6.html#invite='+body.token),{method:'POST',headers:{Authorization:'Bearer '+config.secret,apikey:config.secret,'Content-Type':'application/json'},body:JSON.stringify({email:claimed.data.email}),signal:AbortSignal.timeout(45000)});
   const recorded=await admin.rpc('fc_invitation_delivery_result',{intent,accepted:sent.ok});
   if(!sent.ok||recorded.error)return reply(202,{status:'uncertain',message:'Delivery needs review; no automatic retry.'});
   return reply(202,{status:'accepted',message:'Email request accepted; inbox delivery is not confirmed.'});
  }catch{
   if(intent)try{await admin.rpc('fc_invitation_delivery_result',{intent,accepted:false})}catch{}
   return reply(intent?202:400,{status:intent?'uncertain':'invalid',error:intent?'Delivery needs review; no automatic retry.':'Request could not be processed'});
  }
 };
}
