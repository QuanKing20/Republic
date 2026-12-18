"""Build a comparison-only CH42 package beside CH40/V8.1: copies dist/ChamberCH40/Game to dist/ChamberCH42/Game and appends
ch42.css/ch42.js. V8.1 and CH40 are read, never modified. Default variants are off (= exact V8.1)."""
from pathlib import Path
import shutil, hashlib, json, subprocess as sp
here = Path(__file__).parent
src, dst = Path('dist/ChamberCH40/Game'), Path('dist/ChamberCH42/Game')
if not src.exists(): raise SystemExit('Build CH40 first: python3 tools/qa/comparison-ch40/build.py')
if dst.parent.exists(): shutil.rmtree(dst.parent)
shutil.copytree(src, dst)
shutil.copy(here / 'ch42.css', dst / 'src/ch42.css'); shutil.copy(here / 'info.css', dst / 'src/ch42-info.css'); shutil.copy(here / 'ch42.js', dst / 'src/ch42.js')
idx = dst / 'index.html'; h = idx.read_text(encoding='utf8')
assert '<script src="src/main.js"></script>' in h and '</head>' in h
h = h.replace('</head>', '<link rel="stylesheet" href="src/ch42.css">\n<link rel="stylesheet" href="src/ch42-info.css">\n</head>', 1)
h = h.replace('<script src="src/main.js"></script>', '<script src="src/ch42.js"></script>\n<script src="src/main.js"></script>', 1)
idx.write_text(h, encoding='utf8')
meta = {'name': 'CH42 creator comparison', 'baseCH40Index': hashlib.sha256((src / 'index.html').read_bytes()).hexdigest(),
        'overlay': {f: hashlib.sha256((here / f).read_bytes()).hexdigest() for f in ['ch42.css', 'info.css', 'ch42.js']},
        'repoHead': sp.check_output(['git', 'rev-parse', 'HEAD'], text=True).strip(),
        'default': 'off (exact V8.1 creator)', 'switch': '?ch42=A|B|off creator, ?ch42i=R Office/People/Stories, Alt+Shift+C'}
(dst.parent / 'CH42.json').write_text(json.dumps(meta, indent=1)); print(json.dumps(meta, indent=1))
