"""מוסיף ?v=<hash> לקישורי CSS/JS בכל דפי ה-HTML, כדי שהדפדפן יטען גרסה חדשה אחרי כל שינוי.
להריץ אחרי מחוללי הדפים: python3 tools/stamp_assets.py"""
import hashlib, pathlib, re
root = pathlib.Path(__file__).resolve().parent.parent
pat = re.compile(r'((?:href|src)="(?:\.\./)?assets/([\w./-]+\.(?:css|js)))(?:\?v=\w+)?"')
def h(name):
    return hashlib.sha1((root / 'assets' / name).read_bytes()).hexdigest()[:8]
for f in root.rglob('*.html'):
    if 'vendor' in f.parts: continue
    s = f.read_text(encoding='utf-8')
    n = pat.sub(lambda m: f'{m.group(1)}?v={h(m.group(2))}"', s)
    if n != s: f.write_text(n, encoding='utf-8')
