"""Package the CH65 consolidated desktop comparison build into one extraction ZIP.

Usage: python tools/qa/ch65/package.py
Output: dist/Federalis-Consolidated-Desktop-Internal-1218.zip and docs/ch65/package.json.
Clearly labeled INTERNAL COMPARISON — NOT AN APPROVED RELEASE. No production source is included beyond the
game copy already built by tools/qa/ch65/build.js; original branches, gates and saves are untouched.
"""
from pathlib import Path
import zipfile, hashlib, json, tempfile
TEXT_EXT = {'.html', '.htm', '.css', '.js', '.mjs', '.cjs', '.json', '.txt', '.md', '.csv'}
FIXED_TIME = (2026, 12, 18, 0, 0, 0)
def norm_bytes(p, b):
    return b.replace(bytes([13, 10]), bytes([10])) if p.suffix.lower() in TEXT_EXT else b
def put(z, name, data):
    zi = zipfile.ZipInfo(name, date_time=FIXED_TIME)
    zi.compress_type = zipfile.ZIP_STORED
    zi.create_system = 3
    zi.external_attr = (0o100644 & 0xFFFF) << 16
    zi.flag_bits |= 0x800 if any(ord(c) > 127 for c in name) else 0
    z.writestr(zi, data)

ROOT = Path(__file__).resolve().parents[3]
SRC = ROOT / 'dist' / 'ChamberV845'
ZIP = ROOT / 'dist' / 'Federalis-Consolidated-Desktop-Internal-1218.zip'
TOP = 'Federalis-Consolidated-Desktop-Internal-1218'
DOC = ROOT / 'docs' / 'ch65' / 'package.json'
sha = lambda b: hashlib.sha256(b).hexdigest()
if not (SRC / 'Game' / 'index.html').exists():
    raise SystemExit('Build first: node tools/qa/ch65/build.js --force')
if ZIP.exists():
    ZIP.unlink()
files = []
sums = []
for p in sorted(SRC.rglob('*')):
    if p.is_file():
        rel = p.relative_to(SRC).as_posix()
        if rel.lower().endswith('.zip'):
            raise SystemExit('Nested ZIP is not allowed in package: ' + rel)
        data = norm_bytes(p, p.read_bytes())
        h = sha(data)
        files.append((rel, p, h, data))
        sums.append(f'{h}  {rel}')
readme = (ROOT / 'tools' / 'qa' / 'ch65' / 'PACKAGE-README.txt').read_text(encoding='utf8')
sums_txt = '\n'.join(sums) + '\n'
manifest = {
    'schema': 'federalis-ch65-package/1',
    'label': 'INTERNAL COMPARISON — NOT AN APPROVED RELEASE',
    'branch': 'freebuff/consolidated-desktop-comparison-1218',
    'base': 'bcaaafd0f857ba99747239e6de187e2673faaf83',
    'pinnedCh63': '1a05550fe7d56157602e775a67295b3f81260a7a',
    'files': len(files),
    'indexSha256': sha(norm_bytes(SRC / 'Game' / 'index.html', (SRC / 'Game' / 'index.html').read_bytes())),
    'launcherSha256': sha(norm_bytes(SRC / 'LAUNCH.html', (SRC / 'LAUNCH.html').read_bytes())),
}
with zipfile.ZipFile(ZIP, 'w', compression=zipfile.ZIP_STORED) as z:
    put(z, TOP + '/PACKAGE-README.txt', readme.encode('utf8'))
    put(z, TOP + '/PACKAGE-SHA256SUMS.txt', sums_txt.encode('utf8'))
    put(z, TOP + '/CH65-PACKAGE.json', (json.dumps(manifest, indent=1) + chr(10)).encode('utf8'))
    for rel, p, h, data in files:
        put(z, TOP + '/' + rel, data)
zip_bytes = ZIP.read_bytes()
zip_sha = sha(zip_bytes)
# verify by fresh extraction: every manifest file exists with the recorded hash and no nested ZIP exists
with tempfile.TemporaryDirectory(prefix='ch65-verify-') as td:
    with zipfile.ZipFile(ZIP) as z:
        z.extractall(td)
        names = z.namelist()
        nested = [n for n in names if n.lower().endswith('.zip')]
    bad = []
    for rel, _, h, _ in files:
        q = Path(td) / TOP / rel
        if not q.exists() or sha(q.read_bytes()) != h:
            bad.append(rel)
    if bad:
        raise SystemExit('Extracted package verification failed: ' + ', '.join(bad[:5]))
    if not (Path(td) / TOP / 'Game' / 'index.html').exists():
        raise SystemExit('Extracted package missing Game/index.html')
    if not (Path(td) / TOP / 'LAUNCH.html').exists():
        raise SystemExit('Extracted package missing LAUNCH.html')
    if nested:
        raise SystemExit('Nested ZIP files in package: ' + ', '.join(nested[:5]))
result = {**manifest, 'zip': ZIP.relative_to(ROOT).as_posix(), 'bytes': len(zip_bytes), 'sha256': zip_sha,
          'entries': len(names), 'verifiedExtractionFiles': len(files), 'badFiles': 0, 'nestedZips': 0,
          'contains': ['Game/ (V8.4.2 + CH59-R2 + CH52/CH63 + CH61-R1 + CH57/CH56/CH58/CH51 layers)', 'LAUNCH.html',
                       'CH65-MANIFEST.json', 'CH63-INHERITED.json', 'START HERE.html',
                       'INTERNAL-COMPARISON-NOT-FOR-RELEASE.txt', 'PACKAGE-README.txt', 'PACKAGE-SHA256SUMS.txt']}
DOC.parent.mkdir(parents=True, exist_ok=True)
DOC.write_text(json.dumps(result, indent=2) + '\n', encoding='utf8')
print(json.dumps(result, indent=1))
