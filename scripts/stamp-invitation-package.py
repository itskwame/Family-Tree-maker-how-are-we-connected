"""Change only ZIP provenance so Netlify uploads the corrected invocation metadata."""
import zipfile,json,hashlib
from pathlib import Path
out=Path('output/invitation-release')
with zipfile.ZipFile(out/'functions/invitations.zip','a') as z:z.comment=b'FamilyConnect reviewed invitation release; stream invocation metadata v1'
p=out/'function-package.json';data=json.loads(p.read_text())
for f in data['functions']:f['sha256']=hashlib.sha256((out/'functions'/(f['name']+'.zip')).read_bytes()).hexdigest()
p.write_text(json.dumps(data,indent=2))
