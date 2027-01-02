"""Package the CH61 internal comparison build into one extraction ZIP with a manifest checksum.

Usage: python tools/qa/ch61/package.py
Output: dist/Federalis-Chamber-Consolidated-Internal-1218.zip and docs/ch61/package.json.
Clearly labeled INTERNAL COMPARISON — NOT AN APPROVED RELEASE. No production source is included beyond the
game copy already built by tools/qa/ch61/build.js; original branches, gates and saves are untouched.
"""
from pathlib import Path
import zipfile, hashlib, json, tempfile, shutil

ROOT = Path(__file__).resolve().parents[3]
SRC = ROOT / 'dist' / 'ChamberV84Consolidated'
ZIP = ROOT / 'dist' / 'Federalis-Chamber-Consolidated-Internal-1218.zip'
TOP = 'Federalis-Chamber-Consolidated-Internal-1218'
DOC = ROOT / 'docs' / 'ch61' / 'package.json'
sha = lambda b: hashlib.sha256(b).hexdigest()
if not (SRC / 'Game' / 'index.html').exists():
    raise SystemExit('Build first: node tools/qa/ch61/build.js')
if ZIP.exists():
    ZIP.unlink()
files = []
sums = []
for p in sorted(SRC.rglob('*')):
    if p.is_file():
        rel = p.relative_to(SRC).as_posix()
        h = sha(p.read_bytes())
        files.append((rel, p, h))
        sums.append(f'{h}  {rel}')
readme = (ROOT / 'tools' / 'qa' / 'ch61' / 'PACKAGE-README.txt').read_text(encoding='utf8')
sums_txt = '\n'.join(sums) + '\n'
manifest = {'schema': 'federalis-ch61-package/1', 'label': 'INTERNAL COMPARISON — NOT AN APPROVED RELEASE',
            'branch': 'freebuff/chamber-integrated-visual-review-1218', 'base': 'a78f29c4c2ed89e3c5971a58f9f09607d7660eee',
            'files': len(files), 'indexSha256': sha((SRC / 'Game' / 'index.html').read_bytes())}
with zipfile.ZipFile(ZIP, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=6) as z:
    z.writestr(TOP + '/PACKAGE-README.txt', readme)
    z.writestr(TOP + '/PACKAGE-SHA256SUMS.txt', sums_txt)
    z.writestr(TOP + '/CH61-PACKAGE.json', json.dumps(manifest, indent=1))
    for rel, p, h in files:
        z.write(p, TOP + '/' + rel)
zip_bytes = ZIP.read_bytes()
zip_sha = sha(zip_bytes)
# verify by fresh extraction: every manifest file exists with the recorded hash
with tempfile.TemporaryDirectory(prefix='ch61-verify-') as td:
    with zipfile.ZipFile(ZIP) as z:
        z.extractall(td)
        names = z.namelist()
    bad = []
    for rel, _, h in files:
        q = Path(td) / TOP / rel
        if not q.exists() or sha(q.read_bytes()) != h:
            bad.append(rel)
    if bad:
        raise SystemExit('Extracted package verification failed: ' + ', '.join(bad[:5]))
    if (Path(td) / TOP / 'Game' / 'index.html').exists() is False:
        raise SystemExit('Extracted package missing Game/index.html')
result = {**manifest, 'zip': ZIP.relative_to(ROOT).as_posix(), 'bytes': len(zip_bytes), 'sha256': zip_sha,
          'entries': len(names), 'verifiedExtractionFiles': len(files), 'badFiles': 0,
          'contains': ['Game/ (V8.4.1 + CH58 + consolidated default-off CH57/CH56 layers)', 'CH61-MANIFEST.json', 'CH58-INHERITED.json', 'START HERE.html', 'INTERNAL-COMPARISON-NOT-FOR-RELEASE.txt', 'PACKAGE-README.txt', 'PACKAGE-SHA256SUMS.txt']}
DOC.write_text(json.dumps(result, indent=2) + '\n', encoding='utf8')
print(json.dumps(result, indent=1))
