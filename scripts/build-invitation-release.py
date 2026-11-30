"""Read-only key lookup and local candidate build; no deployment or email."""
import ast, json, os, subprocess, urllib.request, hashlib
from pathlib import Path
approved=json.loads(Path('output/invitation-policy/local/approval-manifest.json').read_text())
for entry in approved['files']:
 assert hashlib.sha256(Path(entry['file']).read_bytes()).hexdigest()==entry['sha256'],'Approved source changed; prepare a separate UX review release instead of overwriting the frozen invitation release'
source=ast.parse(Path('scripts/phase6-readonly-probe.py').read_text())
scope={}
exec(compile(ast.Module(body=[n for n in source.body if isinstance(n,(ast.Import,ast.ImportFrom,ast.ClassDef)) or isinstance(n,ast.FunctionDef) and n.name=='token'],type_ignores=[]),'<credential-helper>','exec'),scope)
ref='jmsntxwkaneluqgnzzim'
req=urllib.request.Request('https://api.supabase.com/v1/projects/'+ref+'/api-keys',headers={'Authorization':'Bearer '+scope['token']()})
with urllib.request.urlopen(req,timeout=30) as r: keys=json.load(r)
key=next(k['api_key'] for k in keys if k['name']=='anon')
env=dict(os.environ,FAMILYCONNECT_RELEASE_TARGET='private-beta',FAMILYCONNECT_RELEASE_OUTPUT='dist-invitation-release',VITE_FC_URL='https://'+ref+'.supabase.co',VITE_FC_ANON_KEY=key,VITE_FC_MEDIA_URL='https://familyconnect-test--howareweconnected.netlify.app',VITE_FC_ALLOW_SIGNUP='false')
for n in ['FAMILYCONNECT_DEMO','VITE_FC_ENABLE_DEMO']:env.pop(n,None)
subprocess.run(['node','node_modules/vite/bin/vite.js','build','--config','vite.release.config.mjs'],env=env,check=True)
dest=Path('dist-invitation-release')
(dest/'_headers').write_bytes(Path('deployment/personal-test/_headers').read_bytes())
(dest/'_redirects').write_text('/upload /.netlify/functions/upload 200\n/* /index.html 200\n')
files=[{'file':str(p.relative_to(dest)).replace('\\','/'),'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'bytes':p.stat().st_size} for p in sorted(dest.rglob('*')) if p.is_file()]
Path('output/invitation-release/release-files.json').write_text(json.dumps({'files':files,'deployed':False,'mediaRuntimeActivationRequiresApproval':True},indent=2))
print('Candidate built separately; existing dist-release preserved. No deployment.')
