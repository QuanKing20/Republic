"""Create exactly one directly playable single-extraction Chamber Consolidated V8.4.1 ZIP with source pins and file hashes."""
from pathlib import Path
import subprocess as sp, sys, json, hashlib, zipfile
root = Path('dist/ChamberV841')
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
 for nat in ['national-A-nation', 'national-A-economy', 'national-A-energy', 'national-A-justice', 'national-A-history', 'national-B-nation']:
  assert assets.get(f'Screens/{w}-{nat}.jpg'), f'missing {nat}'
sources = json.loads(assets['SOURCES.json'])
assert sources.get('schema') == 'federalis-graphics-comparison-v8_4_1'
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
assert sources['pins'].get('v7r') == 'e1c3474e8ccd2aa9b0cd01934afe8762ad8e9f5b'
assert sources['pins'].get('301') == 'a0b8577ee60a0455a6e707a6938f8d9ae90d0b80'
assert sources['pins'].get('ch19') == 'b0e8203a6519f23cc7668857ae49bd101a2be53a'
assert sources['pins'].get('ch22') == '055c5c4ba0ca571cbecc894db7a48113a9994a49'
assert sources['pins'].get('ch27base') == 'e18805c086e50fcbec8b33a98bfa426f17d65900'
assert sources['pins'].get('ch27') == 'fe31296817858cc228562f36752520ec03d3d9d2'
assert sources['pins'].get('ch34base') == '156f6d1efd98c27453448afc173e7e9ff5dcf71f'
assert sources['pins'].get('ch34') == '7329462a4ae9f49b53a0fddbab5cd71c6bc6f83a'
assert sources['pins'].get('ch47base') == 'a123fd90a5824280687cce33259e7b43e8d21651'
assert sources['pins'].get('ch40') == '5b492b051a0186652116c2f6241fb549647ca990'
assert sources['pins'].get('ch47') == '12e991719b05b218d92ed6592dfe80b1caf5f23f'
assert sources['v81Predecessor']['head'] == '3bdc07f2b96939666c4f3e64745ba74b1f03846b'
assert sources['v82Predecessor']['head'] == '1c7f21ccc2cf7673ad13c6965641998ad5b1553c'
assert sources['v82Predecessor']['zip']['sha256'] == '01cca02b7d2d5168bbc35dd6f873497d7688bf37484b1c8c5dbdc1f37b34c385'
assert sources['v82Predecessor']['zip']['bytes'] == 38302489
assert sources['v83Predecessor']['head'] == 'a123fd90a5824280687cce33259e7b43e8d21651'
assert sources['v83Predecessor']['zip']['sha256'] == 'c399a6944329dab024965bb485481d8e19a8549c5c1eb80c20e329eb87fef7e5'
assert sources['v83Predecessor']['zip']['bytes'] == 38307403
assert sources['v81Predecessor']['zip']['sha256'] == '8a6de568960a9e61e3089149a7765000876d2e3963144cc7885f796f289a48f1'
assert sources['ch34Integration']['pr'] == 320 and sources['ch34Integration']['status'] == 'integrated_in_preview' and sources['ch34Integration']['releaseMarker'] is False
assert sources['ch34Integration']['defaultNational'].startswith('original')
assert sources['ch34Integration']['guidanceText'] == 'Work the legislation you have introduced, or draft a new proposal. A vote or signature is never guaranteed.'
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
assert sources['sourceIntegrity']['chamber'] == 18 and sources['sourceIntegrity']['pr'] == 305
assert sources['sourceIntegrity']['files']['src/natview.js']['ch19']['lfSha256'] == '539e4ab5e28eaab0f82ada47e1347adc230feb78e7c0a588f7e04b3665368d84'
assert sources['ch19Integration']['pr'] == 306 and sources['ch19Integration']['head'] == sources['pins']['ch19'] and sources['ch19Integration']['status'] == 'integrated_in_preview'
assert sources['ch19Integration']['a11yFix']['file'] == 'src/natview.js' and len(sources['ch19Integration']['a11yFix']['defects']) == 2
assert sources['ch19Integration']['ch27Integration']['pr'] == 312 and sources['ch19Integration']['ch27Integration']['commit'] == 'fe31296817858cc228562f36752520ec03d3d9d2'
assert sources['ch19Integration']['ch27Integration']['releaseMarker'] is False
assert sources['ch19Integration']['ch27Integration']['guidanceText'] == 'Work the legislation you have introduced, or draft a new proposal. A vote or signature is never guaranteed.'
assert sources['lanes']['national']['status'] == 'integrated_in_preview' and sources['lanes']['national']['pr'] == 306 and sources['lanes']['national']['head'] == sources['pins']['ch19']
assert [f['id'] for f in sources['graphicsReviewFixes']] == ['executive-selection-hierarchy', 'people-office-overlap', 'dispatch-rail-focus-overlay', 'dispatch-rail-pin-accessible-name', 'designs-dialog-auto-zoom', 'v82-perf-identity', 'v82-overlay-scope', 'v83-chart-accessibility', 'v84-creator-integration', 'v84-accessibility-closure']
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
assert sources['namespace']['preview'] == 'federalis.compare12.'
assert sources['namespace']['previousPreviews'] == ['federalis.compare11.', 'federalis.compare10.', 'federalis.compare09.', 'federalis.compare08.', 'federalis.compare07.', 'federalis.compare06.', 'federalis.compare05.']
assert sources['unifiedDesignControls']['fields'] == ['opening', 'shell', 'elections', 'press', 'legislature', 'executive', 'night', 'theme', 'people', 'courts', 'stories', 'laws', 'refine', 'national']
assert hashlib.sha256(assets['Game/src/opening.css']).hexdigest() == sources['openingC']['files']['opening.css']['sha256']
assert hashlib.sha256(assets['Game/src/opening.js']).hexdigest() == sources['openingC']['files']['opening.js']['previewSha256']
assert sources['openingC']['files']['opening.js']['sha256'] == 'c4eb1a9d302a2e99a1537a9a8564ab2ca04a6793ec29fc44d157930cac0acb30'
assert hashlib.sha256(assets['Game/assets/scenes/legislative-chamber.webp']).hexdigest() == sources['openingC']['files']['legislative-chamber.webp']['sha256']
for f in ['Game/src/chamber-adapter.js', 'Game/src/chamber-foundation.css', 'Game/src/chamber-lanes.js', 'Game/src/preview.js', 'Game/src/install.js', 'Game/src/chamber01.css', 'Game/src/chamber-art.css', 'Game/src/chamber-art.js', 'Game/src/people-courts.css', 'Game/src/stories-laws.css', 'Game/src/chamber-institutional.css', 'Game/src/chamber-institutional.js', 'Game/src/comparison-v8.css', 'Game/src/natview.js', 'Game/src/natview.css']:
 assert f in assets, f
assert hashlib.sha256(assets['Game/src/natview.js']).hexdigest() == sources['sourceIntegrity']['files']['src/natview.js']['lfSha256']
assert hashlib.sha256(assets['Game/src/natview.css']).hexdigest() == sources['sourceIntegrity']['files']['src/natview.css']['lfSha256']
assert hashlib.sha256(assets['Game/src/lg-floor.css']).hexdigest() == sources['ch19Integration']['ch27Integration']['packagedCssSha256']
for _k, _f in [('chamber-office-national.css', 'Game/src/chamber-office-national.css'), ('chamber-office-national.js', 'Game/src/chamber-office-national.js')]:
 assert hashlib.sha256(assets[_f]).hexdigest() == sources['ch34Integration']['overlaySha256'][_k]
 assert _f.replace('Game/', '') in assets['Game/index.html'].decode(), 'overlay not wired: ' + _f
_lg = assets['Game/src/lg-floor.css'].decode('utf8')
assert 'CH27/CH29: playability corrections' in _lg and '.career-brief-head p{display:none}' not in _lg
assert not any(('old-save.js' in k or 'courts-judicial-classification' in k or 'desktop-security-closure.test' in k) for k in assets)
assets['READ ME.txt'] = f"""Federalis | Chamber consolidated V8.4.1 | {head}
Extract the entire ZIP once. Open START HERE.html in desktop Chrome or Edge.
Click a screenshot to enlarge it. Choose Play suggested dark or a preset.
Use Designs or Alt+G to compare during play without reloading.
Design groups retained: Opening (Civic/Gazette/Chamber), Navigation (A Ledger, B Dispatch shared shell; earlier slate/top-nav prototypes), Elections (A/B/C/D/E), Press (Print/Broadcast/C/D), Legislature (Original/M1/M2/A/B), Executive (Original/A/B), Election night (Original/A/B), Chamber layer (Foundation/Chamber 01 A/B), People (Original/A/B), Courts (Original/A/B), Stories (Original/A/B), Laws & Draft (Original/A/B), Refinement (On/Classic A/B), National screens (Original/A/B).
New in V8.4.1 (CH51 accessibility closure over V8.4): one comparison overlay script (chamber-v84-a11y.js) makes the default-off creator preview pane (#pv) reachable by keyboard only while it actually scrolls at large zoom or emulation (axe scrollable-region-focusable), and adds no tab stop when it does not scroll. No visual design change, no production source edit, no new art; default stays off and all A/B/R switches are unchanged.
New in V8.4 (CH47 creator and information comparison over V8.3): #326 CH42 creator designs A 'Casting desk' and B 'Studio strip' (?ch42=A|B|off, Alt+Shift+C) and the refined R Office/People/Stories candidate (?ch42i=R, which switches CH40 A on) are integrated byte-exact with their #321 CH40 dependency (?ch40=A|B|off, Alt+Shift+K). All toggles default off; the default creator, information screens, national view and existing switches are unchanged. V8.3 CH43 chart/accessibility corrections, V8.2 CH34 overlay, CH34 Office choices, approved art and production source are preserved. #325 is not imported. R restores the Office press echo in a closed fold, the district sentence, People relationship legend/background and all outlet names; Stories hero is art-free while open cases keep their own scene. Creator A shows a candidate file checklist; B collapses the preview to a studio strip; both keep every fact, the same steps/handlers and painted portraits, and fix the Review dossier overlap.
New in V8.3 (CH43 chart and accessibility corrections over V8.2): the Office carry-pledge contrast failure is corrected under the foundation theme (the inherited .it fade opacity animation is disabled on Office decisions), the National A rank-strip accessible name includes its visible state abbreviation, the Energy generation legend fits inside the widened chart viewBox, History timeline and Nation rank-strip labels no longer clip at the viewBox bottom, and the History "Your career" voting-record filter select stays inside the viewport at 1280x720 with 200% real browser zoom. Production source, existing assets, the original national default and all V7/V8/V8.1/V8.2 packages are untouched. V8.2 (reviewed CH34 draft #320 overlay, head 7329462a; no release marker; no hosted checks): under the foundation theme the Office rail balance and whole-sentence/clamped paper excerpts replace the 150-character cut, and Nation, Economy, Energy, Justice and History get optional painted headers from existing approved plates when National A/B is already chosen. Every preset and the default national screens stay Original, and the unique Legislature guidance warning is preserved. The CH37 Energy band offset correction (86px) avoids title/pictogram overlap at 2560 auto-zoom.
New in V8: the CH19 national intelligence screens (PR #306 draft head b0e8203a; no release marker published), refined by CH22 (PR #309 draft head 055c5c4b; no release marker published): Economy wide layout and value labels, Justice attrition table, History keyboard navigation and Nation spacing. Nation, Economy, Energy, Justice and History can be redrawn in A (Atlas, ledger, pipeline, timeline) or B (as A, with an equal-area state tile map). They are off by default, every V7 preset keeps National screens Original, and Designs and Settings share ST.nat. Rendering only reads the model. Two minimal V8 accessibility label fixes (metric rows and tile map) and the .nv-b scope fix are recorded over the exact CH22 source.
V8 source integrity: tests/chamber-v7.test.js pins canonical LF SHA-256 and Git blob hashes with -text attributes so fresh Windows and Linux checkouts preserve the same blobs; complete CRLF checkouts are accepted and canonicalized, while mixed line endings, lone CR, invalid UTF-8, tampered content and wrong blob pins are rejected. The three CH19 hooks over V7 ui.js, menu.js and index.html are the recorded minimal deltas; V7 base hashes are preserved in the manifest.
Opening C from exact #266 is byte-locked: opening.css, opening.js and legislative-chamber.webp are unchanged.
Separate preview slots use federalis.compare12 in this browser; your normal saves, V7 (compare11), V6 (compare10), V5 (compare09) and earlier previews (compare08, compare07, compare06, compare05) are untouched. Browser quota is shared.
Import copies from Load career, or Designs -> Import previous preview save for compare11/compare10/compare09/compare08/compare07/compare06/compare05 slots.
Included: exact #281 Election Night runtime, #273 Elections refinement, #274 Legislature with body-only render-bounding, #277 Executive refinement, integrated #284 security closure test/tool delta and #285 carry-decision fix, #287 Office A/B theme, #289 Elections D/E and Press/Poll C/D, #288 People/Courts A/B, CH05 b488f1a9 Stories/Laws/Drafting A/B, #291 Legislature/Executive institutional refinement with Classic A/B selectable, #294/#297 shared interface shell A/B with Settings sync and earlier prototype preservation, #293 career tab-switch scroll reset, #296 evidence closure, V8 CH19 national screens (PR #306 draft b0e8203a), CH22 national-screen refinement (PR #309 draft 055c5c4b) and the source-integrity fix. V7, V6 and V5 ZIPs and tooling remain preserved.
The People/Courts and Stories/Laws CSS use a deterministic body.chm -> body scope transform with one shared --ch-* token block so every design works under Original, Foundation and Chamber 01 themes. All alternatives remain review choices; no owner acceptance is inferred.
#295 and #299 experimental rulesets were not imported. Named career holdout remains a disclosed Node 22 issue and is not weakened. Internal consolidated preview only. No production merge, owner acceptance or production security clearance is claimed.
See MANIFEST.json for the exact revision, source pins and SHA-256 of every payload file.
""".encode()
for _k, _f in [('chamber-v83-charts.css', 'Game/src/chamber-v83-charts.css'), ('chamber-v83-charts.js', 'Game/src/chamber-v83-charts.js')]:
 assert hashlib.sha256(assets[_f]).hexdigest() == sources['ch43Integration']['overlaySha256'][_k]
 assert _f.replace('Game/', '') in assets['Game/index.html'].decode(), 'CH43 overlay not wired: ' + _f
assert sources['ch43Integration']['baseHead'] == '1c7f21ccc2cf7673ad13c6965641998ad5b1553c'
assert len(sources['ch43Integration']['corrections']) == 6
assert sources['ch47Integration']['head'] == '12e991719b05b218d92ed6592dfe80b1caf5f23f'
assert sources['ch47Integration']['ch40Head'] == '5b492b051a0186652116c2f6241fb549647ca990'
assert sources['ch47Integration']['baseHead'] == 'a123fd90a5824280687cce33259e7b43e8d21651'
assert sources['ch47Integration']['releaseMarker'] is False
for _k, _e in sources['ch47Integration']['sources'].items():
 assert hashlib.sha256(assets['Game/src/' + _k]).hexdigest() == _e['sha256'], 'CH47 overlay hash ' + _k
 assert _k in assets['Game/index.html'].decode(), 'CH47 overlay not wired: ' + _k
assert len(sources['ch47Integration']['sources']) == 5
assert sources['pins'].get('ch51base') == '08f66e3f02497f8b4f6b5b552387d9db3cb3c309'
assert sources['ch51Integration']['baseHead'] == '08f66e3f02497f8b4f6b5b552387d9db3cb3c309'
assert sources['ch51Integration']['releaseMarker'] is False
assert sources['ch51Integration']['sources']['chamber-v84-a11y.js']['sha256'] == '1a812ad8296d6735b54c7e446087942b200f824d2559a242d52543bb34caffca'
assert hashlib.sha256(assets['Game/src/chamber-v84-a11y.js']).hexdigest() == sources['ch51Integration']['sources']['chamber-v84-a11y.js']['sha256']
assert 'chamber-v84-a11y.js' in assets['Game/index.html'].decode(), 'CH51 overlay not wired: chamber-v84-a11y.js'
assert sources['v84Predecessor']['head'] == '08f66e3f02497f8b4f6b5b552387d9db3cb3c309'
assert sources['v84Predecessor']['zip']['sha256'] == 'a0987ff3ff2db9a29798400811234a64c56b982548232fe5d76f4e3b0bfe6be2'
assert sources['v84Predecessor']['zip']['bytes'] == 39655398
manifest = dict(schema='federalis-graphics-comparison-v8_4_1', revision=head, inputs=sources, entry='START HERE.html',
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
