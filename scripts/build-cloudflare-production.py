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
files = "meeting.mjs meeting.css meeting-rule.mjs meeting-map.mjs stage.css stage.mjs projection.html projection.mjs mobile-control.mjs mobile-screen.css lottery.mjs lottery.png lottery.css layout.mjs guard.css guard.mjs people.css people.mjs people-dates.mjs login-screen.mjs login-screen.css login-building.jpg activation-notice.mjs activation-url.png accounts.js app.js application-review.mjs calendar.css calendar.js community-exterior.jpg community-lobby.jpg config.js draw-scene.css draw-scene.js engine.mjs finance.css finance.js history.mjs index.html login-progress.mjs logo.jpg map.mjs next1-community-share-v2.png parking-changes.css parking-changes.mjs portal.css private-assets.mjs private-map.mjs public-flow.mjs rank-reveal.css rank-reveal.js register.html registration-terms.mjs release-history.css release-history.mjs release-policy.mjs resident-registration-v2.png roster.mjs roster-export.mjs session-logout.mjs style.css vendors.js".split()
for name in ['lottery.html','favicon.ico']:
    shutil.copy2(ROOT / name, OUT / name)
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
# Compile constant attribute styles into an external sheet. Only exact
# static template style blocks are permitted by the generated CSP.
declarations = {}
style_hashes = set()
def stylesheet(match):
    css = match[1]
    if any(c in css for c in ('$', '+', '{', '}', '<', '>')):
        raise ValueError('Dynamic style requires a typed CSS property binding')
    key = declarations.setdefault(css, len(declarations))
    return f' data-fixed-css="{key}"'
for name in ['lottery.html','favicon.ico']:
    shutil.copy2(ROOT / name, OUT / name)
for name in files:
    if not name.endswith(('.js', '.mjs', '.html')):
        continue
    path = SITE / name
    source = re.sub(r' style="([^"]*)"', stylesheet, path.read_text())
    for body in re.findall(r'<style>(.*?)</style>', source, re.S):
        if '${' in body or chr(92) in body:
            raise ValueError('Nonliteral stylesheet in '+name)
        digest = base64.b64encode(hashlib.sha256(body.encode()).digest()).decode()
        style_hashes.add("'sha256-" + digest + "'")
    if name.endswith('.html'):
        source = source.replace('</head>', '<link rel="stylesheet" href="fixed.css"></head>')
    path.write_text(source)
(SITE / 'fixed.css').write_text(chr(10).join(
    f'[data-fixed-css="{key}"]' + '{' + css + '}' for css,key in declarations.items()))
csp = "default-src 'self'; script-src 'self' " + ' '.join(sorted(hashes)) + "; style-src 'self' " + ' '.join(sorted(style_hashes)) + "; style-src-attr 'none'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' https://" + TEST + ".supabase.co wss://" + TEST + ".supabase.co; frame-src 'self' blob: https://" + TEST + ".supabase.co; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests"
headers = '/*\n  Access-Control-Allow-Origin: https://next1-community.pages.dev\n  Strict-Transport-Security: max-age=31536000\n  X-Frame-Options: DENY\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: no-referrer\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n  X-Robots-Tag: noindex, nofollow\n  Cache-Control: no-store\n  Content-Security-Policy: ' + csp + '\n'
assert max(map(len, headers.splitlines())) < 2000
(OUT / '_headers').write_text(headers)
print('Built allowlisted production frontend with security headers.')
