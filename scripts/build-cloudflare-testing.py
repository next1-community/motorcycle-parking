"""Build isolated Cloudflare testing assets; never deploy repository root."""
from pathlib import Path
import shutil, hashlib, base64, re
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'dist-cloudflare-testing'
TEST = 'hhuzbripafzspeswplvx'
if OUT.exists():
    shutil.rmtree(OUT)
(OUT / 'testing').mkdir(parents=True)
for p in (ROOT / 'testing').iterdir():
    if p.suffix in {'.js', '.mjs', '.css', '.jpg', '.png'} and '.test.' not in p.name:
        shutil.copy2(p, OUT / 'testing' / p.name)
for name in ['index.html', 'register.html', 'activate.html']:
    shutil.copy2(ROOT / 'testing' / name, OUT / 'testing' / name)
for name in ['engine.mjs', 'history.mjs', 'public-flow.mjs', 'private-map.mjs', 'logo.jpg', 'community-exterior.jpg', 'community-lobby.jpg', 'next1-community-share-v2.png']:
    shutil.copy2(ROOT / name, OUT / name)
(OUT / 'index.html').write_text('<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=/testing/"><title>NEXT1 測試站</title><a href="/testing/">開啟 NEXT1 測試站</a></html>')
(OUT / '404.html').write_text('<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><title>找不到頁面</title><a href="/testing/">返回測試站</a></html>')
(OUT / 'robots.txt').write_text('User-agent: *\nDisallow: /\n')
config = (OUT / 'testing/config.js').read_text()
assert TEST in config and 'jfxdyoeilzkqnjtttyny' not in config
hashes = set()
for p in OUT.rglob('*.html'):
    for attrs, body in re.findall(r'<script\b([^>]*)>(.*?)</script\s*>', p.read_text(), re.S | re.I):
        if not re.search(r'\bsrc\s*=', attrs, re.I):
            digest = base64.b64encode(hashlib.sha256(body.encode()).digest()).decode()
            hashes.add("'sha256-" + digest + "'")
csp = "default-src 'self'; script-src 'self' " + ' '.join(sorted(hashes)) + "; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' https://" + TEST + ".supabase.co wss://" + TEST + ".supabase.co; frame-src 'self' blob: https://" + TEST + ".supabase.co; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests"
headers = '/*\n  Strict-Transport-Security: max-age=31536000\n  X-Frame-Options: DENY\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: no-referrer\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n  X-Robots-Tag: noindex, nofollow\n  Cache-Control: no-store\n  Content-Security-Policy: ' + csp + '\n'
assert max(map(len, headers.splitlines())) < 2000
(OUT / '_headers').write_text(headers)
print('Built isolated testing assets with security headers.')
