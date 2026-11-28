"""Exact approved draft deployment. Never changes Auth, users, email or publishing lock."""
import ast,json,os,sys,hashlib,urllib.request,urllib.error,subprocess
from pathlib import Path
from datetime import datetime,timezone
OUT=Path('output/hosted-update');REF='jmsntxwkaneluqgnzzim';SITE='b5106d51-ab19-4dca-b090-dbc0c791ef29';ACCOUNT='6827bffe56b200c62e2ab615';ORIGIN='https://familyconnect-test--howareweconnected.netlify.app'
vault=Path(os.environ['LOCALAPPDATA'])/'FamilyConnect/Recovery'/REF
private=vault/'growth-deployment';private.mkdir(exist_ok=True)
manifest=json.loads((OUT/'release-manifest.json').read_text())
assert manifest['migrationTransactionSha256']=='e40bd45c81395e283a3dfa8aacdce835c7a112ae37a5b6aea3394fb06da1f47c'
for f in manifest['websiteFiles']:assert hashlib.sha256((Path('dist-hosted-update')/f['file']).read_bytes()).hexdigest()==f['sha256']
assert hashlib.sha256((OUT/'functions/upload.zip').read_bytes()).hexdigest()==manifest['uploadFunctionSha256']
assert sorted(p.name for p in (OUT/'functions').iterdir())==['upload.zip']
c=json.loads((Path(os.environ['APPDATA'])/'netlify/Config/config.json').read_text());a=c['users'][c['userId']]['auth'];nt=a.get('token') if isinstance(a,dict) else a
scope={};t=ast.parse(Path('scripts/phase6-readonly-probe.py').read_text());exec(compile(ast.Module(body=[n for n in t.body if isinstance(n,(ast.Import,ast.ImportFrom,ast.ClassDef)) or isinstance(n,ast.FunctionDef) and n.name=='token'],type_ignores=[]),'<credentials>','exec'),scope)
def req(url,token,method='GET',body=None):
 try:
  with urllib.request.urlopen(urllib.request.Request(url,method=method,data=json.dumps(body).encode() if body is not None else None,headers={'Authorization':'Bearer '+token,'Content-Type':'application/json'}),timeout=60) as r:
   data=r.read();return json.loads(data) if data else None
 except urllib.error.HTTPError as e:
  (private/'provider-error.json').write_bytes(e.read());raise RuntimeError('Provider HTTP '+str(e.code)+'; details retained privately') from None
def net(path,method='GET',body=None):return req('https://api.netlify.com/api/v1'+path,nt,method,body)
def mg(path):return req('https://api.supabase.com/v1/projects/'+REF+'/'+path,scope['token']())
def lock():
 s=net('/sites/'+SITE);assert s['published_deploy']['id']=='695bc980d7f29b00080a8b97' and s['published_deploy']['locked'] is True and s['premium'] is False;return s
stage=sys.argv[1];lock()
if stage=='configure':
 assert json.loads((OUT/'execution-apply.json').read_text())['passed']
 auth=mg('config/auth');assert auth['disable_signup'] and auth['site_url']==ORIGIN and auth['uri_allow_list']==ORIGIN+'/phase6.html'
 keys=mg('api-keys');anon=next(k['api_key'] for k in keys if k['name']=='anon');service=next(k['api_key'] for k in keys if k['name']=='service_role')
 values={'FC_MEDIA_ENABLED':'true','FC_SUPABASE_URL':'https://'+REF+'.supabase.co','FC_SUPABASE_ANON_KEY':anon,'FC_SUPABASE_SERVICE_KEY':service,'FC_APP_ORIGIN':ORIGIN}
 endpoint='/accounts/'+ACCOUNT+'/env?site_id='+SITE
 existing=net(endpoint);target=[e for e in existing if e['key'] in values]
 assert not target,'Function variables already exist; inspect rather than overwrite'
 (private/'environment-before.json').write_text(json.dumps(existing))
 body=[{'key':k,'scopes':['functions'],'values':[{'context':'deploy-preview','value':v}],'is_secret':k=='FC_SUPABASE_SERVICE_KEY'} for k,v in values.items()]
 net(endpoint,'POST',body)
 after=net(endpoint);checks=[]
 for k in values:
  item=next(e for e in after if e['key']==k);assert item['scopes']==['functions'];assert len(item['values'])==1 and item['values'][0]['context']=='deploy-preview';checks.append({'key':k,'scope':'functions','context':'deploy-preview','present':True})
 lock();(OUT/'function-configuration.json').write_text(json.dumps({'configuredAt':datetime.now(timezone.utc).isoformat(),'checks':checks,'productionUnchanged':True,'authChanged':False,'emailsSent':0},indent=2));print('Configured function-only preview environment; production lock and Auth unchanged.')
elif stage=='deploy-scoped':
 assert json.loads((OUT/'execution-apply.json').read_text())['passed']
 assert not (OUT/'deployment-attempt.json').exists(),'Inspect previous deployment attempt before retry'
 assert not [e for e in net('/accounts/'+ACCOUNT+'/env?site_id='+SITE) if e['key'].startswith('FC_')], 'Unexpected site-wide function settings'
 keys=mg('api-keys');values={'FC_MEDIA_ENABLED':'true','FC_SUPABASE_URL':'https://'+REF+'.supabase.co','FC_SUPABASE_ANON_KEY':next(k['api_key'] for k in keys if k['name']=='anon'),'FC_SUPABASE_SERVICE_KEY':next(k['api_key'] for k in keys if k['name']=='service_role'),'FC_APP_ORIGIN':ORIGIN}
 payload={'netlifyToken':nt,'environment':[{'key':k,'value':v,'scopes':['functions'],'is_secret':k=='FC_SUPABASE_SERVICE_KEY'} for k,v in values.items()]}
 result=subprocess.run(['node','scripts/deploy-growth-scoped.mjs'],input=json.dumps(payload),capture_output=True,text=True,timeout=300)
 (private/'scoped-deploy.stdout').write_text(result.stdout);(private/'scoped-deploy.stderr').write_text(result.stderr)
 print(result.stdout)
 if result.returncode:
  if (OUT/'deployment-failure.json').exists():print((OUT/'deployment-failure.json').read_text())
  raise RuntimeError('Scoped draft deployment stopped; inspect sanitized failure')
elif stage=='deploy':
 assert (OUT/'function-configuration.json').exists();assert not (private/'deploy-attempt.json').exists(),'Deployment already attempted; inspect before retry'
 (private/'deploy-attempt.json').write_text(json.dumps({'at':datetime.now(timezone.utc).isoformat()}))
 cli=Path(os.environ['LOCALAPPDATA'])/'npm-cache/_npx/da5c1b6ea715e8b4/node_modules/netlify-cli/bin/run.js';assert cli.exists()
 command=['node',str(cli),'deploy','--site',SITE,'--alias','familyconnect-test','--dir','dist-hosted-update','--functions',str(OUT/'functions'),'--no-build','--context','deploy-preview','--json']
 r=subprocess.run(command,capture_output=True,text=True,timeout=300)
 (private/'deploy.stdout').write_text(r.stdout);(private/'deploy.stderr').write_text(r.stderr)
 if r.returncode:raise RuntimeError('Draft deployment failed; inspect private diagnostics, do not blindly retry')
 result=json.loads(r.stdout);safe={k:v for k,v in result.items() if k in ['deploy_id','deploy_url','deploy_ssl_url','site_id','url','logs','function_logs','deploy_time']};lock();(OUT/'deployment-result.json').write_text(json.dumps(safe,indent=2));print(json.dumps(safe))
elif stage=='verify':
 for f in manifest['websiteFiles']:
  if f['file'].startswith('_'):continue
  with urllib.request.urlopen(ORIGIN+'/'+f['file'],timeout=60) as r:assert hashlib.sha256(r.read()).hexdigest()==f['sha256'];assert r.headers.get('X-Frame-Options')=='DENY'
 lock();print('Hosted assets match approved manifest; security headers and production lock verified.')
else:raise RuntimeError('Unknown stage')
