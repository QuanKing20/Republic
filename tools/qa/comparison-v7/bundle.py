"""Create exactly one directly playable single-extraction Chamber Consolidated V7 ZIP with source pins and file hashes."""
from pathlib import Path
import subprocess as sp, sys, json, hashlib, zipfile
root = Path('dist/ChamberV7')
head = sp.check_output(['git', 'rev-parse', 'HEAD'], text=True).strip()
if sp.check_output(['git', 'status', '--porcelain']).strip(): raise ValueError('Uncommitted changes')
assets = {}
for p in sorted(root.rglob('*')):
 if p.is_symlink(): raise ValueError(p)
 if p.is_file():
  k = p.relative_to(root).as_posix()
  if not (k.startswith(('Game/', 'Screens/')) or k in ['SOURCES.json', 'START HERE.html']): raise ValueError(k)
  data = p.read_bytes()
  if k == 'START HERE.html': data = data.replace(b'REVISION_ID', head[:12].encode())
  if k.lower().endswith('.zip') or data.startswith(b'PK\x03\x04'): raise ValueError(k)
  assets[k] = data
presets = ['original', 'ink', 'studio', 'dusk']
scenes = ['title', 'office', 'elections', 'press', 'poll', 'executive', 'legislature', 'night']
for w in [1280, 1440]:
 for m in presets:
  for page in scenes:
   assert assets.get(f'Screens/{w}-{m}-{page}.jpg'), f'missing {w}-{m}-{page}'
 for page in scenes:
  assert assets.get(f'Screens/{w}-foundation-{page}.jpg'), f'missing foundation-{page}'
 for leg in ['original', 'M1', 'M2', 'A', 'B']:
  assert assets.get(f'Screens/{w}-leg-{leg}.jpg'), f'missing leg-{leg}'
 for ex in ['original', 'a', 'b']:
  assert assets.get(f'Screens/{w}-exec-{ex}.jpg'), f'missing exec-{ex}'
 for night in ['original', 'a', 'b']:
  assert assets.get(f'Screens/{w}-night-{night}.jpg'), f'missing night-{night}'
 for ch in ['chamber-a-office', 'chamber-b-office', 'elections-D', 'elections-E', 'press-C', 'press-D', 'poll-C', 'poll-D']:
  assert assets.get(f'Screens/{w}-{ch}.jpg'), f'missing {ch}'
 for lane in ['people-A', 'people-B', 'courts-A', 'courts-B', 'stories-A', 'stories-B', 'laws-A', 'laws-B', 'draft-A', 'draft-B', 'leg-A-classic', 'exec-a-classic']:
  assert assets.get(f'Screens/{w}-{lane}.jpg'), f'missing {lane}'
 for extra in ['shell-a-office', 'shell-b-office', 'foundation-executive-b']:
  assert assets.get(f'Screens/{w}-{extra}.jpg'), f'missing {extra}'
sources = json.loads(assets['SOURCES.json'])
assert sources.get('schema') == 'federalis-graphics-comparison-v7'
assert sources['pins'].get('286') == 'd8ba303724e1a4ecb9200b8ad5a18474b6da8274'
assert sources['pins'].get('266') == '9c2b61e0a7c558863b8dfaa62545a84e3a303156'
assert sources['pins'].get('283') == 'aa78b7dcd5bc3dd27a3a31687405d23d9a7ab7df'
assert sources['pins'].get('281') == 'c0f9bac6d27e95f2192f725cfd7cf8c4e6f2de96'
assert sources['pins'].get('284') == '79e732ca06a77dc5ec2020216ad8f72ecd5db10e'
assert sources['pins'].get('285') == 'f0adfc9834b11cdc342d61ab4e2223da0193254e'
assert sources['pins'].get('287') == '529e9109adaa7ffd057e1694889d9330bdd1f69c'
assert sources['pins'].get('289') == '839fbfa1567f5dee7275219ed57f3c6d14489b67'
assert sources['pins'].get('288') == 'eed83de2ff525ec22c005cbb52bfbbb640afafc2'
assert sources['pins'].get('ch05') == 'b488f1a9bb71e36896d1a9832631f3ab3c63ddbf'
assert sources['pins'].get('291') == '86cba824b1a40a801fd003c285edb5bb4aa4e2c1'
assert sources['pins'].get('v5') == 'db53b58f72a5ec0a0b09a1e314c99d9ba6044775'
assert sources['pins'].get('v6') == 'a7886c038996f8bf8387b0b150f49980ef3cb253'
assert sources['pins'].get('294') == '41c07b10601ee0aa509d675022e508b6ee922e45'
assert sources['pins'].get('297') == '7fd947f2ce32f3ea87aef55d1cf54cc3760f9d5f'
assert sources['pins'].get('293') == 'b6ea8344a8f8b7e6a52c5f5e40ef98b91e119461'
assert sources['pins'].get('296') == '57a8a2055a306a78dde3646d87a11ba229951bb7'
assert sources['securityClosure']['pr'] == 284 and sources['securityClosure']['status'] == 'integrated_on_branch'
assert sources['carryFix']['pr'] == 285 and sources['carryFix']['status'] == 'integrated_on_branch'
assert sources['openingC']['commit'] == sources['pins']['266']
assert sources['lanes']['schema'] == 'federalis.chamber-lanes/2'
assert sources['lanes']['theme']['status'] == 'integrated_in_preview' and sources['lanes']['art']['status'] == 'integrated_in_preview'
assert sources['lanes']['peopleCourts']['status'] == 'integrated_in_preview' and sources['lanes']['storiesLaws']['status'] == 'integrated_in_preview'
assert sources['lanes']['institutional']['status'] == 'integrated_in_preview'
assert sources['lanes']['shell']['status'] == 'integrated_in_preview' and sources['lanes']['shell']['prs'] == [294, 297]
assert sources['shellIntegration']['head'] == sources['pins']['297'] and sources['shellIntegration']['status'] == 'integrated_in_preview'
assert sources['careerNavigationIntegration']['pr'] == 293 and sources['careerNavigationIntegration']['status'] == 'integrated_on_branch'
assert sources['careerNavigationIntegration']['evidenceClosure']['pr'] == 296 and sources['careerNavigationIntegration']['evidenceClosure']['status'] == 'integrated_on_branch'
assert len(sources['graphicsReviewFixes']) == 5 and sources['graphicsReviewFixes'][0]['id'] == 'executive-selection-hierarchy' and sources['graphicsReviewFixes'][2]['id'] == 'dispatch-rail-focus-overlay' and sources['graphicsReviewFixes'][4]['id'] == 'designs-dialog-auto-zoom'
assert sources['chamber01Integration']['pr'] == 287 and sources['chamber01Integration']['status'] == 'integrated_in_preview'
assert sources['chamber02Integration']['pr'] == 289 and sources['chamber02Integration']['status'] == 'integrated_in_preview'
assert sources['peopleCourtsIntegration']['pr'] == 288 and sources['peopleCourtsIntegration']['status'] == 'integrated_in_preview'
assert sources['storiesLawsIntegration']['head'] == 'b488f1a9bb71e36896d1a9832631f3ab3c63ddbf' and sources['storiesLawsIntegration']['status'] == 'integrated_in_preview'
assert sources['institutionalIntegration']['pr'] == 291 and sources['institutionalIntegration']['status'] == 'integrated_in_preview'
assert hashlib.sha256(assets['Game/src/chamber01.css']).hexdigest() == '86934cf4bb025cb690865cb400ccba365fc854c3d6606b5f6ad33037208092ba'
assert hashlib.sha256(assets['Game/src/chamber-art.css']).hexdigest() == sources['lanes']['art']['files']['tools/qa/chamber-art-coherence/chamber-art.css']['transferredSha256']
assert hashlib.sha256(assets['Game/src/chamber-art.js']).hexdigest() == sources['lanes']['art']['files']['tools/qa/chamber-art-coherence/chamber-art.js']['transferredSha256']
assert hashlib.sha256(assets['Game/src/people-courts.css']).hexdigest() == sources['peopleCourtsIntegration']['transferredSha256']
assert hashlib.sha256(assets['Game/src/stories-laws.css']).hexdigest() == sources['storiesLawsIntegration']['transferredSha256']
for name in ['chamber-institutional.css', 'chamber-institutional.js']:
 assert hashlib.sha256(assets['Game/src/' + name]).hexdigest() == sources['institutionalIntegration']['files']['tools/qa/chamber-institutional-refinement/' + name]['transferredSha256']
assert sources['namespace']['preview'] == 'federalis.compare11.'
assert sources['namespace']['previousPreviews'] == ['federalis.compare10.', 'federalis.compare09.', 'federalis.compare08.', 'federalis.compare07.', 'federalis.compare06.', 'federalis.compare05.']
assert sources['unifiedDesignControls']['fields'] == ['opening', 'shell', 'elections', 'press', 'legislature', 'executive', 'night', 'theme', 'people', 'courts', 'stories', 'laws', 'refine']
assert hashlib.sha256(assets['Game/src/opening.css']).hexdigest() == sources['openingC']['files']['opening.css']['sha256']
assert hashlib.sha256(assets['Game/src/opening.js']).hexdigest() == sources['openingC']['files']['opening.js']['previewSha256']
assert sources['openingC']['files']['opening.js']['sha256'] == 'c4eb1a9d302a2e99a1537a9a8564ab2ca04a6793ec29fc44d157930cac0acb30'
assert hashlib.sha256(assets['Game/assets/scenes/legislative-chamber.webp']).hexdigest() == sources['openingC']['files']['legislative-chamber.webp']['sha256']
for f in ['Game/src/chamber-adapter.js', 'Game/src/chamber-foundation.css', 'Game/src/chamber-lanes.js', 'Game/src/preview.js', 'Game/src/install.js', 'Game/src/chamber01.css', 'Game/src/chamber-art.css', 'Game/src/chamber-art.js', 'Game/src/people-courts.css', 'Game/src/stories-laws.css', 'Game/src/chamber-institutional.css', 'Game/src/chamber-institutional.js', 'Game/src/comparison-v7.css']:
 assert f in assets, f
assert not any(('old-save.js' in k or 'courts-judicial-classification' in k or 'desktop-security-closure.test' in k) for k in assets)
assets['READ ME.txt'] = f"""Federalis | Chamber consolidated V7 | {head}
Extract the entire ZIP once. Open START HERE.html in desktop Chrome or Edge.
Click a screenshot to enlarge it. Choose Play suggested dark or a preset.
Use Designs or Alt+G to compare during play without reloading.
Design groups retained: Opening (Civic/Gazette/Chamber), Navigation (A Ledger, B Dispatch shared shell; earlier slate/top-nav prototypes), Elections (A/B/C/D/E), Press (Print/Broadcast/C/D), Legislature (Original/M1/M2/A/B), Executive (Original/A/B), Election night (Original/A/B), Chamber layer (Foundation/Chamber 01 A/B), People (Original/A/B), Courts (Original/A/B), Stories (Original/A/B), Laws & Draft (Original/A/B), Refinement (On/Classic A/B).
Opening C from exact #266 is byte-locked: opening.css, opening.js and legislative-chamber.webp are unchanged.
Separate preview slots use federalis.compare11 in this browser; your normal saves, V6 (compare10), V5 (compare09) and earlier previews (compare08, compare07, compare06, compare05) are untouched. Browser quota is shared.
Import copies from Load career, or Designs -> Import previous preview save for compare10/compare09/compare08/compare07/compare06/compare05 slots.
Included: exact #281 Election Night runtime, #273 Elections refinement, #274 Legislature with body-only render-bounding, #277 Executive refinement, integrated #284 security closure test/tool delta and #285 carry-decision fix, #287 Office A/B theme, #289 Elections D/E and Press/Poll C/D, #288 People/Courts A/B, CH05 b488f1a9 Stories/Laws/Drafting A/B, #291 Legislature/Executive institutional refinement with Classic A/B selectable, #294/#297 shared interface shell A/B with Settings sync and earlier prototype preservation, #293 career tab-switch scroll reset, and #296 evidence closure. V6 ZIP and tooling remain preserved.
The People/Courts and Stories/Laws CSS use a deterministic body.chm -> body scope transform with one shared --ch-* token block so every design works under Original, Foundation and Chamber 01 themes. All alternatives remain review choices; no owner acceptance is inferred.
The V6 and V5 packages and ZIPs are preserved separately. #295 and #299 experimental rulesets were not imported. Named career holdout remains a disclosed Node 22 issue and is not weakened. Internal consolidated preview only. No production merge, owner acceptance or production security clearance is claimed.
See MANIFEST.json for the exact revision, source pins and SHA-256 of every payload file.
""".encode()
manifest = dict(schema='federalis-graphics-comparison-v7', revision=head, inputs=sources, entry='START HERE.html',
                payloadFiles=len(assets) + 1, sha256={k: hashlib.sha256(v).hexdigest() for k, v in assets.items()})
assets['MANIFEST.json'] = json.dumps(manifest, indent=2).encode()
dest = Path(sys.argv[1])
with zipfile.ZipFile(dest, 'x') as z:
 for k, v in sorted(assets.items()): z.writestr(zipfile.ZipInfo(k), v, compress_type=zipfile.ZIP_DEFLATED, compresslevel=6)
with zipfile.ZipFile(dest) as z:
 assert z.testzip() is None and len(z.namelist()) == len(assets)
 assert all(hashlib.sha256(z.read(k)).hexdigest() == v for k, v in manifest['sha256'].items())
 assert not any(n.lower().endswith('.zip') for n in z.namelist())
print(head, len(assets), hashlib.sha256(dest.read_bytes()).hexdigest())
