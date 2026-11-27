"""Read-only configuration/privilege and REST routing checks, fixed project only."""
import ast, json, urllib.request, urllib.error
from pathlib import Path
from datetime import datetime, timezone
ref='jmsntxwkaneluqgnzzim'
tree=ast.parse(Path('scripts/phase6-readonly-probe.py').read_text())
nodes=[n for n in tree.body if isinstance(n,(ast.Import,ast.ImportFrom,ast.ClassDef)) or isinstance(n,ast.FunctionDef) and n.name=='token']
scope={};exec(compile(ast.Module(body=nodes,type_ignores=[]),'<credential-helper>','exec'),scope)
def call(url, headers, query=None):
    request=urllib.request.Request(url,headers={**headers,'Content-Type':'application/json'},data=json.dumps({'query':query}).encode() if query else None,method='POST' if query else 'GET')
    try:
        with urllib.request.urlopen(request,timeout=30) as response:return response.status,json.load(response)
    except urllib.error.HTTPError as error:
        try: body=json.loads(error.read())
        except ValueError: body={}
        return error.code,{k:body[k] for k in ['message','code'] if k in body}
base=f'https://api.supabase.com/v1/projects/{ref}/'
headers={'Authorization':'Bearer '+scope['token']()}
status,keys=call(base+'api-keys',headers)
assert status==200
result={'checkedAt':datetime.now(timezone.utc).isoformat(),'project':ref,'scope':'GET and read-only SQL only','rest':[]}
for role in ['anon','service_role']:
    key=next(k['api_key'] for k in keys if k['name']==role)
    paths=['/rest/v1/'] if role=='service_role' else ['/rest/v1/','/rest/v1/families?select=id&limit=0','/auth/v1/settings']
    for path in paths:
        code,body=call(f'https://{ref}.supabase.co'+path,{'apikey':key,'Authorization':'Bearer '+key})
        record={'role':role,'path':path,'status':code}
        if code>=400: record['error']=body
        elif path=='/rest/v1/':record['is_openapi']=bool(body.get('swagger') or body.get('openapi'))
        result['rest'].append(record)
query="""select jsonb_build_object('readonly',current_setting('transaction_read_only'),
 'tables',(select jsonb_agg(jsonb_build_object('schema',n.nspname,'table',c.relname,'lock_allowed',has_table_privilege('postgres',c.oid,'UPDATE,DELETE,TRUNCATE,MAINTAIN')) order by n.nspname,c.relname) from pg_class c join pg_namespace n on n.oid=c.relnamespace where c.relkind in ('r','p') and n.nspname in ('auth','storage','public')),
 'cron_present',exists(select 1 from pg_extension where extname='pg_cron'),
 'pg_net_present',exists(select 1 from pg_extension where extname='pg_net'),
 'project_ref',current_setting('app.settings.project_ref',true),
 'runtime_permissions',(select jsonb_object_agg(name,setting) from pg_settings where name in ('shared_preload_libraries','session_preload_libraries','supautils.privileged_role','supautils.superuser','supautils.policy_grants','supautils.drop_trigger_grants','supautils.version'))
) as readiness"""
status,data=call(base+'database/query/read-only',headers,query)
result['database']={'status':status,'result':data}
out=Path('output/hosted-beta/20261127/cutover-readiness.json');out.write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps(result,indent=2))
assert status==201 and data[0]['readiness']['readonly']=='on'
