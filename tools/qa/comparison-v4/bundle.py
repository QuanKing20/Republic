"""Create exactly one directly playable single-extraction comparison V4 ZIP with source pins and file hashes."""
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
scenes=['title','office','elections','press','poll','executive','legislature','night']
for w in [1280,1440]:
 for m in presets:
  for page in scenes:
   assert assets.get(f'Screens/{w}-{m}-{page}.jpg'), f'missing {w}-{m}-{page}'
 for leg in ['original','M1','M2','A','B']:
  assert assets.get(f'Screens/{w}-leg-{leg}.jpg'), f'missing leg-{leg}'
 for ex in ['original','a','b']:
  assert assets.get(f'Screens/{w}-exec-{ex}.jpg'), f'missing exec-{ex}'
 for night in ['original','a','b']:
  assert assets.get(f'Screens/{w}-night-{night}.jpg'), f'missing night-{night}'
sources=json.loads(assets['SOURCES.json'])
assert sources.get('schema')=='federalis-graphics-comparison-v4'
assert sources['pins'].get('273')=='f8247bdd7da41d7ffff87f56fcd5bad0c8c07f1f'
assert sources['pins'].get('274')=='b24a51ba4a0dc5ec372cd41e6d6800541801fc90'
assert sources['pins'].get('277')=='7b9081342c17b983a06c089bed1fee769e2ca600'
assert sources['pins'].get('279')=='46a26c2a475d695bd3ae1c12295c306f1a5f65be'
assert sources['pins'].get('283')=='aa78b7dcd5bc3dd27a3a31687405d23d9a7ab7df'
assert sources['pins'].get('281')=='c0f9bac6d27e95f2192f725cfd7cf8c4e6f2de96'
assert sources['pins'].get('284')=='79e732ca06a77dc5ec2020216ad8f72ecd5db10e'
assert sources['securityClosure']['pr']==284 and sources['securityClosure']['head']=='79e732ca06a77dc5ec2020216ad8f72ecd5db10e'
assert sources['securityClosure']['status']=='released_external'
assert sources['pending']['272']['status']=='superseded_by_277'
assert sources['pending']['278']['status']=='superseded_by_281'
assert sources['pending']['281']['status']=='integrated_preview_only_runtime'
assert sources['namespace']['preview']=='federalis.compare08.'
assert sources['namespace']['previousPreviews']==['federalis.compare07.','federalis.compare06.','federalis.compare05.']
assert 'Game/src/exgov.js' in assets and 'Game/src/exgov.css' in assets
assert 'Game/src/nightview.js' in assets and 'Game/src/night.css' in assets
assert 'Game/src/comparison-v4.css' in assets
assert 'Game/src/elections.js' in assets
assert not any(('old-save.js' in k or 'courts-judicial-classification' in k) for k in assets)
assets['READ ME.txt']=f"""Federalis | Graphics comparison V4 | {head}
Extract the entire ZIP once. Open START HERE.html in desktop Chrome or Edge.
Click a screenshot to enlarge it. Choose Play suggested dark or a preset.
Use Designs or Alt+G to compare during play. No reload is needed.
Design groups: Opening, Navigation, Elections (A/B/C), Press (Print/Broadcast), Legislature (Original/M1/M2/A/B), Executive (Original/A/B), Election night (Original/A/B).
Separate preview slots use federalis.compare08 in this browser; your normal saves and earlier previews (compare07, compare06 and compare05) are untouched. Browser quota is shared.
Back up your usual careers. Import copies from Load career, or Designs -> Import previous preview save for compare07/compare06/compare05 slots.
Export before moving folders. Original restores presentation only; campaign corrections apply across presets.
Included: reviewed Elections refinement (#273), Legislature reconstruction (#274) with render-bounding reviewed for keyboard focus, screen reader semantics and scrolling, Executive refinement (#277), and Election Night Original/A/B (#281) as a preview-only runtime delta.
At 1280x720 the comparison puts the Elections campaign desk first so fundraising and advertising controls sit above the command bar.
#281 developer preview tooling is excluded. FB2 desktop security closure #284 (79e732ca) is released externally and fixes four inherited base test/tool findings; those fixed test/tool files are outside this package. Production security clearance requires owner integration of #284 and is not claimed here.
Career holdout remains blocked. Internal visual review only. No production merge.
See MANIFEST.json for the exact revision, source pins and SHA-256 of every payload file.
""".encode()
manifest=dict(schema="federalis-graphics-comparison-v4",revision=head,inputs=sources,entry='START HERE.html',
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
