"""One approved account+verification email. No retry, admission, profile claim or role changes."""
import ast, getpass, hashlib, json, os, sys, urllib.request, urllib.parse, urllib.error
from pathlib import Path
from datetime import datetime, timezone
ref='jmsntxwkaneluqgnzzim'; email='ewhite1335@gmail.com'; origin='https://familyconnect-test--howareweconnected.netlify.app'; out=Path('output/invitation-policy')
private=Path(os.environ['LOCALAPPDATA'])/'FamilyConnect/Recovery'/ref/'invitation-callback'
assert private.is_dir() and json.loads((out/'hosted-callback-verified.json').read_text())['assetsMatch']
scope={}; tree=ast.parse(Path('scripts/phase6-readonly-probe.py').read_text()); exec(compile(ast.Module(body=[n for n in tree.body if isinstance(n,(ast.Import,ast.ImportFrom,ast.ClassDef)) or isinstance(n,ast.FunctionDef) and n.name=='token'],type_ignores=[]),'<credentials>','exec'),scope)
def request(url,key,body=None):
 headers={'Authorization':'Bearer '+key,'Content-Type':'application/json'}
 if urllib.parse.urlsplit(url).netloc==ref+'.supabase.co':headers['apikey']=key
 with urllib.request.urlopen(urllib.request.Request(url,data=json.dumps(body).encode() if body is not None else None,headers=headers),timeout=60) as r:return json.load(r)
def mg(path,body=None):return request('https://api.supabase.com/v1/projects/'+ref+'/'+path,scope['token'](),body)
def sql(q):return mg('database/query/read-only',{'query':q})
raw=getpass.getpass('Original invitation URL (hidden): '); url=urllib.parse.urlsplit(raw); parts=urllib.parse.parse_qs(url.fragment)
assert url.scheme=='https' and url.netloc=='familyconnect-test--howareweconnected.netlify.app' and url.path=='/phase6.html' and not url.query and set(parts)=={'invite'} and len(parts['invite'])==1
token=parts['invite'][0]; assert len(token)==64 and all(c in '0123456789abcdef' for c in token); digest=hashlib.sha256(token.encode()).hexdigest()
assert sql("select count(*) as n from auth.users where lower(email)='ewhite1335@gmail.com'")[0]['n']==0,'Account already exists; stop without sending'
assert sql("select count(*) as n from familyconnect.invitations i join familyconnect.people p on p.id=i.target_id where i.id='f1a9deac-7c96-4aac-8edd-0c20f7f76720' and p.id='2de48fd9-1980-450b-8318-43e811a80d14' and i.token_hash='%s' and lower(i.recipient_email)='ewhite1335@gmail.com' and i.revoked_at is null and i.consumed_at is null and i.expires_at>now() and p.age_class='adult' and not exists(select 1 from familyconnect.person_accounts a where a.person_id=p.id)" % digest)[0]['n']==1
auth=mg('config/auth'); assert auth['disable_signup'] and not auth['mailer_autoconfirm'] and auth['site_url']==origin and auth['uri_allow_list']==origin+'/phase6.html'
identity_query="select id,email,created_at,email_confirmed_at,role,raw_app_meta_data from auth.users order by id"
original=sql(identity_query); assert len(original)==3
tables=['people','invitations','person_accounts','memberships','beta_admissions','networks']
def fingerprints():
 return {table:sql("select count(*) as n, md5(coalesce(string_agg(to_jsonb(t)::text, '' order by to_jsonb(t)::text),'')) as fingerprint from familyconnect."+table+" t")[0] for table in tables}
before=fingerprints(); keys=mg('api-keys'); service=next(k['api_key'] for k in keys if k['name']=='service_role')
corrected='--approved-corrected-request' in sys.argv
if corrected:
 assert json.loads((private/'eric-email-outcome.json').read_text())['httpStatus']==401
 assert json.loads((out/'transport-check.json').read_text())['correctedReadOnlyStatus']==200
marker=private/('eric-email-corrected-attempt.json' if corrected else 'eric-email-attempt.json')
outcome=private/('eric-email-corrected-outcome.json' if corrected else 'eric-email-outcome.json')
with marker.open('x') as f:json.dump({'at':datetime.now(timezone.utc).isoformat(),'email':email,'invitationId':'f1a9deac-7c96-4aac-8edd-0c20f7f76720','state':'attempting','originalAccounts':original,'familyFingerprints':before},f)
try:
 user=request('https://'+ref+'.supabase.co/auth/v1/invite?redirect_to='+urllib.parse.quote(raw,safe=''),service,{'email':email,'data':{'full_name':'Eric White'}})
except Exception as exc:
 outcome.write_text(json.dumps({'state':'failed_or_unknown','httpStatus':getattr(exc,'code',None),'retryAllowed':False}))
 raise RuntimeError('Email request failed or outcome is uncertain. Do not retry; inspect Auth and provider logs.') from None
assert user['email'].lower()==email
uid=user['id']; assert len(uid)==36 and all(c in '0123456789abcdef-' for c in uid)
outcome.write_text(json.dumps({'state':'api_accepted','userId':uid,'invitedAt':user.get('invited_at'),'emailConfirmed':bool(user.get('email_confirmed_at'))}))
after=sql(identity_query); oldids={u['id'] for u in original}; assert [u for u in after if u['id'] in oldids]==original and len(after)==4
assert fingerprints()==before,'Concurrent family state change detected; inspect before further action'
access=sql("select jsonb_build_object('membership',(select count(*) from familyconnect.memberships where user_id='%s'),'profile_claim',(select count(*) from familyconnect.person_accounts where user_id='%s'),'platform_admission',(select count(*) from familyconnect.beta_admissions where user_id='%s')) as result"%(uid,uid,uid))[0]['result']; assert all(v==0 for v in access.values())
report={'at':datetime.now(timezone.utc).isoformat(),'accountCreated':True,'acceptedEmailRequests':1,'gatewayRejectedRequests':1 if corrected else 0,'authInviteAccepted':True,'inboxDeliveryConfirmed':False,'existingAccountsPreserved':True,'existingFamilyDataPreserved':True,'originalInvitationPreserved':True,'access':access,'publicSignupDisabled':True,'approvalPoliciesChanged':False,'separatelyApprovedCorrectedRequest':corrected,'automaticRetry':False}
(out/'eric-direct-email-result.json').write_text(json.dumps(report,indent=2)); print(json.dumps(report,indent=2))
