"""Assemble the CHAMBER 07 (V6) consolidated preview from pinned reviewed Git blobs.

Run from a clean checkout with all pinned commits available. Nothing is merged: the game is copied by
tools/package.js and the reviewed design files are read from the named commits below. V5 remains untouched at its
own tooling and ZIP. V6 keeps the shared theme/view adapter boundary, transfers released #287/#289/#288/CH05/#291
through pinned blobs with explicit deterministic transforms where recorded, and uses one unified Designs panel.
"""
from pathlib import Path
import subprocess as sp, shutil, json, hashlib
here = Path(__file__).parent
pins = {
 '264': '145e968aa46f916a3ae4a51c2b2bff29cf031a03',
 '266': '9c2b61e0a7c558863b8dfaa62545a84e3a303156',
 '267': 'bb75ba218fd497dfd9bb4330200fe9c8b09316b9',
 '268': 'fb858015070153dd48ec737e30707c445f654cdf',
 '269': 'fe9540c76d124f816c214890d344476cb5b57707',
 '270': 'b6bdc24106ea62252ac7df640f6f5ddd7d3a37aa',
 '273': 'f8247bdd7da41d7ffff87f56fcd5bad0c8c07f1f',
 '274': 'b24a51ba4a0dc5ec372cd41e6d6800541801fc90',
 '277': '7b9081342c17b983a06c089bed1fee769e2ca600',
 '279': '46a26c2a475d695bd3ae1c12295c306f1a5f65be',
 '283': 'aa78b7dcd5bc3dd27a3a31687405d23d9a7ab7df',
 '286': 'd8ba303724e1a4ecb9200b8ad5a18474b6da8274',
 '281': 'c0f9bac6d27e95f2192f725cfd7cf8c4e6f2de96',
 '284': '79e732ca06a77dc5ec2020216ad8f72ecd5db10e',
 '285': 'f0adfc9834b11cdc342d61ab4e2223da0193254e',
 '287': '529e9109adaa7ffd057e1694889d9330bdd1f69c',
 '289': '839fbfa1567f5dee7275219ed57f3c6d14489b67',
 '288': 'eed83de2ff525ec22c005cbb52bfbbb640afafc2',
 'ch05': 'b488f1a9bb71e36896d1a9832631f3ab3c63ddbf',
 '291': '86cba824b1a40a801fd003c285edb5bb4aa4e2c1',
 'v5': 'db53b58f72a5ec0a0b09a1e314c99d9ba6044775'}
security_files = ['tests/courts-judicial-classification.test.js', 'tests/desktop-security-closure.test.js', 'tools/qa/save/old-save.js']
pending = {
 '293': {'pr': 293, 'head': 'b6ea8344a8f8b7e6a52c5f5e40ef98b91e119461', 'status': 'awaiting_qualification',
         'reason': 'FB2 career-interface recovery (tab scroll restore, evidence closure) is not yet qualified; not imported into V6 and no competing correction is made.'},
 '294': {'pr': 294, 'head': '41c07b10601ee0aa509d675022e508b6ee922e45', 'status': 'awaiting_qualification',
         'reason': 'Claude CH08/CH11 shared shell A/B is not yet qualified; not imported into V6.'}
}
def blob(pr, name):
 return sp.check_output(['git', 'show', pins[str(pr)] + ':' + name]).decode()
def raw_blob(pr, name):
 return sp.check_output(['git', 'show', pins[str(pr)] + ':' + name])
def patch(s, a, b):
 if s.count(a) != 1: raise ValueError(a)
 return s.replace(a, b)
def write(file, s): file.write_bytes(s.encode())
def changed(a, b, paths):
 out = sp.check_output(['git', 'diff', '--name-only', pins[a], pins[b], '--'] + paths).decode().splitlines()
 return set(x.strip() for x in out if x.strip())
def commit(pr):
 head = sp.check_output(['git', 'rev-parse', '--verify', pins[str(pr)] + '^{commit}'], text=True).strip()
 if head != pins[str(pr)]: raise ValueError('Unexpected #' + str(pr) + ' head')
 return head
def release(pr, branch):
 commit(pr)
 marker = sp.check_output(['git', 'log', '-1', '--format=%s', pins[str(pr)]], text=True)
 if '\"action\":\"release\"' not in marker or ('\"branch\":\"' + branch + '\"') not in marker: raise ValueError('Unexpected #' + str(pr) + ' release marker')
def sha(data): return hashlib.sha256(data).hexdigest()

# Verify the exact scoped reviewed deltas before composing them.
if changed('270', '273', ['src', 'index.html']) != {'src/elections.css', 'src/elections.js'}: raise ValueError('Unexpected #273 runtime scope')
if changed('264', '274', ['src', 'index.html']) != {'index.html', 'src/legislature.css', 'src/legislature.js', 'src/menu.js', 'src/ui.js'}: raise ValueError('Unexpected #274 runtime scope')
if changed('279', '277', ['src', 'index.html']) != {'src/career.js', 'src/office.js', 'src/exgov.css', 'src/exgov.js'}: raise ValueError('Unexpected #277 scoped delta')
release(277, 'claude/graphics-executive-refine-1215')
if changed('264', '281', ['src', 'index.html']) != {'index.html', 'src/night.css', 'src/nightview.js'}: raise ValueError('Unexpected #281 runtime scope')
release(281, 'freebuff/election-night-gate-closure-1215')
for f in ['src/nightview.js', 'src/night.css']:
 if Path(f).read_text(encoding='utf8') != blob(281, f): raise ValueError('Branch runtime differs from #281: ' + f)
# #284 security closure: exact three-file test/tool delta, no runtime change. Integrated on this branch.
if changed('281', '284', ['src', 'index.html']): raise ValueError('Unexpected #284 runtime scope')
release(284, 'freebuff/desktop-security-closure-1215')
if changed('281', '284', ['tests', 'tools']) != set(security_files): raise ValueError('Unexpected #284 test/tool scope')
for f in security_files:
 if not Path(f).exists() or Path(f).read_text(encoding='utf8') != blob(284, f): raise ValueError('Branch security closure differs from #284: ' + f)
# #285 missing legislative decision fix: one scoped line in src/screens.js plus QA-only parity tools/tests.
if changed('283', '285', ['src', 'index.html']) != {'src/screens.js'}: raise ValueError('Unexpected #285 runtime scope')
release(285, 'claude/career-action-parity-1215')
if Path('src/screens.js').read_text(encoding='utf8') != blob(285, 'src/screens.js'): raise ValueError('Branch screens.js differs from #285 carry fix')
# V4 base (#286) and V5 base (#292) are the predecessors; keep the comparison tooling present.
if not Path('tools/qa/comparison-v4/build.py').exists(): raise ValueError('Missing V4 comparison package on base branch')
if not Path('tools/qa/comparison-v5/build.py').exists(): raise ValueError('Missing V5 comparison package on base branch')
# Opening C lock: exact #266 files + plate.
lock = json.loads((here / 'opening-c-lock.json').read_text(encoding='utf8'))
if lock['schema'] != 'federalis.opening-c-lock/1' or lock['commit'] != pins['266']: raise ValueError('Opening C lock pin mismatch')
opening_bytes = {}
for name, info in lock['files'].items():
 data = raw_blob(266, info['source'])
 if sha(data) != info['sha256']: raise ValueError('Opening C pin hash mismatch: ' + name)
 actual_blob = sp.check_output(['git', 'rev-parse', pins['266'] + ':' + info['source']], text=True).strip()
 if actual_blob != info['gitBlob']: raise ValueError('Opening C git blob mismatch: ' + name)
 opening_bytes[name] = data
if sha(Path('assets/scenes/legislative-chamber.webp').read_bytes()) != lock['files']['legislative-chamber.webp']['sha256']:
 raise ValueError('Branch scene plate differs from the approved Opening C plate')
# Chamber lane handoffs: all published lanes are integrated through explicit adapters with pinned source blobs.
lanes = json.loads((here / 'lane-handoffs.json').read_text(encoding='utf8'))
if lanes['schema'] != 'federalis.chamber-lanes/2': raise ValueError('Unexpected lane contract schema')
for key, pr in (('theme', 287), ('art', 289), ('peopleCourts', 288), ('institutional', 291)):
 lane = lanes[key]
 if lane['status'] != 'integrated_in_preview' or lane.get('imported'): raise ValueError('Chamber lane must be integrated from a pinned published artifact: ' + key)
 if lane['pr'] != pr: raise ValueError('Unexpected lane identity: ' + key)
if lanes['theme']['branch'] != 'claude/chamber-design-system-1215' or lanes['art']['branch'] != 'freebuff/chamber-art-coherence-1215':
 raise ValueError('Unexpected legacy lane identity')
# #287 CHAMBER 01: released CSS is byte-exact; both Office alternatives move through the theme adapter boundary.
if commit(287) != pins['287']: raise ValueError('Unexpected #287 head')
for f in ['chamber/chamber.css', 'chamber/chamber.js', 'chamber/index.html', 'docs/chamber-01/README.md']: raw_blob(287, f)
if changed('283', '287', ['src', 'index.html']): raise ValueError('Unexpected #287 production scope')
if sha(raw_blob(287, 'chamber/chamber.css')) != lanes['theme']['files']['chamber/chamber.css']['sha256']: raise ValueError('Chamber 01 source hash mismatch')
if (here / 'chamber01.css').read_bytes() != raw_blob(287, 'chamber/chamber.css'): raise ValueError('Chamber 01 CSS differs from #287')
if sha(raw_blob(287, 'docs/chamber-01/README.md')) != lanes['theme']['files']['docs/chamber-01/README.md']['sha256']: raise ValueError('Chamber 01 contract hash mismatch')
# #289 CHAMBER 02: released scoped overlay transferred with deterministic --ca-* to shared --ch-* token reconciliation.
release(289, 'freebuff/chamber-art-coherence-1215')
if changed('283', '289', ['src', 'index.html']): raise ValueError('Unexpected #289 production scope')
for src_rel, dst in [('tools/qa/chamber-art-coherence/chamber-art.css', 'chamber-art.css'), ('tools/qa/chamber-art-coherence/chamber-art.js', 'chamber-art.js')]:
 raw = raw_blob(289, src_rel)
 if sha(raw) != lanes['art']['files'][src_rel]['sourceSha256']: raise ValueError('Chamber 02 source hash mismatch: ' + src_rel)
 if (here / dst).read_bytes() != raw.decode().replace('--ca-', '--ch-').encode(): raise ValueError('Chamber 02 transfer differs from pinned token reconciliation: ' + dst)
# #288 CHAMBER 04 (People and Courts): pinned implementation commit, scoped files only; no production scope.
if commit(288) != pins['288']: raise ValueError('Unexpected #288 head')
if changed('287', '288', ['src', 'index.html']): raise ValueError('Unexpected #288 production scope')
if changed('287', '288', ['chamber']) != {'chamber/people-justice.html', 'chamber/pj.css', 'chamber/pj.js'}: raise ValueError('Unexpected #288 chamber scope')
pj_src = raw_blob(288, 'chamber/pj.css')
if sha(pj_src) != lanes['peopleCourts']['files']['chamber/pj.css']['sourceSha256']: raise ValueError('People/Courts source hash mismatch')
pj_out = pj_src.replace(b'body.chm', b'body')
if b'body.chm' in pj_out: raise ValueError('People/Courts scope replacement incomplete')
if (here / 'people-courts.css').read_bytes() != pj_out or sha(pj_out) != lanes['peopleCourts']['files']['chamber/pj.css']['transferredSha256']: raise ValueError('People/Courts transfer differs from pinned transform')
# CH05 CHAMBER 05 (Stories, Laws and Drafting): pinned implementation commit, scoped files only; no production scope.
if commit('ch05') != pins['ch05']: raise ValueError('Unexpected CH05 head')
if changed('288', 'ch05', ['src', 'index.html']): raise ValueError('Unexpected CH05 production scope')
if changed('288', 'ch05', ['chamber']) != {'chamber/stories-laws.html', 'chamber/sl.css', 'chamber/sl.js'}: raise ValueError('Unexpected CH05 chamber scope')
sl_src = raw_blob('ch05', 'chamber/sl.css')
if sha(sl_src) != lanes['storiesLaws']['files']['chamber/sl.css']['sourceSha256']: raise ValueError('Stories/Laws source hash mismatch')
sl_out = sl_src.replace(b'body.chm', b'body')
if b'body.chm' in sl_out: raise ValueError('Stories/Laws scope replacement incomplete')
if (here / 'stories-laws.css').read_bytes() != sl_out or sha(sl_out) != lanes['storiesLaws']['files']['chamber/sl.css']['transferredSha256']: raise ValueError('Stories/Laws transfer differs from pinned transform')
# #291 CHAMBER 06 (Legislature/Executive refinement): released byte-exact CSS and JS, no production scope.
release(291, 'freebuff/chamber-institutional-refinement-1215')
if changed('289', '291', ['src', 'index.html']): raise ValueError('Unexpected #291 production scope')
if changed('289', '291', ['tools/qa/chamber-institutional-refinement', 'tests']) != {
 'tests/chamber-institutional-refinement.test.js',
 'tools/qa/chamber-institutional-refinement/build.py',
 'tools/qa/chamber-institutional-refinement/verify.cjs',
 'tools/qa/chamber-institutional-refinement/chamber-institutional.css',
 'tools/qa/chamber-institutional-refinement/chamber-institutional.js'}: raise ValueError('Unexpected #291 tool/test scope')
for name in ('chamber-institutional.css', 'chamber-institutional.js'):
 src_rel = 'tools/qa/chamber-institutional-refinement/' + name
 raw = raw_blob(291, src_rel)
 if sha(raw) != lanes['institutional']['files'][src_rel]['sourceSha256']: raise ValueError('Institutional refinement source hash mismatch: ' + name)
 if (here / name).read_bytes() != raw or sha(raw) != lanes['institutional']['files'][src_rel]['transferredSha256']: raise ValueError('Institutional refinement transfer differs from #291: ' + name)

root = Path('dist/ChamberV6')
game = root / 'Game'
src = game / 'src'
if root.exists(): raise ValueError('Move the previous ChamberV6 build aside first')
sp.run(['node', 'tools/package.js'], check=True)
shutil.copytree('dist/Federalis', game)
for f in ['office.js', 'career.js']:
 if (src / f).read_text() != blob(267, 'src/' + f): raise ValueError(f)
sources = {
 'schema': 'federalis-graphics-comparison-v6',
 'name': 'Chamber Consolidated V6',
 'status': 'internal_consolidated_preview',
 'base': 'v5',
 'predecessor': {'pr': 292, 'head': pins['v5'], 'branch': 'freebuff/chamber-integration-foundation-1215', 'preservedZip': 'dist/Federalis-Chamber-Foundation-1215.zip'},
 'pins': pins,
 'treatments': {
  '264': 'Game, assets, original renderers and original Legislature',
  '266': 'Approved Opening C reference: byte-exact opening.css, opening.js and legislative-chamber.webp',
  '267': 'campaign.js/office.js campaign lifecycle fixes and tests',
  '268': 'Two shell/navigation styles controlled on render',
  '269': 'Print and Broadcast Press with reversible original view',
  '270': 'Elections A/B/C base and CSS',
  '273': 'Elections refinement: exact src/elections.js and src/elections.css',
  '274': 'Legislature Original/M1/M2/A/B: exact src/legislature.js, src/legislature.css and menu/ui/index hooks',
  '277': 'Executive Original/A/B: exact src/exgov.js and src/exgov.css',
  '281': 'Election Night Original/A/B: exact src/nightview.js and src/night.css, loaded after hq.js',
  '283': 'V3 comparison package base',
  '286': 'V4 comparison package base; seven design groups and Night/Render-bounding/1280 fixes retained',
  '284': 'FB2 desktop security closure integrated on this branch: three test/tool files, no runtime change',
  '285': 'Claude career action parity carry-decision fix integrated on this branch: one line in src/screens.js plus QA parity tools/tests',
  '287': 'Chamber 01 Office A/B theme adapter, byte-exact chamber01.css',
  '289': 'Chamber 02 Elections D/E, Press C/D, Poll C/D overlay with reconciled --ch-* tokens',
  '288': 'Chamber 04 People A/B and Courts A/B treatments, unified Designs fields with deterministic scope transform',
  'ch05': 'Chamber 05 Stories A/B, Laws A/B and Drafting treatments, unified Designs fields with deterministic scope transform',
  '291': 'Chamber 06 Legislature A/B and Executive A/B institutional refinement, byte-exact CSS/JS with unified classic switch',
  'v5': 'Released V5 foundation preview head (base of this branch); V5 tooling and ZIP preserved'
 },
 'pending': pending,
 'securityClosure': {
  'pr': 284, 'head': pins['284'], 'status': 'integrated_on_branch', 'files': security_files,
  'scope': 'Three-file test/tool delta from #284 verified byte-exact on this branch; no game runtime file changed. Hosted strict security evidence remains the reviewer gate; no production security clearance is claimed.'
 },
 'carryFix': {
  'pr': 285, 'head': pins['285'], 'status': 'integrated_on_branch', 'file': 'src/screens.js',
  'scope': 'One-line carry decision exemption in officeWork(); other wrong-chamber filters preserved. QA-only parity tools/tests transferred with the branch; frozen career gate and bot unchanged.'
 },
 'openingC': lock,
 'lanes': lanes,
 'adapterBoundary': {
  'schema': 'federalis.chamber-adapter/1',
  'files': ['src/chamber-adapter.js', 'src/chamber-foundation.css'],
  'themeSlot': 'Chamber.registerTheme(adapter); theme id and scoped namespace required; mount/unmount reversible.',
  'viewSlots': ['office', 'elections', 'press', 'poll', 'legislature', 'executive', 'night'],
  'foundationTheme': 'foundation (derived from Opening C tokens; scoped under html[data-ch-theme="foundation"])',
  'pendingLanes': {'theme': lanes['theme']['status'], 'art': lanes['art']['status'], 'peopleCourts': lanes['peopleCourts']['status'], 'storiesLaws': lanes['storiesLaws']['status'], 'institutional': lanes['institutional']['status']},
  'rules': ['Original removes every foundation, Chamber 01, lane body attribute and restore leaves prior DOM.', 'Adapters must not mutate game state or consume rnd().', 'No unreleased branch artifact is copied.']
 },
 'executiveIntegration': {
  'pin': '277', 'files': ['src/exgov.js', 'src/exgov.css'],
  'loadOrder': 'exgov.js loads after govui.js, menu.js and exview.js and before comparison install.js.',
  'review': ['wraps vX and banner only when ST.exg is a or b', 'fallback returns the shipped vX with a visible alert and counts the failure', 'XGVIEW state, xgSafe escaping and lazy levers preserved', 'career.js/office.js from #277 are excluded to preserve #267 fixes']
 },
 'nightIntegration': {
  'pin': '281', 'files': ['src/night.css', 'src/nightview.js'],
  'loadOrder': 'night.css loads with comparison styles; nightview.js loads after hq.js and before install.js. Original/empty delegates to the shipped nightH.',
  'scope': 'Exact #281 runtime delta only; no developer preview tooling.',
  'review': ['default nightH delegates unchanged and rendering does not mutate G.en', 'A/B use real G.en frames with escaped text', 'focus scroll fix in install.js retained', 'comparison-v6.css keeps Night A presidential final above the fold at 1280x720', '#281 night.css stays byte-exact']
 },
 'optimizations': [
  {'file': 'src/legislature.js', 'pin': '274', 'reason': 'Delay closed details content until opened; reduces initial DOM without changing controls or state.'},
  {'file': 'src/comparison-v6.css', 'scope': '.lgx .lgx-panel > :not(summary)', 'reason': 'Render-bound panel bodies, not the whole <details>, so every summary stays in the accessibility tree.'},
  {'file': 'src/comparison-v6.css', 'scope': 'Elections at max-width 1366px', 'reason': 'Put the campaign desk first at 1280x720 so primary controls sit above the fixed command bar.'}
 ],
 'namespace': {'preview': 'federalis.compare10.', 'previousPreviews': ['federalis.compare09.', 'federalis.compare08.', 'federalis.compare07.', 'federalis.compare06.', 'federalis.compare05.'], 'normalGame': 'unchanged'},
 'chamber01Integration': {
  'pr': 287, 'head': pins['287'], 'status': 'integrated_in_preview', 'source': 'chamber/chamber.css and docs/chamber-01/README.md',
  'transferred': ['src/chamber01.css'], 'treatments': lanes['theme']['treatments'],
  'adapter': lanes['theme']['adapter'],
  'review': ['CSS byte-exact from #287 and scoped to body.chm', 'standalone pill and federalis.chamber01.mode storage are not loaded', 'Office A Institutional and B Command desk are theme choices chamber-a and chamber-b', 'Original removes body.chm/data-chm and every data-ch attribute', 'owner choice A vs B is not inferred']
 },
 'chamber02Integration': {
  'pr': 289, 'head': pins['289'], 'implementationHead': lanes['art']['implementationHead'], 'status': 'integrated_in_preview',
  'source': 'tools/qa/chamber-art-coherence/chamber-art.css and chamber-art.js',
  'transferred': ['src/chamber-art.css', 'src/chamber-art.js'], 'treatments': lanes['art']['treatments'],
  'transform': lanes['art']['transform'], 'art': lanes['art']['art'],
  'review': ['Elections D/E and Press C/D are preview fields; existing groups stay unchanged', 'scoped .ca-el/.ca-press tokens reconciled to shared --ch-* names with identical values', 'foundation rules exclude .ca-el/.ca-press subtrees to prevent cross-overrides', 'campaign-hq.webp stays excluded from Elections per owner direction', 'owner choice is not inferred']
 },
 'peopleCourtsIntegration': {
  'pr': 288, 'head': pins['288'], 'branch': 'claude/chamber-people-justice-1215', 'status': 'integrated_in_preview',
  'source': ['chamber/pj.css', 'chamber/pj.js', 'chamber/people-justice.html'],
  'transferred': ['src/people-courts.css'], 'transform': lanes['peopleCourts']['transform'],
  'sourceSha256': lanes['peopleCourts']['files']['chamber/pj.css']['sourceSha256'],
  'transferredSha256': lanes['peopleCourts']['files']['chamber/pj.css']['transferredSha256'],
  'treatments': lanes['peopleCourts']['treatments'], 'adapter': lanes['peopleCourts']['adapter'],
  'review': ['Designs fields people and courts set body[data-pp]/body[data-pc]; Original removes them', 'standalone pj.js pill and federalis.chamber04 storage are not loaded', 'token block in src/comparison-v6.css supplies --ch-* under every theme', 'owner choice A vs B is not inferred']
 },
 'storiesLawsIntegration': {
  'head': pins['ch05'], 'branch': 'claude/chamber-stories-laws-1215', 'status': 'integrated_in_preview',
  'source': ['chamber/sl.css', 'chamber/sl.js', 'chamber/stories-laws.html'],
  'transferred': ['src/stories-laws.css'], 'transform': lanes['storiesLaws']['transform'],
  'sourceSha256': lanes['storiesLaws']['files']['chamber/sl.css']['sourceSha256'],
  'transferredSha256': lanes['storiesLaws']['files']['chamber/sl.css']['transferredSha256'],
  'treatments': lanes['storiesLaws']['treatments'], 'adapter': lanes['storiesLaws']['adapter'],
  'review': ['Designs fields stories and laws set body[data-ss]/body[data-sl]; Draft follows laws; Original removes them', 'standalone sl.js pill and federalis.chamber05 storage are not loaded', 'token block in src/comparison-v6.css supplies --ch-* under every theme', 'owner choice A vs B is not inferred']
 },
 'institutionalIntegration': {
  'pr': 291, 'head': pins['291'], 'branch': 'freebuff/chamber-institutional-refinement-1215', 'status': 'integrated_in_preview',
  'source': ['tools/qa/chamber-institutional-refinement/chamber-institutional.css', 'tools/qa/chamber-institutional-refinement/chamber-institutional.js'],
  'transferred': ['src/chamber-institutional.css', 'src/chamber-institutional.js'], 'transform': lanes['institutional']['transform'],
  'files': lanes['institutional']['files'], 'treatments': lanes['institutional']['treatments'], 'adapter': lanes['institutional']['adapter'],
  'review': ['CSS and JS are byte-exact from #291 release', 'Preview.refine maps to window.__CIR_REFINE__ before each draw; classic A/B stays selectable', 'Original/M1/M2 and existing handlers are preserved', 'no standalone V3 checkbox or ?refine wrapper is imported', 'owner choice A vs B is not inferred']
 },
 'unifiedDesignControls': {
  'fields': ['opening', 'shell', 'elections', 'press', 'legislature', 'executive', 'night', 'theme', 'people', 'courts', 'stories', 'laws', 'refine'],
  'tokens': 'Canonical Opening C / Chamber token block in src/comparison-v6.css applies to body lane subtrees, .lgx.cir-refined and .xg.cir-exec so every design renders under Original, Foundation and Chamber 01 themes.',
  'narrowed': 'V6 keeps one Designs dialog (Alt+G), one storage namespace and one set of switches; no lane pill or lane-specific storage key is loaded.'
 }
}
write(root / 'SOURCES.json', json.dumps(sources, indent=2))
# Pinned design files, including Opening C byte-exact files.
for pr, folder, names in [
 (266, 'tools/qa/opening/', ['opening.css', 'opening.js']),
 (268, 'src/', ['proto.css']),
 (269, 'tools/qa/press-preview/', ['media.css', 'media.js']),
 (273, 'src/', ['elections.js', 'elections.css']),
 (274, 'src/', ['legislature.js', 'legislature.css', 'menu.js', 'ui.js']),
 (277, 'src/', ['exgov.js', 'exgov.css']),
 (281, 'src/', ['nightview.js', 'night.css'])]:
 for name in names: write(src / name, blob(pr, folder + name))
# Verify copied Opening C files match the approved lock exactly.
if sha((src / 'opening.css').read_bytes()) != lock['files']['opening.css']['sha256']: raise ValueError('Copied opening.css differs from lock')
if sha((src / 'opening.js').read_bytes()) != lock['files']['opening.js']['sha256']: raise ValueError('Copied opening.js differs from lock')
if sha((game / 'assets/scenes/legislative-chamber.webp').read_bytes()) != lock['files']['legislative-chamber.webp']['sha256']: raise ValueError('Copied scene plate differs from lock')
# Delay content inside closed <details> panels in the #274 Legislature alternatives (unchanged from V4/V5).
s = (src / 'legislature.js').read_text(encoding='utf8')
s = patch(s,
 '      ${full ? `<details class="lgx-breakdown"><summary>Names by recorded vote</summary>${groups.map(([k, label, ids]) => `<div class="lgx-names"><small>${label} · ${ids.length}</small><div>${ids.map(id => `<span>${E(nmOfId(id))}</span>`).join("")}</div></div>`).join("")}</details>` : ""}',
 '      ${full ? `<details class="lgx-breakdown" data-bill="${b.id}" ontoggle="LGX.openBreakdown(this)"><summary>Names by recorded vote</summary><div data-lgx-body></div></details>` : ""}')
s = patch(s,
 '''  function routinePanel(st, variant) {
    const other = otherBills(st);
    return `<details class="lgx-routine">
      <summary><span>Routine business in the ${E(CHN[st.ch])}</span><small>${other.length} bill${other.length === 1 ? "" : "s"} handled by the chamber · open for voting, amendments and records</small></summary>
      <div class="lgx-cards">${other.length ? other.map(b => `<article class="lgx-bill-card">${bCard(b)}</article>`).join("") : `<p class="lgx-note">Nothing else is pending in this chamber.</p>`}</div>
    </details>`;
  }''',
 '''  function routinePanel(st, variant) {
    const other = otherBills(st);
    return `<details class="lgx-routine" data-ch="${E(st.ch)}" ontoggle="LGX.openRoutine(this)">
      <summary><span>Routine business in the ${E(CHN[st.ch])}</span><small>${other.length} bill${other.length === 1 ? "" : "s"} handled by the chamber · open for voting, amendments and records</small></summary>
      <div class="lgx-cards" data-lgx-body></div>
    </details>`;
  }''')
s = patch(s,
 '''  function resolvedPanel(st) {
    const DN = doneBills(st.ch).slice(0, 8);
    const all = (G.done || []).length + (G.arch || []).length;
    return `<details class="lgx-panel lgx-record-all">
      <summary>Recently resolved and the legislative record (${all} bill${all === 1 ? "" : "s"})</summary>
      ${DN.length ? DN.map(b => `<article class="lgx-res"><b>${E(b.t)}</b> <small>${E(stageName(b))} · ${b.sp.id === 0 ? "yours" : E(nmOfId(b.sp.id)) + " (" + E(b.sp.p) + ")"}</small><p>${E(b.why || "")}</p>${typeof histH === "function" ? histH(b) : ""}</article>`).join("") : `<p class="lgx-note">No resolved bills yet.</p>`}
      <details class="lgx-full-record"><summary>Full legislative record</summary>${((G.done || []).slice(8).concat(G.arch || []).slice(0, 200)).map(b => `<article class="lgx-res"><b>${E(b.t)}</b> <small>${E(b.q0 || "")} · ${E(stageName(b))} · ${b.sp.id === 0 ? "yours" : E(nmOfId(b.sp.id))}</small><br><small>${E(b.why || "")}</small>${b.slim || typeof histH !== "function" ? "" : histH(b)}</article>`).join("") || `<p class="lgx-note">No earlier bills on file.</p>`}</details>
    </details>`;
  }''',
 '''  function resolvedPanel(st) {
    const all = (G.done || []).length + (G.arch || []).length;
    return `<details class="lgx-panel lgx-record-all" data-ch="${E(st.ch)}" ontoggle="LGX.openRecord(this)">
      <summary>Recently resolved and the legislative record (${all} bill${all === 1 ? "" : "s"})</summary>
      <div data-lgx-body><details class="lgx-full-record"><summary>Full legislative record</summary></details></div>
    </details>`;
  }''')
s = patch(s,
 '''    reset() { PROJ = null; },
    meta: LGX_META''',
 '''    openBreakdown(el) {
      if (!el || !el.open || el.dataset.loaded) return;
      const body = el.querySelector("[data-lgx-body]");
      if (!body) return;
      el.dataset.loaded = "1";
      const b = [...(G.bills || []), ...(G.done || [])].find(x => x.id === Number(el.dataset.bill));
      if (!b || !b.rcl) { body.innerHTML = `<p class="lgx-note">That division record is no longer available.</p>`; return; }
      const r = b.rcl, groups = [["y", "Yea", Array.isArray(r.y) ? r.y : []], ["n", "Nay", Array.isArray(r.n) ? r.n : []], ["p", "Present", Array.isArray(r.p) ? r.p : []], ["nv", "Not voting", Array.isArray(r.nv) ? r.nv : []]];
      body.innerHTML = groups.map(([k, label, ids]) => `<div class="lgx-names"><small>${E(label)} · ${ids.length}</small><div>${ids.map(id => `<span>${E(nmOfId(id))}</span>`).join("")}</div></div>`).join("");
    },
    openRoutine(el) {
      if (!el || !el.open || el.dataset.loaded) return;
      const body = el.querySelector("[data-lgx-body]");
      if (!body) return;
      el.dataset.loaded = "1";
      const ch = el.dataset.ch;
      const list = (G.bills || []).filter(b => b.ch === ch && !(b.sp.id === 0 && !b.req));
      body.innerHTML = list.length ? list.map(b => `<article class="lgx-bill-card">${bCard(b)}</article>`).join("") : `<p class="lgx-note">Nothing else is pending in this chamber.</p>`;
    },
    openRecord(el) {
      if (!el || !el.open || el.dataset.loaded) return;
      const body = el.querySelector("[data-lgx-body]");
      if (!body) return;
      el.dataset.loaded = "1";
      const DN = doneBills(el.dataset.ch).slice(0, 8);
      body.innerHTML = (DN.length ? DN.map(b => `<article class="lgx-res"><b>${E(b.t)}</b> <small>${E(stageName(b))} · ${b.sp.id === 0 ? "yours" : E(nmOfId(b.sp.id)) + " (" + E(b.sp.p) + ")"}</small><p>${E(b.why || "")}</p>${typeof histH === "function" ? histH(b) : ""}</article>`).join("") : `<p class="lgx-note">No resolved bills yet.</p>`) +
        `<details class="lgx-full-record"><summary>Full legislative record</summary>${((G.done || []).slice(8).concat(G.arch || []).slice(0, 200)).map(b => `<article class="lgx-res"><b>${E(b.t)}</b> <small>${E(b.q0 || "")} · ${E(stageName(b))} · ${b.sp.id === 0 ? "yours" : E(nmOfId(b.sp.id))}</small><br><small>${E(b.why || "")}</small>${b.slim || typeof histH !== "function" ? "" : histH(b)}</article>`).join("") || `<p class="lgx-note">No earlier bills on file.</p>`}</details>`;
    },
    reset() { PROJ = null; },
    meta: LGX_META''')
write(src / 'legislature.js', s)
def read(name): return (src / name).read_text(encoding='utf8')
for name in ['sim.js', 'menu.js']:
 write(src / name, read(name).replace('localStorage', 'comparisonStorage'))
# Restore the Elections masthead hook on top of #274's menu.
s = read('menu.js')
s = patch(s, 'case"Elections":return sceneH("hq","Campaign headquarters",esc(me.nm)+" for "+sn(G.home),"Races, polls and the machine that wins them.",portrait(me,112,"priority"),11);',
        'case"Elections":return typeof electionsBannerH==="function"?electionsBannerH():sceneH("hq","Elections",esc(me.nm)+" · "+sn(G.home),"Candidacy, campaign, polling and the count.",portrait(me,104,"priority"),11);')
write(src / 'menu.js', s)
write(src / 'save-browser.js', patch(read('save-browser.js'), 'typeof location!=="undefined"&&new URLSearchParams(location.search).get("storage")==="idb"', 'false'))
# Opening C stays byte-exact from #266; only the reversible preview dispatcher is added.
s = read('opening.js')
s = patch(s, 'typeof location==="undefined"?null:new URLSearchParams(location.search).get("opening")', 'Preview.opening')
s = patch(s, 'if(active()){', '{')
s = patch(s, 'mode=k;', 'mode=k;Preview.opening=k;')
s = patch(s, 'return {active,screen', 'return {select:k=>{mode=k},active,screen')
s = patch(s, '</nav>`;', '<button onclick="Preview.open()">Designs</button></nav>`;')
s = patch(s, 'const button=e.target.closest("button");', 'if(!active())return;const button=e.target.closest("button");')
write(src / 'opening.js', s)
# Record the built preview opening.js hash (exact #266 source plus only the reversible preview dispatcher patches above).
sources['openingC']['files']['opening.js']['previewSha256'] = sha((src / 'opening.js').read_bytes())
sources['openingC']['files']['opening.js']['previewTransform'] = 'Exact #266 source plus reversible preview dispatcher patches only (Preview.opening select, Designs button, inactive click guard); Opening C styles and markup are unchanged and rechecked in browser evidence.'
write(root / 'SOURCES.json', json.dumps(sources, indent=2))
s = read('media.js')
s = patch(s, 'new URLSearchParams(location.search).get("press")', 'Preview.press')
s = patch(s, 'if (!["A","B"].includes(mode)) return;', '')
s = patch(s, 'if(mode==="original")return original();', 'mode=Preview.press;if(mode==="original")return original();')
s = patch(s, 'case "view":mode=v;', 'case "view":Preview.press=mode=v;')
write(src / 'media.js', s)
# Shared hooks: #274 Legislature dispatch, comparison Elections dispatch and Designs entry.
s = read('ui.js')
s = patch(s, '${tab==="Legislature"', '${tab==="Elections"&&electionsPreviewActive()?electionsView():tab==="Legislature"')
s = patch(s, 'class="nb" aria-hidden="true">${ni}</span>', 'class="nb" aria-hidden="true" data-count="${ni}"></span>')
s = patch(s, '<div class="foot">', '<div class="foot"><button class="nv looks" onclick="Preview.open()" aria-label="Designs" title="Designs (Alt+G)">◈ Designs</button>')
write(src / 'ui.js', s)
# V6 preview, adapter boundary, foundation styles and pinned Chamber lane transfers.
for name in ['preview.js', 'preview.css', 'install.js', 'comparison-v6.css', 'chamber-adapter.js', 'chamber-foundation.css', 'chamber01.css', 'chamber-art.css', 'chamber-art.js', 'people-courts.css', 'stories-laws.css', 'chamber-institutional.css', 'chamber-institutional.js']:
 shutil.copyfile(here / name, src / name)
if sha((src / 'chamber01.css').read_bytes()) != lanes['theme']['transferred']['sha256']: raise ValueError('Copied Chamber 01 CSS hash mismatch')
for f, info in lanes['art']['files'].items():
 if sha((src / Path(f).name).read_bytes()) != info['transferredSha256']: raise ValueError('Copied Chamber 02 file hash mismatch: ' + f)
if sha((src / 'people-courts.css').read_bytes()) != lanes['peopleCourts']['files']['chamber/pj.css']['transferredSha256']: raise ValueError('Copied People/Courts file hash mismatch')
if sha((src / 'stories-laws.css').read_bytes()) != lanes['storiesLaws']['files']['chamber/sl.css']['transferredSha256']: raise ValueError('Copied Stories/Laws file hash mismatch')
for name in ('chamber-institutional.css', 'chamber-institutional.js'):
 if sha((src / name).read_bytes()) != lanes['institutional']['files']['tools/qa/chamber-institutional-refinement/' + name]['transferredSha256']: raise ValueError('Copied institutional refinement hash mismatch: ' + name)
write(src / 'chamber-lanes.js', 'const CHAMBER_LANES = ' + json.dumps(lanes) + ';\n')
html = blob(274, 'index.html')
html = patch(html, '<link rel="stylesheet" href="src/exdesk.css">', '<link rel="stylesheet" href="src/exdesk.css">\n<link rel="stylesheet" href="src/exgov.css">')
html = patch(html, '</head>', ''.join('<link rel="stylesheet" href="src/' + n + '.css">\n' for n in ['proto', 'opening', 'elections', 'media', 'night', 'chamber-foundation', 'chamber01', 'chamber-art', 'people-courts', 'stories-laws', 'chamber-institutional', 'preview', 'comparison-v6']) + '<script src="src/chamber-lanes.js"></script>\n<script src="src/preview.js"></script></head>')
html = patch(html, '<script src="src/exview.js"></script>', '<script src="src/exview.js"></script>\n<script src="src/exgov.js"></script>')
html = patch(html, '<script src="src/hq.js"></script>', '<script src="src/hq.js"></script>\n<script src="src/nightview.js"></script>')
html = patch(html, '<script src="src/main.js">', ''.join('<script src="src/' + n + '.js"></script>\n' for n in ['opening', 'elections', 'media', 'chamber-adapter', 'install', 'chamber-institutional', 'chamber-art']) + '<script src="src/main.js">')
html = patch(html, '<script src="src/opening.js">', '<script src="src/capture.js"></script><script src="src/opening.js">')
write(src / 'capture.js', 'Preview.base={menuScreen,stepH,pvH,navH,pfGridH};')
write(game / 'index.html', html)
shutil.copyfile(here / 'start.html', root / 'START HERE.html')
