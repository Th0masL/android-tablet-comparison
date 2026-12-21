"""Generate one portable HTML file from the same assets served on GitHub Pages."""
import argparse
import json
from pathlib import Path

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('output', type=Path, nargs='?', default=root / 'tmp' / 'preview.html')
output = parser.parse_args().output
if output.resolve() in {(root / name).resolve() for name in ('index.html','tablets.json','catalog.js','app.js','tokens.css','styles.css')}:
    parser.error('Choose an output path separate from the source files.')

html = (root / 'index.html').read_text(encoding='utf-8')
data = json.loads((root / 'tablets.json').read_text(encoding='utf-8'))
payload = json.dumps(data, ensure_ascii=False).replace('<', r'\u003c')
scripts = [f'<script type="application/json" id="embeddedCatalog">{payload}</script>']
for name in ('tokens.css','styles.css'):
    css = (root / name).read_text(encoding='utf-8')
    html = html.replace(f'<link rel="stylesheet" href="{name}">', f'<style>{css}</style>')
for name in ('catalog.js','app.js'):
    html = html.replace(f'<script defer src="{name}"></script>', '')
    code = (root / name).read_text(encoding='utf-8')
    scripts.append(f'<script>{code}</script>')
output.parent.mkdir(parents=True, exist_ok=True)
output.write_text(html.replace('</body>', '\n'.join(scripts)+'</body>'), encoding='utf-8')
