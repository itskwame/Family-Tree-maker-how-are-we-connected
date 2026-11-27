"""Read-only hosted checks and local build. Never deploys or sends email."""
import ast, base64, json, os, subprocess, urllib.request
from pathlib import Path
from datetime import datetime, timezone

REF = 'jmsntxwkaneluqgnzzim'
EMAIL = 'kwameowhite@gmail.com'
source = ast.parse(Path('scripts/phase6-readonly-probe.py').read_text())
nodes = [n for n in source.body if isinstance(n, (ast.Import, ast.ImportFrom, ast.ClassDef)) or isinstance(n, ast.FunctionDef) and n.name == 'token']
scope = {}
exec(compile(ast.Module(body=nodes, type_ignores=[]), '<credential-helper>', 'exec'), scope)
def get(path, query=None):
    req = urllib.request.Request('https://api.supabase.com/v1/projects/'+REF+'/'+path,
        data=json.dumps({'query':query}).encode() if query else None,
        headers={'Authorization':'Bearer '+scope['token'](), 'Content-Type':'application/json'})
    with urllib.request.urlopen(req, timeout=45) as r: return json.load(r)
rows = get('database/query/read-only', "select (select count(*) from auth.users) as total_accounts, count(*) as matched_accounts, bool_and(email_confirmed_at is not null) as confirmed from auth.users where lower(email)='kwameowhite@gmail.com'")
print(json.dumps({'accountMatch':rows[0]}))
assert rows[0]['total_accounts']==2, 'Unexpected account count'
auth = get('config/auth')
keys = get('api-keys')
key = next(k['api_key'] for k in keys if k['name']=='anon')
claims = json.loads(base64.urlsafe_b64decode(key.split('.')[1]+'==='))
assert claims['role']=='anon' and claims['ref']==REF
url = 'https://'+REF+'.supabase.co'
with urllib.request.urlopen(urllib.request.Request(url+'/auth/v1/settings', headers={'apikey':key}), timeout=30) as r: assert r.status==200
env = dict(os.environ, FAMILYCONNECT_RELEASE_TARGET='private-beta',VITE_FC_URL=url,VITE_FC_ANON_KEY=key,VITE_FC_MEDIA_URL='',VITE_FC_ALLOW_SIGNUP='false')
for name in ['FAMILYCONNECT_DEMO','VITE_FC_ENABLE_DEMO']:env.pop(name,None)
subprocess.run(['node','node_modules/vite/bin/vite.js','build','--config','vite.release.config.mjs'], env=env, check=True)
Path('dist-release/_headers').write_bytes(Path('deployment/personal-test/_headers').read_bytes())
report = {'checkedAt':datetime.now(timezone.utc).isoformat(),'approvedEmail':EMAIL,'accountMatch':rows[0], 'projectRef':REF,'publicKeyRoleAndProjectVerified':True,'publicAuthSettingsStatus':200,'auth':{k:auth.get(k) for k in ['site_url','uri_allow_list','disable_signup','mailer_autoconfirm','smtp_host','smtp_port','smtp_admin_email']},'deployed':False,'emailSent':False}
Path('output/hosted-beta/20261127/personal-release-preflight.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report,indent=2))
