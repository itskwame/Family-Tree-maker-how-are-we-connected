"""GET-only Netlify audit; redact all environment values and credentials."""
import json, os, urllib.request, urllib.error, base64
from pathlib import Path
from datetime import datetime, timezone
c=json.loads((Path(os.environ['APPDATA'])/'netlify/Config/config.json').read_text())
a=c['users'][c['userId']]['auth']
token=a.get('token') if isinstance(a,dict) else a
def get(path):
    with urllib.request.urlopen(urllib.request.Request('https://api.netlify.com/api/v1'+path,headers={'Authorization':'Bearer '+token}),timeout=45) as r:return json.load(r)
sites=get('/sites');site=next(s for s in sites if s['name']=='howareweconnected')
report={'checkedAt':datetime.now(timezone.utc).isoformat(),'site':{k:site.get(k) for k in ['id','name','url','ssl_url','custom_domain','account_id','account_slug','plan','premium','published_deploy','build_settings']}}
# Nested objects can contain build environment values; allowlist only safe fields.
report['site']['build_settings']={k:site.get('build_settings',{}).get(k) for k in ['cmd','dir','stop_builds','repo_url']}
pd=site.get('published_deploy') or {}
report['site']['published_deploy']={k:pd.get(k) for k in ['id','locked','state','published_at']}
report['site']['lock_fields']={k:v for k,v in site.items() if 'lock' in k and isinstance(v,(str,bool,int,type(None)))}
env=get('/accounts/'+site['account_id']+'/env?site_id='+site['id'])
public=next(v['value'] for e in env if e['key']=='VITE_FC_ANON_KEY' for v in e['values'] if v['context']=='all')
with urllib.request.urlopen(urllib.request.Request('https://jmsntxwkaneluqgnzzim.supabase.co/auth/v1/settings',headers={'apikey':public}),timeout=30) as r:
    report['familyConnectPublicKeyAcceptedByIntendedProject']=r.status==200
report['environment']=[]
for item in env:
    entry={'key':item['key'],'scopes':item.get('scopes'),'values':[]}
    for value in item.get('values',[]):
        v=value.get('value','');row={'context':value.get('context'),'context_parameter':value.get('context_parameter'),'present':bool(v)}
        if 'URL' in item['key']:row['matchesSupabase']=v=='https://jmsntxwkaneluqgnzzim.supabase.co'
        if 'KEY' in item['key']:
            try:
                claims=json.loads(base64.urlsafe_b64decode(v.split('.')[1]+'==='));row.update(role=claims.get('role'),projectMatches=claims.get('ref')=='jmsntxwkaneluqgnzzim')
            except Exception:row['publishableFormat']=v.startswith('sb_publishable_')
        entry['values'].append(row)
    report['environment'].append(entry)
Path('output/hosted-beta/20261127/netlify-personal-preflight.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report,indent=2))
