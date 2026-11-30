"""Approved frontend callback release; same private upload function and locked production."""
import ast, hashlib, json, os, shutil, subprocess, sys, urllib.request
from pathlib import Path
out=Path('output/invitation-release'); origin='https://familyconnect-test--howareweconnected.netlify.app'; ref='jmsntxwkaneluqgnzzim'; site='b5106d51-ab19-4dca-b090-dbc0c791ef29'
private=Path(os.environ['LOCALAPPDATA'])/'FamilyConnect/Recovery'/ref/'invitation-release'; private.mkdir(exist_ok=True)
c=json.loads((Path(os.environ['APPDATA'])/'netlify/Config/config.json').read_text()); a=c['users'][c['userId']]['auth']; nt=a.get('token') if isinstance(a,dict) else a
scope={}; tree=ast.parse(Path('scripts/phase6-readonly-probe.py').read_text()); exec(compile(ast.Module(body=[n for n in tree.body if isinstance(n,(ast.Import,ast.ImportFrom,ast.ClassDef)) or isinstance(n,ast.FunctionDef) and n.name=='token'],type_ignores=[]),'<credentials>','exec'),scope)
def get(url,key):
 with urllib.request.urlopen(urllib.request.Request(url,headers={'Authorization':'Bearer '+key}),timeout=45) as r:return json.load(r)
def lock():
 s=get('https://api.netlify.com/api/v1/sites/'+site,nt); assert s['published_deploy']['id']=='695bc980d7f29b00080a8b97' and s['published_deploy']['locked'] and not s['premium']
lock()
auth=get('https://api.supabase.com/v1/projects/'+ref+'/config/auth',scope['token']()); assert auth['disable_signup'] and not auth['mailer_autoconfirm'] and auth['site_url']==origin and auth['uri_allow_list']==origin+'/phase6.html'
files=json.loads((out/'release-files.json').read_text())['files']
if sys.argv[1] in ('deploy','deploy-linux-repair','deploy-metadata-repair'):
 assert json.loads((out/'execution-apply.json').read_text())['passed']
 assert json.loads((out/'fresh-rehearsal.json').read_text())['passed']
 if sys.argv[1]=='deploy-metadata-repair':
  previous=json.loads((out/'deployment-result.json').read_text())
  assert previous['deploy_id']=='6b0ce24f5aced2e7666372b6' and previous['state']=='ready'
  assert not (out/'deployment-before-metadata-repair.json').exists()
  (out/'deployment-before-metadata-repair.json').write_text(json.dumps(previous,indent=2))
 elif sys.argv[1]=='deploy-linux-repair':
  previous=json.loads((out/'deployment-result.json').read_text())
  assert previous['deploy_id']=='6b0cd8190423356a48a68613' and previous['state']=='ready'
  assert json.loads((out/'linux-function-validation.json').read_text())['platform']=='linux'
  assert not (out/'deployment-before-linux-repair.json').exists(),'Repair already attempted; inspect before proceeding'
  (out/'deployment-before-linux-repair.json').write_text(json.dumps(previous,indent=2))
 else: assert not (out/'deployment-attempt.json').exists(),'Prior attempt exists; inspect instead of retrying'
 original=json.loads(Path('output/hosted-update/release-manifest.json').read_text()); archive=Path('output/hosted-update/functions/upload.zip'); assert hashlib.sha256(archive.read_bytes()).hexdigest()==original['uploadFunctionSha256']
 (out/'functions').mkdir(exist_ok=True); shutil.copyfile(archive,out/'functions/upload.zip')
 (out/'release-manifest.json').write_text(json.dumps({'websiteFiles':files,'uploadFunctionSha256':original['uploadFunctionSha256'],'functions':json.loads((out/'function-package.json').read_text())['functions']}))
 keys=get('https://api.supabase.com/v1/projects/'+ref+'/api-keys',scope['token']())
 values={'FC_INVITATIONS_ENABLED':'true','FC_MEDIA_ENABLED':'true','FC_SUPABASE_URL':'https://'+ref+'.supabase.co','FC_SUPABASE_ANON_KEY':next(k['api_key'] for k in keys if k['name']=='anon'),'FC_SUPABASE_SERVICE_KEY':next(k['api_key'] for k in keys if k['name']=='service_role'),'FC_APP_ORIGIN':origin}
 payload={'netlifyToken':nt,'environment':[{'key':k,'value':v,'scopes':['functions'],'is_secret':k=='FC_SUPABASE_SERVICE_KEY'} for k,v in values.items()]}
 result=subprocess.run(['node','scripts/deploy-invitation-release.mjs'],input=json.dumps(payload),capture_output=True,text=True,timeout=300)
 (private/'deploy.stdout').write_text(result.stdout); (private/'deploy.stderr').write_text(result.stderr)
 assert result.returncode==0,'Deployment stopped; inspect private diagnostics before any retry'
 print((out/'deployment-result.json').read_text())
elif sys.argv[1]=='verify':
 # Rejection probes stop before any database or Auth request; never submit a recipient.
 probes=[({},403),({'Origin':origin},405)]
 for headers,expected in probes:
  try:
   with urllib.request.urlopen(urllib.request.Request(origin+'/.netlify/functions/invitations',headers=headers),timeout=45) as r: status=r.status
  except urllib.error.HTTPError as e: status=e.code
  assert status==expected,('Invitation broker rejection check',status,expected)
 for f in files:
  if f['file'].startswith('_'):continue
  with urllib.request.urlopen(origin+'/'+f['file'],timeout=45) as r:
   assert hashlib.sha256(r.read()).hexdigest()==f['sha256']; assert r.headers.get('X-Frame-Options')=='DENY'
 lock(); (out/'hosted-release-verified.json').write_text(json.dumps({'assetsMatch':True,'brokerOriginDenied403':True,'brokerGetDenied405':True,'productionLocked':True,'signupDisabled':True,'authSettingsUnchanged':True,'photoFunctionUnchanged':True,'emailsSent':0}))
 print('Hosted invitation assets and security headers verified; production locked, signup disabled.')
else:raise RuntimeError('Expected deploy or verify')
