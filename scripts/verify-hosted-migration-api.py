"""Read-only post-migration catalog and anonymous API boundary checks."""
import ast,json,urllib.request,urllib.error
from pathlib import Path
from datetime import datetime,timezone
ref='jmsntxwkaneluqgnzzim'
tree=ast.parse(Path('scripts/phase6-readonly-probe.py').read_text())
nodes=[n for n in tree.body if isinstance(n,(ast.Import,ast.ImportFrom,ast.ClassDef)) or isinstance(n,ast.FunctionDef) and n.name=='token']
scope={};exec(compile(ast.Module(body=nodes,type_ignores=[]),'<credential-helper>','exec'),scope)
headers={'Authorization':'Bearer '+scope['token']()}
def fetch(url,headers,query=None):
    req=urllib.request.Request(url,headers={**headers,'Content-Type':'application/json'},data=json.dumps({'query':query}).encode() if query else None,method='POST' if query else 'GET')
    try:
        with urllib.request.urlopen(req,timeout=30) as response:return response.status,json.load(response)
    except urllib.error.HTTPError as error:
        try: body=json.loads(error.read())
        except ValueError: body={}
        return error.code,{k:body[k] for k in ['code','message'] if k in body}
base=f'https://api.supabase.com/v1/projects/{ref}/'
sql="""select json_build_object('tables',(select json_agg(json_build_object('name',c.relname,'rls',c.relrowsecurity,'acl',c.relacl::text)) from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='familyconnect' and c.relkind='r'),'functions',(select json_agg(json_build_object('schema',n.nspname,'name',p.proname,'arguments',pg_get_function_identity_arguments(p.oid),'definer',p.prosecdef,'config',p.proconfig,'acl',p.proacl::text)) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='familyconnect' or (n.nspname='public' and p.proname like 'fc_%')),'storage_policies',(select json_agg(to_jsonb(p)) from pg_policies p where schemaname='storage')) as catalog"""
status,data=fetch(base+'database/query/read-only',headers,sql);assert status==201
live=data[0]['catalog'];expected=json.loads(Path('output/hosted-beta/final/rehearsal-catalog.json').read_text())
def norm(x):
    if isinstance(x,list):return sorted([norm(v) for v in x],key=lambda v:json.dumps(v,sort_keys=True))
    if isinstance(x,dict):return {k:sorted(v[1:-1].split(',')) if k=='acl' and isinstance(v,str) else norm(v) for k,v in sorted(x.items())}
    return x
checks={k+'_matches_rehearsal':norm(live[k])==norm(expected[k]) for k in expected}
status,keys=fetch(base+'api-keys',headers);assert status==200
key=next(k['api_key'] for k in keys if k['name']=='anon')
public={'apikey':key,'Authorization':'Bearer '+key}
requests=[]
for label,path,expected_status in [('legacy_table_denied','/rest/v1/families?select=id&limit=0',401),('snapshot_denied','/rest/v1/rpc/fc_snapshot',401),('invalid_invitation_safe','/rest/v1/rpc/fc_invitation_preview?token=fc-migration-readonly-invalid-token',200)]:
    code,body=fetch(f'https://{ref}.supabase.co'+path,public)
    passed=code==expected_status
    # The reviewed preview contract returns an empty JSON object for invalid tokens.
    if label=='invalid_invitation_safe':passed=passed and body == {}
    if label in ('legacy_table_denied','snapshot_denied'):passed=passed and body.get('code')=='42501'
    requests.append({'check':label,'status':code,'passed':passed,'errorCode':body.get('code') if isinstance(body,dict) else None})
    checks[label]=passed
report={'at':datetime.now(timezone.utc).isoformat(),'project':ref,'passed':all(checks.values()),'checks':checks,'catalogCounts':{k:len(v) for k,v in live.items()},'requests':requests,'hostedWrites':False,'authenticationEmailsSent':False}
Path('output/hosted-beta/20261127/migration-api-verification.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report,indent=2))
if not report['passed']:raise SystemExit(1)
