"""Read-only onboarding and publishing checks; never sends email or mutates hosted state."""
import ast
import json
import os
import urllib.request
import urllib.error
from datetime import datetime, timezone
from pathlib import Path

REF = 'jmsntxwkaneluqgnzzim'
SITE = 'b5106d51-ab19-4dca-b090-dbc0c791ef29'
scope = {}
tree = ast.parse(Path('scripts/phase6-readonly-probe.py').read_text())
exec(compile(ast.Module(body=[n for n in tree.body if isinstance(n, (ast.Import, ast.ImportFrom, ast.ClassDef)) or isinstance(n, ast.FunctionDef) and n.name == 'token'], type_ignores=[]), '<credentials>', 'exec'), scope)

def get(url, key, query=None):
    body = json.dumps({'query': query}).encode() if query else None
    request = urllib.request.Request(url, data=body, headers={'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(request, timeout=45) as response:
            return json.load(response)
    except urllib.error.HTTPError as error:
        # This helper submits only fixed SELECT queries, never secrets in SQL.
        raise RuntimeError(error.read().decode()[:1500]) from None

def api(path, query=None):
    return get('https://api.supabase.com/v1/projects/' + REF + '/' + path, scope['token'](), query)

query = """select jsonb_build_object(
 'account_count',(select count(*) from auth.users),
 'eric',(select jsonb_build_object('email_verified',email_confirmed_at is not null,'verified_at',email_confirmed_at,'last_sign_in_at',last_sign_in_at,'verification_sent_at',confirmation_sent_at,'invited_at',invited_at,
   'membership_count',(select count(*) from familyconnect.memberships where user_id=u.id),
   'claim_count',(select count(*) from familyconnect.person_accounts where user_id=u.id),
   'active_admission',exists(select 1 from familyconnect.beta_admissions where user_id=u.id and active and u.email_confirmed_at is not null)) from auth.users u where lower(email)='ewhite1335@gmail.com'),
 'invitation',(select jsonb_build_object('existing_target_matches',target_id='2de48fd9-1980-450b-8318-43e811a80d14',
   'recipient_matches',lower(recipient_email)='ewhite1335@gmail.com','expires_at',expires_at,'expired',expires_at<=now(),
   'revoked',revoked_at is not null,'consumed',consumed_at is not null,'approved',approved_by is not null)
   from familyconnect.invitations where id='f1a9deac-7c96-4aac-8edd-0c20f7f76720'),
 'existing_person',(select jsonb_build_object('adult',age_class='adult','unclaimed',not exists(select 1 from familyconnect.person_accounts where person_id=p.id))
   from familyconnect.people p where id='2de48fd9-1980-450b-8318-43e811a80d14')
) as result"""
state = api('database/query/read-only', query)[0]['result']
auth = api('config/auth')
config = json.loads((Path(os.environ['APPDATA']) / 'netlify/Config/config.json').read_text())
credentials = config['users'][config['userId']]['auth']
key = credentials.get('token') if isinstance(credentials, dict) else credentials
site = get('https://api.netlify.com/api/v1/sites/' + SITE, key)
build = site.get('build_settings') or {}
report = {
    'at': datetime.now(timezone.utc).isoformat(), 'state': state,
    'auth': {k: auth.get(k) for k in ['disable_signup', 'mailer_autoconfirm', 'site_url', 'uri_allow_list', 'rate_limit_email_sent', 'mailer_otp_exp']},
    'publishing': {'production_locked': site['published_deploy'].get('locked'), 'production_deploy': site['published_deploy']['id'],
                   'builds_stopped': build.get('stop_builds'), 'production_branch': build.get('repo_branch'),
                   'repository': build.get('repo_url'), 'paid_site': site.get('premium')},
    'hostedWrites': False, 'emailsSent': 0,
}
# Compare stable account identity and family fingerprints to the approved send baseline.
baseline = Path(os.environ['LOCALAPPDATA']) / 'FamilyConnect/Recovery' / REF / 'invitation-callback/eric-email-corrected-attempt.json'
if baseline.exists():
    before = json.loads(baseline.read_text())
    accounts = api('database/query/read-only', 'select id,email,created_at from auth.users order by id')
    report['original_account_identities_preserved'] = all({k: row[k] for k in ['id', 'email', 'created_at']} in accounts for row in before['originalAccounts'])
    report['family_tables_unchanged_since_send'] = {}
    for table, fingerprint in before['familyFingerprints'].items():
        assert table in ['people', 'invitations', 'person_accounts', 'memberships', 'beta_admissions', 'networks']
        current = api('database/query/read-only', "select count(*) as n, md5(coalesce(string_agg(to_jsonb(t)::text, '' order by to_jsonb(t)::text),'')) as fingerprint from familyconnect." + table + ' t')[0]
        report['family_tables_unchanged_since_send'][table] = current == fingerprint
Path('output/invitation-policy/current-onboarding-status.json').write_text(json.dumps(report, indent=2))
print(json.dumps(report, indent=2))
