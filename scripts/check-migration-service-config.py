"""Fixed-project GET/read-only SQL pre/post configuration check. No hosted writes."""
import ast,json,os,sys,urllib.request
from pathlib import Path
from datetime import datetime,timezone
ref='jmsntxwkaneluqgnzzim'
stage=sys.argv[1] if len(sys.argv)>1 else 'pre'
assert stage in ('pre','post')
tree=ast.parse(Path('scripts/phase6-readonly-probe.py').read_text())
nodes=[n for n in tree.body if isinstance(n,(ast.Import,ast.ImportFrom,ast.ClassDef)) or isinstance(n,ast.FunctionDef) and n.name=='token']
scope={};exec(compile(ast.Module(body=nodes,type_ignores=[]),'<credential-helper>','exec'),scope)
headers={'Authorization':'Bearer '+scope['token']()}
def call(url,query=None):
    req=urllib.request.Request(url,headers={**headers,'Content-Type':'application/json'},data=json.dumps({'query':query}).encode() if query else None,method='POST' if query else 'GET')
    with urllib.request.urlopen(req,timeout=30) as response:return json.load(response)
base=f'https://api.supabase.com/v1/projects/{ref}/'
vault=Path(os.environ['LOCALAPPDATA'])/'FamilyConnect/Recovery'/ref
capture=vault/'capture-2026-11-27T15-24-42-972Z'
project=call('https://api.supabase.com/v1/projects/'+ref)
auth=call(base+'config/auth');api=call(base+'postgrest');functions=call(base+'functions')
old_auth=json.loads((capture/'settings-auth.json').read_text());old_api=json.loads((capture/'settings-api.json').read_text())
auth_keys=['site_url','uri_allow_list','smtp_host','smtp_port','smtp_admin_email','smtp_sender_name','smtp_user','smtp_max_frequency','rate_limit_email_sent','disable_signup','mailer_autoconfirm','security_captcha_enabled']
auth_keys += [k for k in old_auth if k.startswith('mailer_templates_')]
api_keys=['db_schema','db_extra_search_path','max_rows']
runtime=call(base+'database/query/read-only',"select jsonb_object_agg(name,setting) as settings from pg_settings where name in ('shared_preload_libraries','session_preload_libraries','supautils.privileged_role','supautils.superuser','supautils.policy_grants','supautils.drop_trigger_grants','supautils.version')")[0]['settings']
expected_runtime=json.loads((capture/'settings-runtime-permissions.json').read_text())
with urllib.request.urlopen('https://status.supabase.com/api/v2/status.json',timeout=30) as r:health=json.load(r)['status']
checks={'target_id_matches':project['id']==ref,'project_healthy':project['status']=='ACTIVE_HEALTHY','provider_operational':health['indicator']=='none','auth_configuration_unchanged':all(auth.get(k)==old_auth.get(k) for k in auth_keys),'api_configuration_unchanged':all(api.get(k)==old_api.get(k) for k in api_keys),'runtime_permissions_unchanged':runtime==expected_runtime,'no_deployed_edge_functions':functions==[],'smtp_password_still_configured':bool(auth.get('smtp_pass')),'family_schema_not_directly_exposed':'familyconnect' not in api['db_schema']}
report={'at':datetime.now(timezone.utc).isoformat(),'stage':stage,'project':ref,'passed':all(checks.values()),'checks':checks,'siteUrl':auth.get('site_url'),'redirectAllowlist':auth.get('uri_allow_list'),'emailConfirmationRequired':auth.get('mailer_autoconfirm') is False,'exposedSchemas':api.get('db_schema'),'hostedWrites':False}
Path(f'output/hosted-beta/20261127/migration-services-{stage}.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report,indent=2))
if not report['passed']:raise SystemExit(1)
