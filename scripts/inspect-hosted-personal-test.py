"""Read-only fixed-project preflight. Never sends mail or changes hosted state.

Credentials remain in memory; only allowlisted configuration and aggregate
comparison results are written. Existing recovery artifacts are read, never edited.
"""
import ast, base64, hashlib, json, os, re, urllib.request, urllib.error
from pathlib import Path
from datetime import datetime, timezone

REF = 'jmsntxwkaneluqgnzzim'
OUT = Path('output/hosted-beta/20261127')
OUT.mkdir(parents=True, exist_ok=True)
source = ast.parse(Path('scripts/phase6-readonly-probe.py').read_text())
nodes = [n for n in source.body if isinstance(n, (ast.Import, ast.ImportFrom, ast.ClassDef)) or isinstance(n, ast.FunctionDef) and n.name == 'token']
scope = {}
exec(compile(ast.Module(body=nodes, type_ignores=[]), '<credential-helper>', 'exec'), scope)
headers = {'Authorization': 'Bearer ' + scope['token']()}

def request(url, headers=None, query=None):
    data = json.dumps({'query': query}).encode() if query else None
    req = urllib.request.Request(url, data=data, headers={**(headers or {}), 'Content-Type': 'application/json'}, method='POST' if query else 'GET')
    try:
        with urllib.request.urlopen(req, timeout=45) as response:
            body = response.read()
            try: body = json.loads(body)
            except ValueError: body = body.decode('utf8', 'replace')
            return response.status, body
    except urllib.error.HTTPError as e:
        try:
            error = json.loads(e.read())
            return e.code, {k: error[k] for k in ['code', 'message'] if k in error}
        except ValueError: return e.code, None
    except urllib.error.URLError: return 0, None

def management(path, query=None):
    return request('https://api.supabase.com/v1/projects/' + REF + '/' + path, headers, query)

report = {'checkedAt': datetime.now(timezone.utc).isoformat(), 'projectRef': REF, 'scope': 'GET and read-only SQL; no emails, migration, deployment or hosted writes'}
status, auth = management('config/auth')
report['auth'] = {'status': status}
if isinstance(auth, dict):
    keys = ['site_url', 'uri_allow_list', 'smtp_host', 'smtp_port', 'smtp_admin_email', 'smtp_sender_name', 'smtp_max_frequency', 'rate_limit_email_sent', 'disable_signup', 'mailer_autoconfirm', 'security_captcha_enabled']
    report['auth'].update({k: auth.get(k) for k in keys})
    report['auth']['smtp_user_is_resend'] = auth.get('smtp_user') == 'resend'
    report['auth']['smtp_password_field_present'] = bool(auth.get('smtp_pass'))
    report['auth']['email_templates'] = {k: {'uses_confirmation_url': '{{ .ConfirmationURL }}' in str(v), 'uses_site_url': '.SiteURL' in str(v), 'uses_redirect_to': '.RedirectTo' in str(v)} for k, v in auth.items() if k.startswith('mailer_templates_') and isinstance(v, str)}
status, api = management('postgrest')
report['api'] = {'status': status, **({k: api.get(k) for k in ['db_schema', 'db_extra_search_path', 'max_rows']} if isinstance(api, dict) else {})}
status, project = request('https://api.supabase.com/v1/projects/' + REF, headers)
report['project'] = {'statusCode': status, **({k: project.get(k) for k in ['id', 'name', 'region', 'status']} if isinstance(project, dict) else {})}
status, keys = management('api-keys')
public_key = next((k.get('api_key') for k in keys if k.get('name') == 'anon'), None) if isinstance(keys, list) else None
report['connection'] = {'url': f'https://{REF}.supabase.co', 'public_key_available': bool(public_key)}
if public_key:
    claims = json.loads(base64.urlsafe_b64decode(public_key.split('.')[1] + '==='))
    report['connection']['key_role'] = claims.get('role')
    report['connection']['key_project_matches'] = claims.get('ref') == REF
    report['connection']['key_expires_at'] = claims.get('exp')
    for label, path in [('auth_settings', '/auth/v1/settings'), ('rest_root', '/rest/v1/'), ('legacy_read', '/rest/v1/families?select=id&limit=0')]:
        code, body = request(f'https://{REF}.supabase.co' + path, {'apikey': public_key, 'Authorization': 'Bearer ' + public_key})
        report['connection'][label + '_status'] = code
        if code >= 400: report['connection'][label + '_error'] = body
        if label == 'rest_root' and isinstance(body, dict):
            report['connection']['rpc_paths'] = sorted(k for k in body.get('paths', {}) if '/rpc/fc_' in k)
    code, body = request(f'https://{REF}.supabase.co/rest/v1/?preflight=20261127', {'apikey': public_key, 'Authorization': 'Bearer ' + public_key, 'Cache-Control': 'no-cache'})
    report['connection']['rest_root_uncached_status'] = code
    if code >= 400: report['connection']['rest_root_uncached_error'] = body

vault = Path(os.environ['LOCALAPPDATA']) / 'FamilyConnect' / 'Recovery' / REF
run = Path(json.loads((vault / 'latest-capture.json').read_text())['runDir'])
assert run.resolve().is_relative_to(vault.resolve())
verification = json.loads((run / 'recovery-verification.json').read_text())
report['recovery'] = {'capture': run.name, 'passed': verification['passed'], 'tables': verification['tables'], 'checks': len(verification['checks'])}
sealed = json.loads((run / 'recovery-package-sha256.json').read_text())
report['recovery']['sealed_files'] = len(sealed)
report['recovery']['all_sealed_hashes_match'] = all(hashlib.sha256((run / file).read_bytes()).hexdigest() == expected for file, expected in sealed.items())
baseline = json.loads((run / 'inventory-after.json').read_text())
query = """SELECT jsonb_build_object(
 'accounts',(select count(*) from auth.users),
 'identities',(select count(*) from auth.identities),
 'confirmed_accounts',(select count(*) from auth.users where email_confirmed_at is not null),
 'auth_fingerprint',(select md5(coalesce((select jsonb_agg(to_jsonb(u) order by id)::text from auth.users u),'')||coalesce((select jsonb_agg(to_jsonb(i) order by id)::text from auth.identities i),''))),
 'families',(select count(*) from public.families),
 'family_memberships',(select count(*) from public.family_memberships),
 'invites',(select count(*) from public.invites),
 'storage_buckets',(select count(*) from storage.buckets),
 'storage_objects',(select count(*) from storage.objects),
 'familyconnect_schema_exists',exists(select 1 from pg_namespace where nspname='familyconnect'),
 'migration_ledger_exists',to_regclass('familyconnect_migrations.ledger') is not null,
 'readonly',current_setting('transaction_read_only')
) as preflight"""
status, data = management('database/query/read-only', query)
report['database'] = {'status': status}
if isinstance(data, list) and data:
    values = data[0]['preflight']
    values['whole_auth_rows_match_verified_backup'] = values.pop('auth_fingerprint') == baseline['auth_fingerprint']
    report['database'].update(values)

inventory_sql = Path('scripts/hosted-recovery-inventory.sql').read_text()
status, inventory = management('database/query/read-only', inventory_sql)
report['catalog_comparison'] = {'status': status}
if isinstance(inventory, list) and inventory and isinstance(inventory[0], dict):
    live = next(iter(inventory[0].values()))
    if isinstance(live, dict):
        def normalize(value):
            if isinstance(value, list): return sorted([normalize(x) for x in value], key=lambda x: json.dumps(x, sort_keys=True))
            if isinstance(value, dict): return {k: normalize(v) for k, v in sorted(value.items()) if k != 'oid'}
            return value
        fields = ['schemas', 'constraints', 'indexes', 'triggers', 'tables', 'columns', 'policies', 'functions', 'default_grants', 'extensions', 'publication_tables']
        report['catalog_comparison']['matches_backup'] = {k: normalize(live.get(k)) == normalize(baseline.get(k)) for k in fields}
        before_indexes = {(x['schemaname'], x['indexname']): x for x in baseline.get('indexes', [])}
        after_indexes = {(x['schemaname'], x['indexname']): x for x in live.get('indexes', [])}
        report['catalog_comparison']['index_differences'] = [{'before': before_indexes.get(k), 'after': after_indexes.get(k)} for k in before_indexes.keys() | after_indexes.keys() if before_indexes.get(k) != after_indexes.get(k)]

report['local_env'] = []
for file in ['.env', '.env.phase6.local']:
    values = {}
    for line in Path(file).read_text().splitlines():
        if '=' in line and not line.lstrip().startswith('#'):
            k, v = line.split('=', 1)
            if k.strip() in ['VITE_FC_URL', 'VITE_SUPABASE_URL']: values[k.strip()] = v.strip().strip('\"\'')
    report['local_env'].append({'file': file, 'urls': values})

(OUT / 'live-preflight.json').write_text(json.dumps(report, indent=2) + '\n')
print(json.dumps(report, indent=2))
if not public_key or report['database'].get('readonly') != 'on': raise SystemExit(1)
