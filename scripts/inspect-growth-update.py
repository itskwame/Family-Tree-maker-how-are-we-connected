"""Read-only hosted update inventory. No user rows or credentials in public output."""
import ast,json,urllib.request
from pathlib import Path
from datetime import datetime,timezone
ref='jmsntxwkaneluqgnzzim';out=Path('output/hosted-update');out.mkdir(exist_ok=True)
tree=ast.parse(Path('scripts/phase6-readonly-probe.py').read_text());scope={}
exec(compile(ast.Module(body=[n for n in tree.body if isinstance(n,(ast.Import,ast.ImportFrom,ast.ClassDef)) or isinstance(n,ast.FunctionDef) and n.name=='token'],type_ignores=[]),'<credentials>','exec'),scope)
def api(path,query=None):
 req=urllib.request.Request('https://api.supabase.com/v1/projects/'+ref+'/'+path,data=json.dumps({'query':query}).encode() if query else None,headers={'Authorization':'Bearer '+scope['token'](),'Content-Type':'application/json'})
 with urllib.request.urlopen(req,timeout=45) as r:return json.load(r)
query="""select jsonb_build_object('accounts',(select count(*) from auth.users),'networks',(select count(*) from familyconnect.networks),'people',(select count(*) from familyconnect.people),'memberships',(select count(*) from familyconnect.memberships),'invitations',(select count(*) from familyconnect.invitations),'proposals',(select count(*) from familyconnect.proposals),'posts',(select count(*) from familyconnect.posts),'objects',(select count(*) from storage.objects),'migration_count',(select count(*) from familyconnect_migrations.ledger),'growth_installed',to_regclass('familyconnect.group_links') is not null,'rls_tables',(select count(*) from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='familyconnect' and c.relkind='r' and c.relrowsecurity),'administrators',(select count(*) from familyconnect.memberships where role='admin'),'verified_approved_accounts',(select count(*) from familyconnect.beta_admissions b join auth.users u on u.id=b.user_id where b.active and u.email_confirmed_at is not null),'readonly',current_setting('transaction_read_only')) as inventory"""
inventory=api('database/query/read-only',query)[0]['inventory'];auth=api('config/auth')
reviewer=api('database/query/read-only',"select count(*) as matching_accounts, coalesce(bool_and(email_confirmed_at is not null),false) as verified from auth.users where lower(email)='ewhite1335@gmail.com'")[0]
r={'checkedAt':datetime.now(timezone.utc).isoformat(),'project':ref,'inventory':inventory,'proposedReviewer':{'email':'ewhite1335@gmail.com',**reviewer},'auth':{k:auth.get(k) for k in ['site_url','uri_allow_list','disable_signup','mailer_autoconfirm','smtp_host','smtp_port']},'hostedWrites':False}
(out/'current-hosted-inventory.json').write_text(json.dumps(r,indent=2)+'\n');print(json.dumps(r,indent=2))
