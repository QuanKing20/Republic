"""Build the V3 comparison, then add the CHAMBER 06 refinement overlay.

The V3 builder stays unchanged. This wrapper only copies the scoped overlay into the built game and adds its
stylesheet and script at the end of the V3 load order. Run from the repository root:

    python tools/qa/chamber-institutional-refinement/build.py
"""
from pathlib import Path
import shutil
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[3]
HERE = Path(__file__).resolve().parent
DIST = ROOT / "dist" / "Comparison"

if DIST.exists():
    shutil.rmtree(DIST)

subprocess.run([sys.executable, "tools/qa/comparison-v3/build.py"], cwd=ROOT, check=True)

game = DIST / "Game"
src = game / "src"
for name in ("chamber-institutional.js", "chamber-institutional.css"):
    shutil.copyfile(HERE / name, src / name)

index = game / "index.html"
html = index.read_text(encoding="utf-8")
needle_css = '<link rel="stylesheet" href="src/comparison-v3.css">'
needle_js = '<script src="src/install.js"></script>'
if html.count(needle_css) != 1 or html.count(needle_js) != 1:
    raise SystemExit("Unexpected V3 load order; refinement was not injected")
html = html.replace(needle_css, needle_css + '\n<link rel="stylesheet" href="src/chamber-institutional.css">')
html = html.replace(needle_js, needle_js + '\n<script src="src/chamber-institutional.js"></script>')
index.write_text(html, encoding="utf-8")
print("built", DIST)
