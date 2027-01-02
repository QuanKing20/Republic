"""Layer the CH58 cross-screen finish overlay over the verified V8.4.1 build (dist/ChamberV841).

Run `python3 tools/qa/comparison-v8_4_1/build.py` first (it creates dist/ChamberV841). This script copies that
tree to dist/ChamberV842, adds chamber-ch58.css/js after the last V8.4.1 overlay, and writes CH58.json with hashes.
Production src/, every V8.4.1 file and all earlier packages are untouched. The overlay is OFF unless ?ch58=on.
"""
from pathlib import Path
import shutil, hashlib, json
here = Path(__file__).parent
base, root = Path('dist/ChamberV841'), Path('dist/ChamberV842')
if not base.exists(): raise SystemExit('Build V8.4.1 first: python3 tools/qa/comparison-v8_4_1/build.py')
if root.exists(): raise SystemExit('Move the previous dist/ChamberV842 aside first')
shutil.copytree(base, root)
src = root / 'Game' / 'src'
sha = lambda b: hashlib.sha256(b).hexdigest()
for n in ['chamber-ch58.css', 'chamber-ch58.js']: shutil.copyfile(here / n, src / n)
idx = root / 'Game' / 'index.html'
h = idx.read_text(encoding='utf-8')
a, b = '<link rel="stylesheet" href="src/chamber-ch42-info.css">', '<script src="src/chamber-v84-a11y.js"></script>'
if h.count(a) != 1 or h.count(b) != 1: raise ValueError('index.html anchors changed')
h = h.replace(a, a + '\n<link rel="stylesheet" href="src/chamber-ch58.css">').replace(b, b + '\n<script src="src/chamber-ch58.js"></script>')
idx.write_text(h, encoding='utf-8')
sh = root / 'START HERE.html'
t = sh.read_text(encoding='utf-8')
note = '<section class="lock" aria-label="CH58 cross-screen finish"><small>Default off</small><p>V8.4.2 adds one switch: <code>?ch58=on</code> (or Alt+Shift+F in the game) applies the CH58 finish for the creator step bar and preview facts, Press edition numbers, Executive case lists and the Drafting action row. Example: <code>Game/index.html?look=dusk&amp;ch58=on</code>.</p></section>'
if t.count('</main>') >= 1: t = t.replace('</main>', note + '</main>', 1)
else: t = t.replace('</body>', note + '</body>', 1)
sh.write_text(t, encoding='utf-8')
(root / 'CH58.json').write_text(json.dumps({'schema': 'federalis-ch58-overlay/1', 'base': 'dist/ChamberV841',
  'overlay': {n: sha((here / n).read_bytes()) for n in ['chamber-ch58.css', 'chamber-ch58.js']},
  'switch': '?ch58=on|off, Alt+Shift+F', 'default': 'off'}, indent=1))
print('built', root)
