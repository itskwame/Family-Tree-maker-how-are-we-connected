"""Read-only incident investigation. Never submits an Auth/email request."""
import ast,json,urllib.request,urllib.parse,urllib.error,re
from pathlib import Path
from datetime import datetime,timezone,timedelta
scope={};tree=ast.parse(Path('scripts/phase6-readonly-probe.py').read_text())
exec(compile(ast.Module(body=[n for n in tree.body if isinstance(n,(ast.Import,ast.ImportFrom,ast.ClassDef)) or isinstance(n,ast.FunctionDef) and n.name=='token'],type_ignores=[]),'<credential-helper>','exec'),scope)
ref='jmsntxwkaneluqgnzzim';email='ewhite1335@gmail.com';out=Path('output/hosted-update');out.mkdir(exist_ok=True)
def get(url,headers,body=None):
 try:
  with urllib.request.urlopen(urllib.request.Request(url,headers=headers,data=json.dumps(body).encode() if body else None),timeout=60) as r:return {'status':r.status,'body':json.load(r)}
 except urllib.error.HTTPError as e:return {'status':e.code,'body':json.loads(e.read())}
def api(path,query=None):return get('https://api.supabase.com/v1/projects/'+ref+'/'+path,{'Authorization':'Bearer '+scope['token'](),'Content-Type':'application/json'},{'query':query} if query else None)
q="""select jsonb_build_object('auth_accounts',(select count(*) from auth.users where lower(email)='ewhite1335@gmail.com'),'matching_people',(select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'first',p.first_name,'last',p.last_name,'age_class',p.age_class,'claimed',exists(select 1 from familyconnect.person_accounts a where a.person_id=p.id))),'[]') from familyconnect.people p where lower(first_name)='eric' and lower(last_name)='white'),'invitations',(select coalesce(jsonb_agg(jsonb_build_object('id',i.id,'target_id',i.target_id,'created_at',i.created_at,'expires_at',i.expires_at,'expired',i.expires_at<=now(),'revoked',i.revoked_at is not null,'consumed',i.consumed_at is not null,'independently_approved',i.approved_by is not null and i.approved_by<>i.created_by)),'[]') from familyconnect.invitations i where lower(recipient_email)='ewhite1335@gmail.com')) as result"""
state=api('database/query/read-only',q);auth=api('config/auth')['body']
query="select timestamp, event_message, log_attributes from logs where source = 'auth_logs' order by timestamp desc limit 500"
now=datetime.now(timezone.utc)
params={'sql':query,'iso_timestamp_start':(now-timedelta(hours=23)).strftime('%Y-%m-%dT%H:%M:%SZ'),'iso_timestamp_end':now.strftime('%Y-%m-%dT%H:%M:%SZ')}
logs=api('analytics/endpoints/logs?'+urllib.parse.urlencode(params))
def clean(x):
 if isinstance(x,dict):return {k:clean(v) for k,v in x.items() if k in ['timestamp','event_message','error','error_code','status','status_code','path','msg','message','request_id','result','data','code','errorType','errorMessage']}
 if isinstance(x,list):return [clean(v) for v in x]
 if isinstance(x,str):return re.sub(r'https?://\S+','[URL redacted]',re.sub(r'[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+','[email]',x))[:1200]
 return x
resend={'status':'credential_unavailable','matching_emails':[]};key=auth.get('smtp_pass','')
if key.startswith('re_'):
 response=get('https://api.resend.com/emails?limit=100',{'Authorization':'Bearer '+key});resend={'status':response['status']}
 if response['status']==200:
  rows=response['body'].get('data',[]);resend.update(records_checked=len(rows),has_more=response['body'].get('has_more'),matching_emails=[{k:v for k,v in r.items() if k in ['id','created_at','last_event']} for r in rows if email in r.get('to',[])])
 else:resend['error']=clean(response['body'])
report={'at':datetime.now(timezone.utc).isoformat(),'state':state,'auth':{k:auth.get(k) for k in ['disable_signup','mailer_autoconfirm','smtp_host','rate_limit_email_sent']},'logs':{'status':logs['status'],'body':clean(logs['body'])},'resend':resend,'hostedWrites':False,'emailsSent':0}
(out/'eric-investigation.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
