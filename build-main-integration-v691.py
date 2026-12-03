import sys, hashlib
from pathlib import Path
source, target = map(Path, sys.argv[1:])
html = source.read_text()
root = source.parent
for name in ['desire-travel-ui.js', 'travel-bridge-v691.js', 'travel-main-integration-v691.js']:
    tag = f'<script src="{name}"></script>'
    assert tag in html, f'missing script tag {name}'
    code = (root / name).read_text()
    html = html.replace(tag, '<script>\n' + code + '\n</script>', 1)
html = html.replace('Today V69.1 · Ember Noir', 'Today V69.1 · Ember Noir · intégration isolée')
target.write_text(html)
print('source_sha256=' + hashlib.sha256(source.read_bytes()).hexdigest())
print('preview_sha256=' + hashlib.sha256(target.read_bytes()).hexdigest())
