"""GET-only public host check. Records the final URL; sends no credentials."""
import hashlib, json, urllib.request, urllib.error
from datetime import datetime, timezone
from pathlib import Path
urls = ['https://howareweconnected.com/', 'https://howareweconnected.com/phase6.html', 'https://howareweconnected.netlify.app/', 'https://familyconnect-test--howareweconnected.netlify.app/phase6.html']
results = []
for url in urls:
    try:
        with urllib.request.urlopen(url, timeout=30) as response:
            body = response.read()
            results.append({'url': url, 'resolvedUrl': response.url, 'status': response.status, 'sha256': hashlib.sha256(body).hexdigest(), 'bytes': len(body), 'server': response.headers.get('Server')})
    except urllib.error.HTTPError as error: results.append({'url': url, 'status': error.code})
    except urllib.error.URLError: results.append({'url': url, 'status': 0, 'error': 'Network unavailable'})
report = {'checkedAt': datetime.now(timezone.utc).isoformat(), 'results': results}
Path('output/hosted-beta/20261127/public-hosts.json').write_text(json.dumps(report, indent=2)+'\n')
print(json.dumps(report, indent=2))
if any(r['status'] == 0 for r in results): raise SystemExit(1)
