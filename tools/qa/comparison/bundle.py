"""Create exactly one directly playable single-extraction comparison V2 ZIP with source pins and file hashes."""
from pathlib import Path
import subprocess as sp,sys,json,hashlib,zipfile
root=Path('dist/Comparison')
head=sp.check_output(['git','rev-parse','HEAD'],text=True).strip()
if sp.check_output(['git','status','--porcelain']).strip(): raise ValueError('Uncommitted changes')
assets={}
for p in sorted(root.rglob('*')):
 if p.is_symlink(): raise ValueError(p)
 if p.is_file():
  k=p.relative_to(root).as_posix()
  if not (k.startswith(('Game/','Screens/')) or k in ['SOURCES.json','START HERE.html']): raise ValueError(k)
  data=p.read_bytes()
  if k=='START HERE.html': data=data.replace(b'REVISION_ID',head[:12].encode())
  if k.lower().endswith('.zip') or data.startswith(b'PK\x03\x04'): raise ValueError(k)
  assets[k]=data
presets=['original','ink','studio','dusk']
scenes=['title','office','elections','press','poll','legislature']
for w in [1280,1440]:
 for m in presets:
  for page in scenes:
   assert assets[f'Screens/{w}-{m}-{page}.jpg'], f'missing {w}-{m}-{page}'
 for leg in ['original','M1','M2','A','B']:
  assert assets[f'Screens/{w}-leg-{leg}.jpg'], f'missing leg-{leg}'
sources=json.loads(assets['SOURCES.json'])
assert sources.get('schema')=='federalis-graphics-comparison-v2'
assert sources['pins'].get('273')=='f8247bdd7da41d7ffff87f56fcd5bad0c8c07f1f'
assert sources['pins'].get('274')=='b24a51ba4a0dc5ec372cd41e6d6800541801fc90'
assets['READ ME.txt']=f"""Federalis | Graphics comparison V2 | {head}
Extract the entire ZIP once. Open START HERE.html in desktop Chrome or Edge.
Click a screenshot to enlarge it. Choose Play suggested dark or a preset.
Use Designs or Alt+G to compare during play. No reload is needed.
Design groups: Opening, Navigation, Elections (A/B/C), Press (Print/Broadcast), Legislature (Original/M1/M2/A/B).
Separate preview slots use federalis.compare06 in this browser; your normal saves are untouched. Browser quota is shared.
Back up your usual careers. Import copies from Load career, or Designs -> Import previous preview save for federalis.compare05 slots.
Export before moving folders. Original restores presentation only; campaign corrections apply across presets.
Included: reviewed Elections refinement (#273) and Legislature reconstruction (#274).
Executive alternatives (#272) remain pending release and independent review.
Internal visual review only. Career holdout remains blocked. No production merge.
See MANIFEST.json for the exact revision, source pins and SHA-256 of every payload file.
""".encode()
manifest=dict(schema="federalis-graphics-comparison-v2",revision=head,inputs=sources,entry='START HERE.html',
              payloadFiles=len(assets)+1,
              sha256={k:hashlib.sha256(v).hexdigest() for k,v in assets.items()})
assets['MANIFEST.json']=json.dumps(manifest,indent=2).encode()
dest=Path(sys.argv[1])
with zipfile.ZipFile(dest,'x') as z:
 for k,v in sorted(assets.items()):z.writestr(zipfile.ZipInfo(k),v,compress_type=zipfile.ZIP_DEFLATED,compresslevel=6)
with zipfile.ZipFile(dest) as z:
 assert z.testzip() is None and len(z.namelist())==len(assets)
 assert all(hashlib.sha256(z.read(k)).hexdigest()==v for k,v in manifest['sha256'].items())
 assert not any(n.lower().endswith('.zip') for n in z.namelist())
print(head,len(assets),hashlib.sha256(dest.read_bytes()).hexdigest())
