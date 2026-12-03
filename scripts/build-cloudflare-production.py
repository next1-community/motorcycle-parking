"""Build allowlisted production frontend assets; no testing assets or data."""
from pathlib import Path
import shutil, hashlib, base64, re
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'dist-cloudflare-production'
TEST = 'jfxdyoeilzkqnjtttyny'
if OUT.exists():
    shutil.rmtree(OUT)
SITE = OUT / 'motorcycle-parking'
SITE.mkdir(parents=True)
files = "accounts.js app.js application-review.mjs calendar.css calendar.js community-exterior.jpg community-lobby.jpg config.js draw-scene.css draw-scene.js engine.mjs finance.css finance.js history.mjs index.html login-progress.mjs logo.jpg map.mjs next1-community-share-v2.png parking-changes.css parking-changes.mjs portal.css private-assets.mjs private-map.mjs public-flow.mjs rank-reveal.css rank-reveal.js register.html registration-terms.mjs release-history.css release-history.mjs release-policy.mjs resident-registration-v2.png roster.mjs roster-export.mjs session-logout.mjs style.css vendors.js".split()
for name in files:
    shutil.copy2(ROOT / name, SITE / name)
for name in ['index.html', 'register.html']:
    p = SITE / name
    p.write_text(p.read_text().replace('https://next1-community.github.io/motorcycle-parking/', 'https://next1-community.pages.dev/motorcycle-parking/'))
(OUT / 'index.html').write_text('<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><title>NEXT1 社區管理平台</title><script>location.replace("/motorcycle-parking/"+location.search+location.hash)</script><a href="/motorcycle-parking/">開啟 NEXT1 社區管理平台</a></html>')
(OUT / '404.html').write_text('<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><title>找不到頁面</title><a href="/motorcycle-parking/">返回管理平台</a></html>')
(OUT / 'robots.txt').write_text('User-agent: *\nDisallow: /\n')
config = (SITE / 'config.js').read_text()
assert TEST in config and 'hhuzbripafzspeswplvx' not in config
assert not (OUT / 'testing').exists()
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
print('Built allowlisted production frontend with security headers.')
