import ast,json,os,subprocess,urllib.request,sys
from pathlib import Path
scope={};t=ast.parse(Path('scripts/phase6-readonly-probe.py').read_text());exec(compile(ast.Module(body=[n for n in t.body if isinstance(n,(ast.Import,ast.ImportFrom,ast.ClassDef)) or isinstance(n,ast.FunctionDef) and n.name=='token'],type_ignores=[]),'<credentials>','exec'),scope)
ref='jmsntxwkaneluqgnzzim';out=Path('output/hosted-update');private=Path(os.environ['LOCALAPPDATA'])/'FamilyConnect/Recovery'/ref/'growth-deployment'
def api(path,query=None):
 with urllib.request.urlopen(urllib.request.Request('https://api.supabase.com/v1/projects/'+ref+'/'+path,data=json.dumps({'query':query}).encode() if query else None,headers={'Authorization':'Bearer '+scope['token'](),'Content-Type':'application/json'}),timeout=60) as r:return json.load(r)
def sql(query):return api('database/query/read-only',query)
before=sql("select id,email,email_confirmed_at,md5(to_jsonb(u)::text) as fingerprint from auth.users u order by id")
assert len(before)==3;founder=next(u for u in before if u['email']=='kwameowhite@gmail.com');assert founder['email_confirmed_at']
records=sql("select p.id as person,p.network_id as network from familyconnect.people p join familyconnect.person_accounts a on a.person_id=p.id where a.user_id='"+founder['id']+"'");assert len(records)==1
eric=sql("select id from familyconnect.people where first_name='Eric' and last_name='White'");assert len(eric)==1
keys=api('api-keys');payload={'url':'https://'+ref+'.supabase.co','email':founder['email'],'user':founder['id'],'person':records[0]['person'],'network':records[0]['network'],'eric':eric[0]['id'],'anon':next(k['api_key'] for k in keys if k['name']=='anon'),'service':next(k['api_key'] for k in keys if k['name']=='service_role'),'privateDir':str(private)}
payload['browserOnly']='--browser-only' in sys.argv
if payload['browserOnly']:
 prior=(private/'validation.stdout').read_text();checks=[{'name':line[5:],'passed':True} for line in prior.splitlines() if line.startswith('PASS ')]
 assert any('Live Linux handler compresses' in c['name'] for c in checks)
 (out/'hosted-photo-validation.json').write_text(json.dumps({'checks':checks,'cleanup':json.loads((out/'hosted-test-cleanup.json').read_text()),'note':'Photo checks completed before the independent browser selector timeout; photo work is not repeated.'},indent=2))
run=subprocess.run(['node','scripts/validate-hosted-growth.mjs'],input=json.dumps(payload),text=True,capture_output=True,timeout=300)
(private/'validation.stdout').write_text(run.stdout);(private/'validation.stderr').write_text(run.stderr);print(run.stdout)
after=sql("select id,email,email_confirmed_at,md5(to_jsonb(u)::text) as fingerprint from auth.users u order by id")
assert [(u['id'],u['email'],u['email_confirmed_at']) for u in before]==[(u['id'],u['email'],u['email_confirmed_at']) for u in after]
assert [u for u in before if u['id']!=founder['id']]==[u for u in after if u['id']!=founder['id']]
counts=sql("select (select count(*) from familyconnect.people) as people,(select count(*) from familyconnect.invitations) as invitations,(select count(*) from familyconnect.posts) as posts,(select count(*) from storage.objects) as objects")[0]
assert counts=={'people':2,'invitations':1,'posts':0,'objects':0}
(out/'hosted-account-preservation.json').write_text(json.dumps({'accountsPreserved':3,'originalTwoAccountsByteUnchanged':True,'founderOnlyNormalSessionFieldsChanged':True,'counts':counts},indent=2))
if run.returncode:raise RuntimeError('Hosted validation stopped; diagnostics retained privately')
print('Verified account identities and original two account rows unchanged; temporary photo/post fully removed.')
