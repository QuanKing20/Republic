"""Build a comparison-only CH40 package beside V8.1: copies dist/ChamberV81/Game to dist/ChamberCH40/Game and appends
ch40.css/ch40.js. V8.1 (dist/ChamberV81) is read, never modified. Default variant is off (= exact V8.1)."""
from pathlib import Path
import shutil, hashlib, json, subprocess as sp
here = Path(__file__).parent
src, dst = Path('dist/ChamberV81/Game'), Path('dist/ChamberCH40/Game')
if not src.exists(): raise SystemExit('Build V8.1 first: python3 tools/qa/comparison-v8_1/build.py')
if dst.parent.exists(): shutil.rmtree(dst.parent)
shutil.copytree(src, dst)
shutil.copy(here / 'ch40.css', dst / 'src/ch40.css'); shutil.copy(here / 'ch40.js', dst / 'src/ch40.js')
idx = dst / 'index.html'; h = idx.read_text(encoding='utf8')
assert '<script src="src/main.js"></script>' in h and '</head>' in h
h = h.replace('</head>', '<link rel="stylesheet" href="src/ch40.css">\n</head>', 1)
h = h.replace('<script src="src/main.js"></script>', '<script src="src/ch40.js"></script>\n<script src="src/main.js"></script>', 1)
idx.write_text(h, encoding='utf8')
base = sp.check_output(['git', 'rev-parse', 'HEAD'], text=True).strip()
meta = {'name': 'CH40 desktop depth comparison', 'baseV81Index': hashlib.sha256((src / 'index.html').read_bytes()).hexdigest(),
        'overlay': {f: hashlib.sha256((here / f).read_bytes()).hexdigest() for f in ['ch40.css', 'ch40.js']}, 'repoHead': base,
        'default': 'off (exact V8.1)', 'switch': '?ch40=A|B|off, Alt+Shift+K'}
(dst.parent / 'CH40.json').write_text(json.dumps(meta, indent=1))
print(json.dumps(meta, indent=1))
