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
for name in ['index.html', 'register.html', 'activate.html', 'projection.html']:
    shutil.copy2(ROOT / 'testing' / name, OUT / 'testing' / name)
for name in ['engine.mjs', 'history.mjs', 'public-flow.mjs', 'private-map.mjs', 'logo.jpg', 'community-exterior.jpg', 'community-lobby.jpg', 'next1-community-share-v2.png']:
    shutil.copy2(ROOT / name, OUT / name)
(OUT / 'index.html').write_text('<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=/testing/"><title>NEXT1 測試站</title><a href="/testing/">開啟 NEXT1 測試站</a></html>')
(OUT / '404.html').write_text('<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><title>找不到頁面</title><a href="/testing/">返回測試站</a></html>')
(OUT / 'robots.txt').write_text('User-agent: *\nDisallow: /\n')
config = (OUT / 'testing/config.js').read_text()
assert TEST in config and 'jfxdyoeilzkqnjtttyny' not in config
shutil.copy2(ROOT/'testing/favicon.ico', OUT/'favicon.ico')
shutil.copy2(ROOT/'testing/lottery.html', OUT/'lottery.html')
shutil.copy2(ROOT/'testing/lottery.svg', OUT/'testing/lottery.svg')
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
for path in sorted(OUT.rglob('*')):
    name = path.name
    if not name.endswith(('.js', '.mjs', '.html')):
        continue
    source = re.sub(r' style="([^"]*)"', stylesheet, path.read_text())
    for body in re.findall(r'<style>(.*?)</style>', source, re.S):
        if '${' in body or chr(92) in body:
            raise ValueError('Nonliteral stylesheet in '+name)
        digest = base64.b64encode(hashlib.sha256(body.encode()).digest()).decode()
        style_hashes.add("'sha256-" + digest + "'")
    if name.endswith('.html') and path.parent == OUT / 'testing':
        source = source.replace('</head>', '<link rel="stylesheet" href="/testing/fixed.css"></head>')
    path.write_text(source)
(OUT / 'testing/fixed.css').write_text(chr(10).join(
    f'[data-fixed-css="{key}"]' + '{' + css + '}' for css,key in declarations.items()))
csp = "default-src 'self'; script-src 'self' " + ' '.join(sorted(hashes)) + "; style-src 'self' " + ' '.join(sorted(style_hashes)) + "; style-src-attr 'none'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' https://" + TEST + ".supabase.co wss://" + TEST + ".supabase.co; frame-src 'self' blob: https://" + TEST + ".supabase.co; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests"
headers = '/*\n  Access-Control-Allow-Origin: https://next1-community-testing.pages.dev\n  Strict-Transport-Security: max-age=31536000\n  X-Frame-Options: DENY\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: no-referrer\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n  X-Robots-Tag: noindex, nofollow\n  Cache-Control: no-store\n  Content-Security-Policy: ' + csp + '\n'
assert max(map(len, headers.splitlines())) < 2000
(OUT / '_headers').write_text(headers)
print('Built allowlisted testing frontend with security headers.')
