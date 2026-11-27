"""Owner-approved personal deployment continuation. Explicit, separately recorded stages."""
import ast, hashlib, json, os, sys, urllib.request, urllib.error, urllib.parse
from pathlib import Path
from datetime import datetime, timezone
REF='jmsntxwkaneluqgnzzim'; EMAIL='kwameowhite@gmail.com'
ORIGIN='https://familyconnect-test--howareweconnected.netlify.app'
API='https://'+REF+'.supabase.co'; SITE='b5106d51-ab19-4dca-b090-dbc0c791ef29'
OUT=Path('output/hosted-beta/20261127'); PRIVATE=Path('output/hosted-beta/private/personal-20261127');PRIVATE.mkdir(parents=True,exist_ok=True)
source=ast.parse(Path('scripts/phase6-readonly-probe.py').read_text());scope={}
exec(compile(ast.Module(body=[n for n in source.body if isinstance(n,(ast.Import,ast.ImportFrom,ast.ClassDef)) or isinstance(n,ast.FunctionDef) and n.name=='token'],type_ignores=[]),'<credentials>','exec'),scope)
def request(url,method='GET',body=None,headers=None):
    req=urllib.request.Request(url,method=method,data=json.dumps(body).encode() if body is not None else None,headers={'Content-Type':'application/json',**(headers or {})})
    try:
        with urllib.request.urlopen(req,timeout=60) as r:
            raw=r.read();return r.status,json.loads(raw) if raw else None
    except urllib.error.HTTPError as e:
        # Never print bodies that might contain tokens.
        raise RuntimeError('HTTP '+str(e.code)+' at '+url.split('?')[0]) from None
def mg(path,method='GET',body=None):return request('https://api.supabase.com/v1/projects/'+REF+'/'+path,method,body,{'Authorization':'Bearer '+scope['token']()})[1]
def sql(query):return mg('database/query/read-only','POST',{'query':query})
keys=mg('api-keys');anon=next(k['api_key'] for k in keys if k['name']=='anon');service=next(k['api_key'] for k in keys if k['name']=='service_role')
def sb(path,method='GET',body=None,admin=True):
    key=service if admin else anon
    return request(API+path,method,body,{'apikey':key,'Authorization':'Bearer '+key})
def save(name,data,private=False):
    (PRIVATE if private else OUT).joinpath(name+'.json').write_text(json.dumps(data,indent=2)+'\n')
def netlify():
    c=json.loads((Path(os.environ['APPDATA'])/'netlify/Config/config.json').read_text());a=c['users'][c['userId']]['auth'];token=a.get('token') if isinstance(a,dict) else a
    s=request('https://api.netlify.com/api/v1/sites/'+SITE,headers={'Authorization':'Bearer '+token})[1]
    assert s['name']=='howareweconnected' and s['published_deploy']['id']=='695bc980d7f29b00080a8b97' and s['published_deploy']['locked'] is True
    return {'productionLocked':True,'productionUnchanged':True}
stage=sys.argv[1]
if stage=='verify-draft':
    result=netlify();m=json.loads((OUT/'personal-deploy-manifest.json').read_text())
    for name,digest in m['files'].items():
        if name=='_headers':continue
        with urllib.request.urlopen(ORIGIN+'/'+name,timeout=60) as r:
            assert r.url==ORIGIN+'/'+name and hashlib.sha256(r.read()).hexdigest()==digest,name
            assert r.headers.get('X-Frame-Options')=='DENY' and r.headers.get('Referrer-Policy')=='no-referrer'
    result.update(servedFilesMatch=True,securityHeaders=True,origin=ORIGIN,checkedAt=datetime.now(timezone.utc).isoformat())
    save('personal-hosted-draft-verification',result);print(json.dumps(result))
elif stage=='security':
    result=netlify();checks={}
    for name,path,body in [('snapshot','/rest/v1/rpc/fc_snapshot',{}),('self_admission','/rest/v1/rpc/fc_beta_authorize',{'target':'00000000-0000-4000-8000-000000000001','approved':True,'allow_found':True,'reason':'Unauthorized boundary check'}),('found_network','/rest/v1/rpc/fc_beta_start_network',{'network_name':'Unauthorized check','first_name':'Check','last_name':'','confirm_self':True})]:
        try:sb(path,'POST',body,False);raise AssertionError('Anonymous operation unexpectedly succeeded: '+name)
        except RuntimeError as e:assert 'HTTP 401 ' in str(e) or 'HTTP 403 ' in str(e);checks[name+'_denied']=True
    status,preview=sb('/rest/v1/rpc/fc_invitation_preview','POST',{'token':'invalid-personal-test-security-check'},False);assert preview=={};checks['invalid_invitation_empty']=True
    rows=sql("select count(*) as tables,count(*) filter(where relrowsecurity) as rls_tables from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='familyconnect' and c.relkind='r'")[0];assert rows['tables']==38 and rows['rls_tables']==38
    result.update(checks=checks,rls=rows);save('personal-hosted-security',result);print(json.dumps(result))
elif stage=='configure-create':
    assert json.loads((OUT/'personal-hosted-draft-verification.json').read_text())['servedFilesMatch'];netlify()
    assert not (PRIVATE/'created-user.json').exists(),'Already created; do not repeat'
    users=sql("select id,md5(to_jsonb(u)::text) as hash from auth.users u order by id")
    identities=sql("select id,md5(to_jsonb(i)::text) as hash from auth.identities i order by id")
    assert len(users)==2 and sql("select count(*) as n from auth.users where lower(email)='kwameowhite@gmail.com'")[0]['n']==0
    save('original-account-fingerprints',{'users':users,'identities':identities},True)
    auth=mg('config/auth');patch={'site_url':ORIGIN,'uri_allow_list':ORIGIN+'/phase6.html','disable_signup':True}
    save('auth-rollback',{k:auth.get(k) for k in patch},True)
    mg('config/auth','PATCH',patch)
    after=mg('config/auth');assert all(after[k]==v for k,v in patch.items())
    for k in ['smtp_host','smtp_port','smtp_user','smtp_pass','smtp_admin_email','mailer_autoconfirm','rate_limit_email_sent','smtp_max_frequency']:assert after.get(k)==auth.get(k),k
    status,user=sb('/auth/v1/admin/users','POST',{'email':EMAIL,'email_confirm':False})
    assert user['email']==EMAIL and not user.get('email_confirmed_at')
    save('created-user',{'id':user['id'],'email':EMAIL},True)
    # Preauthorization grants no effective access until beta_active sees confirmed email.
    sb('/rest/v1/rpc/fc_beta_authorize','POST',{'target':user['id'],'approved':True,'allow_found':True,'reason':'Owner-approved personal testing and one-use founder admission, November 27, 2026; effective only after email verification.'})
    assert sql("select (a.email_confirmed_at is not null and coalesce(b.active,false)) as active from auth.users a left join familyconnect.beta_admissions b on b.user_id=a.id where lower(a.email)='kwameowhite@gmail.com'")[0]['active'] is False
    save('personal-auth-setup',{'authPatch':patch,'separateAccountCreated':True,'emailConfirmed':False,'effectiveFounderAccess':False,'admissionRequiresVerifiedEmail':True,'emailSent':False});print('Auth configured; separate unconfirmed account created; effective founder access denied pending verification.')
elif stage=='verify-created':
    user=json.loads((PRIVATE/'created-user.json').read_text())
    status,actual=sb('/auth/v1/admin/users/'+user['id'])
    assert actual['email']==EMAIL and not actual.get('email_confirmed_at')
    row=sql("select a.email_confirmed_at is not null as confirmed,b.active,b.can_found from auth.users a join familyconnect.beta_admissions b on b.user_id=a.id where lower(a.email)='kwameowhite@gmail.com'")[0]
    assert not row['confirmed'] and row['active'] and row['can_found']
    save('personal-auth-setup',{'separateAccountCreated':True,'emailConfirmed':False,'effectiveFounderAccess':False,'admissionRequiresVerifiedEmail':True,'emailSent':False})
    print('Created account verified; email unconfirmed; effective access remains denied.')
elif stage=='send-one':
    netlify();assert (OUT/'personal-auth-setup.json').exists()
    marker=PRIVATE/'email-attempt.json';assert not marker.exists(),'Email was already attempted; never automatically retry'
    auth=mg('config/auth');assert auth['disable_signup'] and auth['site_url']==ORIGIN and auth['uri_allow_list']==ORIGIN+'/phase6.html'
    marker.write_text(json.dumps({'attemptedAt':datetime.now(timezone.utc).isoformat(),'email':EMAIL}))
    status,_=sb('/auth/v1/otp?redirect_to='+ORIGIN+'/phase6.html','POST',{'email':EMAIL,'create_user':False},False)
    save('personal-email-result',{'attempts':1,'status':status,'accepted':status==200,'inboxReceiptConfirmed':False,'email':EMAIL});print('One passwordless email request accepted: HTTP '+str(status))
elif stage=='pause-admission':
    user=json.loads((PRIVATE/'created-user.json').read_text())
    sb('/rest/v1/rpc/fc_beta_authorize','POST',{'target':user['id'],'approved':False,'allow_found':False,'reason':'Pause founder admission after rejected initial email request; reauthorize only after verified email under owner approval.'})
    save('personal-email-result',{'attempts':1,'status':422,'accepted':False,'error':'signup_disabled','confirmationSentAt':None,'email':EMAIL,'retryAttempted':False})
    print('Founder admission paused; account retained; no mail sent.')
elif stage=='send-confirmation-once':
    netlify();user=json.loads((PRIVATE/'created-user.json').read_text());_,actual=sb('/auth/v1/admin/users/'+user['id'])
    assert actual['email']==EMAIL and not actual.get('email_confirmed_at')
    auth=mg('config/auth');assert auth['disable_signup'] and auth['site_url']==ORIGIN and auth['uri_allow_list']==ORIGIN+'/phase6.html'
    marker=PRIVATE/'confirmation-attempt.json';assert not marker.exists(),'Never repeat a confirmation attempt automatically'
    marker.write_text(json.dumps({'attemptedAt':datetime.now(timezone.utc).isoformat(),'email':EMAIL}))
    status,_=sb('/auth/v1/resend?redirect_to='+ORIGIN+'/phase6.html','POST',{'email':EMAIL,'type':'signup'},False)
    save('personal-confirmation-result',{'attempts':1,'status':status,'accepted':status==200,'inboxReceiptConfirmed':False,'email':EMAIL});print('One account-confirmation email request accepted: HTTP '+str(status))
elif stage=='activate-verified-founder':
    user=json.loads((PRIVATE/'created-user.json').read_text());_,actual=sb('/auth/v1/admin/users/'+user['id'])
    assert actual['email']==EMAIL and actual.get('email_confirmed_at'),'Email verification required; no admission change performed'
    sb('/rest/v1/rpc/fc_beta_authorize','POST',{'target':user['id'],'approved':True,'allow_found':True,'reason':'Owner-approved one-use founder admission after successful email verification, November 27, 2026.'})
    print('Verified owner admitted with one-use founder permission.')
elif stage=='diagnose-email':
    query="select created_at,payload->>'action' as action from auth.audit_log_entries where created_at > now()-interval '30 minutes' order by created_at desc limit 10"
    print(json.dumps({'audit':sql(query)}))
    rows=sql("select email_confirmed_at is not null as confirmed,confirmation_sent_at,recovery_sent_at,last_sign_in_at from auth.users where lower(email)='kwameowhite@gmail.com'")
    print(json.dumps({'emailState':rows}))
    try:
        logs=mg('analytics/endpoints/logs?'+urllib.parse.urlencode({'iso_timestamp_start':'2026-11-27T17:30:00Z','iso_timestamp_end':'2026-11-27T17:34:00Z','sql':"select timestamp,event_message from logs where source='auth_logs' order by timestamp desc limit 30"}))
        save('auth-email-diagnostic-logs',logs,True)
        # Print only error messages from the rejected OTP request, no full records.
        for row in logs.get('result',[]) if isinstance(logs,dict) else []:
            msg=str(row.get('event_message',''))
            if 'otp' in msg.lower() or '422' in msg:print(msg[:700])
    except RuntimeError as e:print(str(e))
elif stage=='status':
    result=netlify();baseline=json.loads((PRIVATE/'original-account-fingerprints.json').read_text())
    for label,table in [('users','users'),('identities','identities')]:
        current=sql('select id,md5(to_jsonb(t)::text) as hash from auth.'+table+' t order by id');mapping={x['id']:x['hash'] for x in current}
        result['original_'+label+'_unchanged']=all(mapping.get(x['id'])==x['hash'] for x in baseline[label]);assert result['original_'+label+'_unchanged']
    auth=mg('config/auth');result['auth']={k:auth[k] for k in ['site_url','uri_allow_list','disable_signup','mailer_autoconfirm']}
    result['founder']=sql("select a.email_confirmed_at is not null as email_verified,(a.email_confirmed_at is not null and coalesce(b.active,false)) as effective_access,b.can_found,b.founded_network is not null as network_created,(select count(*) from auth.users) as total_accounts from auth.users a left join familyconnect.beta_admissions b on b.user_id=a.id where lower(a.email)='kwameowhite@gmail.com'")[0]
    result['checkedAt']=datetime.now(timezone.utc).isoformat();save('personal-hosted-final-status',result);print(json.dumps(result,indent=2))
else:raise SystemExit('Unknown stage')
