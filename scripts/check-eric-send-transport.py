"""Read-only verification of corrected API transport and preservation after gateway rejection."""
import ast,json,os,urllib.request,urllib.error
from pathlib import Path
scope={}; tree=ast.parse(Path('scripts/phase6-readonly-probe.py').read_text());exec(compile(ast.Module(body=[n for n in tree.body if isinstance(n,(ast.Import,ast.ImportFrom,ast.ClassDef)) or isinstance(n,ast.FunctionDef) and n.name=='token'],type_ignores=[]),'<credentials>','exec'),scope)
ref='jmsntxwkaneluqgnzzim'; private=Path(os.environ['LOCALAPPDATA'])/'FamilyConnect/Recovery'/ref/'invitation-callback'
def get(url,key,body=None,apikey=False):
 headers={'Authorization':'Bearer '+key,'Content-Type':'application/json'}
 if apikey:headers['apikey']=key
 try:
  with urllib.request.urlopen(urllib.request.Request(url,headers=headers,data=json.dumps(body).encode() if body else None),timeout=45) as r:return r.status,json.load(r)
 except urllib.error.HTTPError as e:return e.code,json.loads(e.read())
def sql(q):
 status,data=get('https://api.supabase.com/v1/projects/'+ref+'/database/query/read-only',scope['token'](),{'query':q});assert status in [200,201];return data
status,keys=get('https://api.supabase.com/v1/projects/'+ref+'/api-keys',scope['token']());assert status==200; key=next(k['api_key'] for k in keys if k['name']=='service_role')
endpoint='https://'+ref+'.supabase.co/auth/v1/admin/users?page=1&per_page=1'
missing,reason=get(endpoint,key);corrected,_=get(endpoint,key,apikey=True)
assert missing==401 and corrected==200
before=json.loads((private/'eric-email-attempt.json').read_text())
assert sql("select id,email,created_at,email_confirmed_at,role,raw_app_meta_data from auth.users order by id")==before['originalAccounts']
for table,fp in before['familyFingerprints'].items():assert sql("select count(*) as n, md5(coalesce(string_agg(to_jsonb(t)::text, '' order by to_jsonb(t)::text),'')) as fingerprint from familyconnect."+table+" t")[0]==fp
assert sql("select count(*) as n from auth.users where lower(email)='ewhite1335@gmail.com'")[0]['n']==0
report={'missingApiKeyReadOnlyStatus':missing,'gatewayError':reason.get('message'),'correctedReadOnlyStatus':corrected,'accountCreated':False,'existingAccountsPreserved':True,'familyDataPreserved':True,'emailRequestRetried':False}
Path('output/invitation-policy/transport-check.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
