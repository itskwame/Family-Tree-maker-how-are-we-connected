"""Read-only checks. Original URL is read without echo and is never persisted."""
import ast, getpass, hashlib, json, urllib.request, urllib.parse
from pathlib import Path
from datetime import datetime, timezone

scope = {}
tree = ast.parse(Path('scripts/phase6-readonly-probe.py').read_text())
exec(compile(ast.Module(body=[n for n in tree.body if isinstance(n, (ast.Import, ast.ImportFrom, ast.ClassDef)) or isinstance(n, ast.FunctionDef) and n.name == 'token'], type_ignores=[]), '<credentials>', 'exec'), scope)
ref = 'jmsntxwkaneluqgnzzim'
def api(path, query=None):
    req = urllib.request.Request('https://api.supabase.com/v1/projects/'+ref+'/'+path, data=json.dumps({'query':query}).encode() if query else None, headers={'Authorization':'Bearer '+scope['token'](), 'Content-Type':'application/json'})
    with urllib.request.urlopen(req, timeout=45) as response:
        return json.load(response)

url = urllib.parse.urlsplit(getpass.getpass('Original invitation URL (hidden): '))
assert url.scheme == 'https' and url.netloc == 'familyconnect-test--howareweconnected.netlify.app' and url.path == '/phase6.html' and not url.query
parts = urllib.parse.parse_qs(url.fragment)
assert set(parts) == {'invite'} and len(parts['invite']) == 1
token = parts['invite'][0]
assert len(token) == 64 and all(c in '0123456789abcdef' for c in token)
digest = hashlib.sha256(token.encode()).hexdigest()
query = """select jsonb_build_object(
 'accounts',(select count(*) from auth.users),
 'eric_accounts',(select count(*) from auth.users where lower(email)='ewhite1335@gmail.com'),
 'original_invitation_valid',exists(select 1 from familyconnect.invitations where id='f1a9deac-7c96-4aac-8edd-0c20f7f76720' and target_id='2de48fd9-1980-450b-8318-43e811a80d14' and lower(recipient_email)='ewhite1335@gmail.com' and token_hash='%s' and revoked_at is null and consumed_at is null and expires_at>now()),
 'existing_unclaimed_adult',exists(select 1 from familyconnect.people p where p.id='2de48fd9-1980-450b-8318-43e811a80d14' and p.age_class='adult' and not exists(select 1 from familyconnect.person_accounts a where a.person_id=p.id)),
 'approval_pending',exists(select 1 from familyconnect.invitations where id='f1a9deac-7c96-4aac-8edd-0c20f7f76720' and approved_by is null)
) as result""" % digest
state = api('database/query/read-only',query)[0]['result']
config = api('config/auth')
report = {'at':datetime.now(timezone.utc).isoformat(), 'state':state, 'auth':{k:config.get(k) for k in ['disable_signup','site_url','uri_allow_list','mailer_autoconfirm']}, 'hostedWrites':False,'emailsSent':0}
folder = Path('output/invitation-policy'); folder.mkdir(exist_ok=True)
(folder/'eric-readonly-check.json').write_text(json.dumps(report,indent=2))
print(json.dumps(report,indent=2))
