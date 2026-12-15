"""Create exactly one directly playable single-extraction comparison V3 ZIP with source pins and file hashes."""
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
scenes=['title','office','elections','press','poll','executive','legislature']
for w in [1280,1440]:
 for m in presets:
  for page in scenes:
   assert assets[f'Screens/{w}-{m}-{page}.jpg'], f'missing {w}-{m}-{page}'
 for leg in ['original','M1','M2','A','B']:
  assert assets[f'Screens/{w}-leg-{leg}.jpg'], f'missing leg-{leg}'
 for ex in ['original','a','b']:
  assert assets[f'Screens/{w}-exec-{ex}.jpg'], f'missing exec-{ex}'
 for chamber in ['ca-elections-D','ca-elections-E','ca-press-C','ca-press-D','ca-poll-C','ca-poll-D']:
  assert assets[f'Screens/{w}-{chamber}.jpg'], f'missing {chamber}'
sources=json.loads(assets['SOURCES.json'])
assert sources.get('schema')=='republic-graphics-comparison-v3'
assert sources['pins'].get('273')=='f8247bdd7da41d7ffff87f56fcd5bad0c8c07f1f'
assert sources['pins'].get('274')=='b24a51ba4a0dc5ec372cd41e6d6800541801fc90'
assert sources['pins'].get('277')=='7b9081342c17b983a06c089bed1fee769e2ca600'
assert sources['pins'].get('279')=='46a26c2a475d695bd3ae1c12295c306f1a5f65be'
assert sources['pending']['278-successor']['status']=='excluded_pending_release_and_review'
assert sources['namespace']['preview']=='republic.compare07.'
assert sources['namespace']['previousPreviews']==['republic.compare06.','republic.compare05.']
assert 'Game/src/exgov.js' in assets and 'Game/src/exgov.css' in assets
assert 'Game/src/comparison-v3.css' in assets
assert 'Game/src/elections.js' in assets
assert 'Game/src/chamber-art.js' in assets and 'Game/src/chamber-art.css' in assets
assert sources['chamberArt']['cReference']['head']=='9c2b61e0a7c558863b8dfaa62545a84e3a303156'
assert sources['chamberArt']['treatments']['elections']['D']=='Chamber Console'
assets['READ ME.txt']=f"""Republic | Graphics comparison V3 | {head}
Extract the entire ZIP once. Open START HERE.html in desktop Chrome or Edge.
Click a screenshot to enlarge it. Choose Play suggested dark or a preset.
Use Designs or Alt+G to compare during play. No reload is needed.
Design groups: Opening, Navigation, Elections (A/B/C + D/E Chamber Console/Folio), Press (Print/Broadcast + C/D Chamber Gallery/Folio), Legislature (Original/M1/M2/A/B), Executive (Original/A/B). FB2 CHAMBER 02 adds the scoped plate-free Elections Console/Folio and news-room Gallery/Folio treatments and their gallery.
Separate preview slots use republic.compare07 in this browser; your normal saves and earlier previews (compare06 and compare05) are untouched. Browser quota is shared.
Back up your usual careers. Import copies from Load career, or Designs -> Import previous preview save for compare06/compare05 slots.
Export before moving folders. Original restores presentation only; campaign corrections apply across presets.
Included: reviewed Elections refinement (#273), Legislature reconstruction (#274) with safe render-bounding, Executive refinement (#277), and FB2 CHAMBER 02 scoped art-coherence treatments (Elections D/E, Press/Poll Watch C/D).
At 1280x720 the comparison puts the Elections campaign desk first so fundraising and advertising controls sit above the command bar.
FB2's Election Night successor is not included: it had no released fixed exact revision with independent security/QA review at build time.
Internal visual review only. Career holdout remains blocked. No production merge.
See MANIFEST.json for the exact revision, source pins and SHA-256 of every payload file.
""".encode()
manifest=dict(schema="republic-graphics-comparison-v3",revision=head,inputs=sources,entry='START HERE.html',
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
