"""Assemble the CHAMBER 18 (V8) consolidated preview from pinned reviewed Git blobs.

Run from a clean checkout with all pinned commits available. Nothing is merged: the game is copied by
tools/package.js and the reviewed design files are read from the named commits below. V6 and V5 remain untouched at
their own tooling and ZIPs. V8 preserves every V7 design and adds the pinned CH19 national intelligence screens
(optional, off by default) through two transferred source files and three recorded minimal hooks over pinned V7
sources, with one unified Designs panel and a separate compare12 namespace.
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
 '294': '41c07b10601ee0aa509d675022e508b6ee922e45',
 '297': '7fd947f2ce32f3ea87aef55d1cf54cc3760f9d5f',
 '293': 'b6ea8344a8f8b7e6a52c5f5e40ef98b91e119461',
 '296': '57a8a2055a306a78dde3646d87a11ba229951bb7',
 'v6': 'a7886c038996f8bf8387b0b150f49980ef3cb253',
 'v7': 'a7fea483b899b25fc5620e9e42a3676898dfa9f1',
 'v5': 'db53b58f72a5ec0a0b09a1e314c99d9ba6044775',
 'v7r': 'e1c3474e8ccd2aa9b0cd01934afe8762ad8e9f5b',
 '301': 'a0b8577ee60a0455a6e707a6938f8d9ae90d0b80',
 'ch19': 'b0e8203a6519f23cc7668857ae49bd101a2be53a',
 'ch22': '055c5c4ba0ca571cbecc894db7a48113a9994a49',
 'ch27base': 'e18805c086e50fcbec8b33a98bfa426f17d65900',
 'ch27': 'fe31296817858cc228562f36752520ec03d3d9d2',
 'ch34base': '156f6d1efd98c27453448afc173e7e9ff5dcf71f',
 'ch34': '7329462a4ae9f49b53a0fddbab5cd71c6bc6f83a',
 'v82base': '1c7f21ccc2cf7673ad13c6965641998ad5b1553c',
 'ch47base': 'a123fd90a5824280687cce33259e7b43e8d21651',
 'ch40': '5b492b051a0186652116c2f6241fb549647ca990',
 'ch47': '12e991719b05b218d92ed6592dfe80b1caf5f23f',
 'ch51base': '08f66e3f02497f8b4f6b5b552387d9db3cb3c309'}
security_files = ['tests/courts-judicial-classification.test.js', 'tests/desktop-security-closure.test.js', 'tools/qa/save/old-save.js']
pending = {
 '295': {'pr': 295, 'status': 'not_imported',
         'reason': 'Experimental CH12 simulation rulesets are excluded from V7 per the assignment.'},
 '299': {'pr': 299, 'status': 'not_imported',
         'reason': 'Experimental CH14 simulation rulesets are excluded from V7 per the assignment.'}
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
manifest = json.loads(Path('tools/qa/source-integrity.json').read_text(encoding='utf8'))
def lf_bytes(path): return Path(path).read_text(encoding='utf8').replace('\r\n', '\n').encode()
def verify_manifest_file(path, f):
 raw = lf_bytes(path)
 entry = manifest['files'][f]
 blobsha = hashlib.sha1(b'blob ' + str(len(raw)).encode() + b'\0' + raw).hexdigest()
 if sha(raw) != entry['lfSha256'] or blobsha != entry['gitBlob']:
  raise ValueError('Source differs from CH18 source-integrity manifest: ' + f + ' (' + str(path) + ')')
def verify_v7_delta(f, text):
 entry = manifest['files'][f]['v7']
 raw = text.encode()
 blobsha = hashlib.sha1(b'blob ' + str(len(raw)).encode() + b'\0' + raw).hexdigest()
 if sha(raw) != entry['lfSha256'] or blobsha != entry['gitBlob']:
  raise ValueError('CH19 hook delta is not reversible to the pinned V7 base: ' + f)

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
# #285 carry fix is retained in the branch screens.js; #297 later layers the desk-column/availability changes checked below.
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
nat_lane = lanes.get('national')
if nat_lane is None or nat_lane.get('status') != 'integrated_in_preview' or nat_lane.get('pr') != 306 or nat_lane.get('head') != pins['ch19']:
 raise ValueError('Unexpected CH19 national-screen lane')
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

# V7 integrated lanes and review fixes, verified against the branch and pinned commits before build.
release(294, 'claude/chamber-shell-1216')
if changed('v5', '294', ['src', 'index.html']) != {'src/lg-paper.css', 'src/ui.js'}:
 raise ValueError('Unexpected #294 runtime scope')
if commit(297) != pins['297']: raise ValueError('Unexpected #297 head')
if changed('294', '297', ['src', 'index.html']) != {'src/lg-paper.css', 'src/screens.js', 'src/ui.js', 'src/ui3.css', 'src/ui4.css'}:
 raise ValueError('Unexpected #297 runtime scope')
for f, entry in manifest['files'].items():
 verify_manifest_file(f, f)
# natview.css carries one recorded V8 scope fix (.nv-b scoped under .nvr); verify it reverses exactly to the CH22 blob.
_css = Path('src/natview.css').read_text(encoding='utf8').replace('\r\n', '\n')
_css_old = _css.replace('.nvr .nv-b{', '.nv-b{').replace('.nvr .nv-b i{', '.nv-b i{')
if _css_old == _css: raise ValueError('CH22 natview.css scope deltas missing')
_css_entry = manifest['files']['src/natview.css']['ch22']
_css_raw = _css_old.encode()
if sha(_css_raw) != _css_entry['lfSha256'] or hashlib.sha1(b'blob ' + str(len(_css_raw)).encode() + b'\0' + _css_raw).hexdigest() != _css_entry['gitBlob']:
 raise ValueError('natview.css does not reverse to the exact CH22 blob')
# natview.js carries one recorded V8 accessibility fix; verify it reverses exactly to the CH22 blob.
_nat = Path('src/natview.js').read_text(encoding='utf8').replace('\r\n', '\n')
_nat_old = _nat.replace('aria-label="${esc(NVM[k][0]+" "+NVM[k][2](v)+(rk? " "+nvOrd(rk.hi)+" highest of "+rk.n:"")+". Show on the map")}"><span class="nv-ml">${esc(NVM[k][0])}</span> <b>${esc(NVM[k][2](v))}</b> <span class="nv-mr">', 'aria-label="${esc(NVM[k][0]+": "+NVM[k][2](v)+(rk?", "+nvOrd(rk.hi)+" highest of "+rk.n:"")+". Show on the map")}"><span class="nv-ml">${esc(NVM[k][0])}</span><b>${esc(NVM[k][2](v))}</b><span class="nv-mr">')
_nat_old = _nat_old.replace('''aria-label="${esc(id+" "+sh(id)+" · "+sn(id))}" onclick="selSt('${id}')"''', '''aria-label="${esc(sn(id)+": "+sh(id))}" onclick="selSt('${id}')"''')
_nat_old = _nat_old.replace('</text> <text class="nv-tv', '</text><text class="nv-tv')
if _nat_old == _nat: raise ValueError('CH22 natview accessibility deltas missing')
_nat_entry = manifest['files']['src/natview.js']['ch22']
_nat_raw = _nat_old.encode()
if sha(_nat_raw) != _nat_entry['lfSha256'] or hashlib.sha1(b'blob ' + str(len(_nat_raw)).encode() + b'\0' + _nat_raw).hexdigest() != _nat_entry['gitBlob']:
 raise ValueError('natview.js does not reverse to the exact CH22 blob')
# Verify the recorded CH19 hook delta reverses exactly to the pinned V7 base for the three edited files.
_ui = Path('src/ui.js').read_text(encoding='utf8').replace('\r\n', '\n').split('\n')
_idx = [i for i, line in enumerate(_ui) if line.startswith(' const nv_=(t,f)=>')]
if len(_idx) != 1: raise ValueError('CH19 ui dispatch line missing')
_ui[_idx[0]] = ' const V={Office:vOf,Stories:vSt,State:vO,Economy:vEc,Justice:vJust,Energy:vEnergy,Legislature:vL,People:vP,Draft:vD,Laws:vLaws,Elections:vE,News:vN,Executive:vX,Courts:vCt,History:vHist};'
verify_v7_delta('src/ui.js', '\n'.join(_ui))
_menu = [line for line in Path('src/menu.js').read_text(encoding='utf8').replace('\r\n', '\n').split('\n') if 'setRow("National screens (preview)"' not in line]
_m = '\n'.join(_menu).replace('ex2:0,lg:0,nat:0};', 'ex2:0,lg:0};').replace('if(typeof natOn==="function"&&natOn(tab))return"";', '')
verify_v7_delta('src/menu.js', _m)
_html = [line for line in Path('index.html').read_text(encoding='utf8').replace('\r\n', '\n').split('\n') if line not in ('<link rel="stylesheet" href="src/natview.css">', '<script src="src/natview.js"></script>')]
verify_v7_delta('index.html', '\n'.join(_html))
release(293, 'freebuff/career-interface-recovery-1216')
if changed('v5', '293', ['src', 'index.html']) != {'src/menu.js'}: raise ValueError('Unexpected #293 runtime scope')
if commit(301) != pins['301']: raise ValueError('Unexpected #301 head')
if commit('ch19') != pins['ch19']: raise ValueError('Unexpected CH19 head')
if changed('301', 'ch19', ['src', 'index.html']) != {'src/natview.js', 'src/natview.css'}:
 raise ValueError('Unexpected CH19 runtime scope')
if '\"action\":\"release\"' in sp.check_output(['git', 'show', '-s', '--format=%s', pins['ch19']], text=True):
 raise ValueError('CH19 release marker status changed; review before build')
if commit('ch22') != pins['ch22']: raise ValueError('Unexpected CH22 head')
if changed('ch19', 'ch22', ['src', 'index.html']) != {'src/natview.js', 'src/natview.css'}:
 raise ValueError('Unexpected CH22 runtime scope')
if '\"action\":\"release\"' in sp.check_output(['git', 'show', '-s', '--format=%s', pins['ch22']], text=True):
 raise ValueError('CH22 release marker status changed; review before build')
# CH27 scoped playability delta: exact commit, no release marker, CSS-only runtime scope.
if commit('ch27') != pins['ch27']: raise ValueError('Unexpected CH27 head')
if changed('ch27base', 'ch27', ['src', 'index.html']) != {'src/lg-floor.css'}:
 raise ValueError('Unexpected CH27 runtime scope')
if '\"action\":\"release\"' in sp.check_output(['git', 'show', '-s', '--format=%s', pins['ch27']], text=True):
 raise ValueError('CH27 release marker status changed; review before build')
_lg = Path('src/lg-floor.css').read_text(encoding='utf8').replace('\r\n', '\n')
if 'CH27/CH29: playability corrections' not in _lg or '.view[data-screen="Legislature"] .career-brief-head p{display:none}' in _lg:
 raise ValueError('CH27 CSS integration missing or hides the legislative guidance paragraph')
# CH34 scoped review overlay: exact commit, no release marker, no production runtime delta.
if commit('ch34') != pins['ch34']: raise ValueError('Unexpected CH34 head')
if changed('ch34base', 'ch34', ['src', 'index.html']):
 raise ValueError('Unexpected CH34 production runtime scope')
if changed('ch34base', 'ch34', ['tests', 'tools']) != {'tests/chamber-office-national.test.js', 'tools/qa/comparison-v8/build.py', 'tools/qa/comparison-v8/chamber-office-national.css', 'tools/qa/comparison-v8/chamber-office-national.js'}:
 raise ValueError('Unexpected CH34 tooling/test scope')
if '\"action\":\"release\"' in sp.check_output(['git', 'show', '-s', '--format=%s', pins['ch34']], text=True):
 raise ValueError('CH34 release marker status changed; review before build')
for _f in ['chamber-office-national.js']:
 if (here / _f).read_bytes() != raw_blob('ch34', 'tools/qa/comparison-v8/' + _f): raise ValueError('CH34 overlay transfer differs from #320: ' + _f)
if sha((here / 'chamber-office-national.css').read_bytes()) != '90d310bd3c0525d7831148b4c9d1c1882ec0e9d8eebbd8f05176c09830a02df1': raise ValueError('CH37 corrected CH34 CSS hash mismatch')
if raw_blob('ch34', 'tools/qa/comparison-v8/chamber-office-national.css') == (here / 'chamber-office-national.css').read_bytes(): raise ValueError('CH37 correction missing from overlay CSS')
# CH47 V8.4: #326 creator/info overlays over the #321 CH40 dependency; exact source blobs, no production runtime delta.
for _pr, _src, _dst in [
 ('ch40', 'tools/qa/comparison-ch40/ch40.css', 'chamber-ch40.css'),
 ('ch40', 'tools/qa/comparison-ch40/ch40.js', 'chamber-ch40.js'),
 ('ch47', 'tools/qa/comparison-ch42/ch42.css', 'chamber-ch42.css'),
 ('ch47', 'tools/qa/comparison-ch42/info.css', 'chamber-ch42-info.css'),
 ('ch47', 'tools/qa/comparison-ch42/ch42.js', 'chamber-ch42.js')]:
 if raw_blob(_pr, _src) != (here / _dst).read_bytes(): raise ValueError('CH47 overlay transfer differs from #' + _pr + ': ' + _src)
release(296, 'freebuff/career-evidence-closure-1216')
if changed('293', '296', ['src', 'index.html']): raise ValueError('Unexpected #296 runtime scope')
closure = sp.check_output(['git', 'ls-tree', '-r', '--name-only', pins['296'], '--',
 'QA/screenshots/art-executive-optin', 'tools/qa/gui/office-tab-scroll.js', 'docs/career-evidence-closure-1216', 'src/menu.js'], text=True).splitlines()
closure = [p.strip() for p in closure if p.strip()]
for f in closure:
 if f == 'src/menu.js': continue  # V8 adds only the recorded CH19 hooks over the pinned V7 base
 if f.startswith('QA/screenshots/art-executive-optin/'): continue  # refreshed on V8 sources; tests/executive-optin*.test.js verify the recorded hashes
 if not Path(f).is_file() or sp.run(['git', 'diff', '--quiet', pins['296'], '--', f]).returncode != 0:
  raise ValueError('Branch closure file differs from #296: ' + f)
release('v6', 'freebuff/chamber-v6-1216')
if not Path('tools/qa/comparison-v6/build.py').exists(): raise ValueError('Missing V6 comparison package on base branch')
if not Path('tools/qa/comparison-v8/build.py').exists(): raise ValueError('Missing V7 comparison package')

root = Path('dist/ChamberV841')
game = root / 'Game'
src = game / 'src'
if root.exists(): raise ValueError('Move the previous ChamberV8 build aside first')
sp.run(['node', 'tools/package.js'], check=True)
shutil.copytree('dist/Federalis', game)
for f in ['office.js', 'career.js']:
 if (src / f).read_text() != blob(267, 'src/' + f): raise ValueError(f)
for f, entry in manifest['files'].items():
 if f.startswith('src/'): verify_manifest_file(src / Path(f).name, f)
sources = {
 'schema': 'federalis-graphics-comparison-v8_4_1',
 'name': 'Chamber Consolidated V8.4.1',
 'status': 'internal_incremental_preview',
 'base': 'v7',
 'predecessor': {
  'pr': 303, 'release': pins['v7r'], 'branch': 'freebuff/chamber-v7-1216',
  'preservedZip': {'path': '../chamber-v7/dist/Federalis-Chamber-V7-1216.zip', 'bytes': 36438747,
                   'sha256': 'd305422001d81d1b487deb33238fe8b411adc9c209200272d04c15aa09afb24e'},
  'previousZip': {'path': '../chamber-v6/dist/Federalis-Chamber-V6-1216.zip', 'bytes': 35054547,
                  'sha256': '726c993b3e82187da0e0c7522a1a104a77a92eec35647bb21ee0c3deebfa74e2'},
  'earlierZip': {'path': '../chamber-integration-foundation/dist/Federalis-Chamber-Foundation-1215.zip', 'bytes': 31500938,
                 'sha256': '09393b0c926ff5ff1a6d39668e21f4ea7cf04f99a236e6bff639368458dc7881'},
  'v8Zip': {'path': '../chamber-v8-final/dist/Federalis-Chamber-V8-Final-1217.zip', 'bytes': None,
            'sha256': '86523598d02513f4dd701e6314dbab1aff9b5dbe9f6778339faa5f54fad9e488'},
  'v81Zip': {'path': '../chamber-v8-playability/dist/Federalis-Chamber-V8.1-1217.zip', 'bytes': 38294341,
             'sha256': '8a6de568960a9e61e3089149a7765000876d2e3963144cc7885f796f289a48f1'}
 },
 'v81Predecessor': {
  'branch': 'freebuff/chamber-v8-playability-1217', 'head': '3bdc07f2b96939666c4f3e64745ba74b1f03846b',
  'packagedRevision': '5cdabbf682794bb077e31c98f8c1d4a3f43baf57', 'status': 'preserved_unchanged',
  'zip': {'path': '../chamber-v8-playability/dist/Federalis-Chamber-V8.1-1217.zip', 'bytes': 38294341,
          'sha256': '8a6de568960a9e61e3089149a7765000876d2e3963144cc7885f796f289a48f1'},
  'manifestRevisionNote': 'Final branch head 3bdc07f2b changes only docs and tooling verification; V8.2 starts from that exact head and adds no production runtime change.'
 },
 'v82Predecessor': {
  'branch': 'freebuff/chamber-v82-coherence-1217', 'head': '1c7f21ccc2cf7673ad13c6965641998ad5b1553c',
  'packagedRevision': '416f86039bf3705cf3de39832d55b943bdce55dc', 'status': 'preserved_unchanged',
  'zip': {'path': '../chamber-v82-coherence/dist/Federalis-Chamber-V8.2-1217.zip', 'bytes': 38302489,
          'sha256': '01cca02b7d2d5168bbc35dd6f873497d7688bf37484b1c8c5dbdc1f37b34c385'},
  'manifestRevisionNote': 'Final branch head 1c7f21ccc changes only docs, tests and tooling; V8.3 starts from that exact head and preserves V8.2 tooling and ZIP untouched.'
 },
 'v83Predecessor': {
  'branch': 'freebuff/chamber-v83-chart-accessibility-1217', 'head': 'a123fd90a5824280687cce33259e7b43e8d21651',
  'packagedRevision': 'a590114d95f8aa10d86bd2da77cf1063d362c894', 'status': 'preserved_unchanged',
  'zip': {'path': '../chamber-v83-chart-accessibility/dist/Federalis-Chamber-V8.3-1217.zip', 'bytes': 38307403,
          'sha256': 'c399a6944329dab024965bb485481d8e19a8549c5c1eb80c20e329eb87fef7e5'},
  'manifestRevisionNote': 'Final branch head a123fd90a changes only V8.3 verification, ZIP and P1 benchmark evidence; V8.4 starts from that exact head and preserves V8.3 tooling and ZIP untouched.'
 },
 'v84Predecessor': {
  'branch': 'freebuff/chamber-v84-creator-integration-1217', 'head': '08f66e3f02497f8b4f6b5b552387d9db3cb3c309',
  'packagedRevision': 'b440d6eb09a516d827931b0f24efff3bda9fa6e1', 'status': 'preserved_unchanged',
  'zip': {'path': '../chamber-v84-creator-integration/dist/Federalis-Chamber-V8.4-1217.zip', 'bytes': 39655398,
          'sha256': 'a0987ff3ff2db9a29798400811234a64c56b982548232fe5d76f4e3b0bfe6be2'},
  'manifestRevisionNote': 'Final branch head 08f66e3f0 changes only V8.4 docs and verification tooling; V8.4.1 starts from that exact head and preserves V8.4 tooling and ZIP untouched.'
 },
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
  '294': 'Chamber 08 shared interface shell A/B released: src/lg-paper.css and src/ui.js (Settings #shell-sel; body[data-shell])',
  '297': 'Chamber 11 shell hardening and People/Office desk-column overlap fix, qualified draft-PR head 7fd947f2: src/screens.js, src/ui3.css, src/ui4.css and refreshed src/lg-paper.css/src/ui.js',
  '293': 'FB2 career-interface recovery released: src/menu.js tab-switch scroll reset (snap/restore)',
  '296': 'FB2 career evidence closure released: refreshed Executive opt-in evidence for the #293 menu blob, office-tab-scroll CLI fix, career closure docs; no runtime change',
  'v6': 'Released V6 consolidated preview head (base of this branch); V6 tooling and ZIP preserved',
  'v7': 'V7 branch claim commit (base for the consolidated revision)',
  'v7r': 'Released V7 consolidated preview head e1c3474e (base of V8); V7 tooling and ZIP preserved',
  '301': 'Published CH19 base national intelligence screens (dossier successor)',
  'ch19': 'CH19 scoped national-screen hardening and source transfer (PR #306 draft; no release marker; hosted failures match base)',
  'ch22': 'CH22 national-screen visual refinement (PR #309 draft; no release marker; scoped to natview.js/css, tests and QA)',
  'ch27base': 'V8 final base for CH27 playability work (PR #314 head 156f6d1e)',
  'ch27': 'CH27 chamber playability corrections (PR #312 draft; no release marker; scoped to lg-floor.css, tests and QA)',
  'ch34base': 'Exact #320 base (V8 final checkpoint 156f6d1e); scoped CH34 comparison overlay delta',
  'ch34': 'CH34 chamber visual coherence overlay (PR #320 draft; no release marker; comparison tooling and test only; no production src/ change)',
  'v82base': 'Exact #324 V8.2 base head 1c7f21ccc; V8.3 chart/accessibility comparison overlay starts here'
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
  {'file': 'src/comparison-v8.css', 'scope': '.lgx .lgx-panel > :not(summary)', 'reason': 'Render-bound panel bodies, not the whole <details>, so every summary stays in the accessibility tree.'},
  {'file': 'src/comparison-v8.css', 'scope': 'Elections at max-width 1366px', 'reason': 'Put the campaign desk first at 1280x720 so primary controls sit above the fixed command bar.'}
 ],
 'namespace': {'preview': 'federalis.compare12.', 'previousPreviews': ['federalis.compare11.', 'federalis.compare10.', 'federalis.compare09.', 'federalis.compare08.', 'federalis.compare07.', 'federalis.compare06.', 'federalis.compare05.'], 'normalGame': 'unchanged'},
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
 'shellIntegration': {
  'prs': [294, 297], 'release': pins['294'], 'head': pins['297'], 'branch': 'claude/chamber-shell-1216',
  'status': 'integrated_in_preview',
  'qualification': 'PR #294 has a release marker on claude/chamber-shell-1216. PR #297 head 7fd947f2ce32f3ea87aef55d1cf54cc3760f9d5f is a qualified draft-PR commit without a release marker; source files are pinned byte-exact and disclosed.',
  'sources': ['src/lg-paper.css', 'src/ui.js', 'src/screens.js', 'src/ui3.css', 'src/ui4.css'],
  'controls': {
   'settings': 'ST.shell (0 original / 1 Ledger / 2 Dispatch) exposed by #297 Settings control #shell-sel via stSet("shell", Number(value)).',
   'designs': 'Navigation A maps to Ledger (ST.shell=1), B maps to Dispatch (ST.shell=2); earlier slate and top-navigation prototypes remain selectable as proto-a/proto-b and suppress ST.shell.'
  },
  'sync': 'install.js adopts a Settings change into Preview.shell before draw and writes a Designs change through stSet("shell", n, 1), so Settings and Designs share one persisted state under federalis.compare12.rpsSet.',
  'reviewFixes': [
   'People desk-column helper officeDeskColH and office-avail label from #297 are present in src/screens.js, src/ui3.css and src/ui4.css (overlap correction).',
   'Removed the V6 install.js tab-switch scroll workaround so the #293 menu scroll reset is exercised directly.'
  ],
  'integrationPatches': ['The #297 ui.js dispatch is reconciled with V6: the build patch adds the Elections preview dispatch and calls legRecoveryView(ni) for Legislature so Original/M1/M2/A/B remain reachable from the combined build; the branch ui.js stays byte-exact #297.'],
  'review': ['All earlier design groups remain; owner choice A vs B is not inferred', 'Default original ST.shell=0 keeps untouched behavior; shell attributes apply only in game screens', 'No standalone shell pill, hash leak or secondary storage key is loaded']
 },
 'sourceIntegrity': {
  'chamber': 18, 'pr': 305, 'manifest': 'tools/qa/source-integrity.json', 'base': pins['v7r'],
  'fix': 'Canonical LF SHA-256 and Git blob SHA-1 pins; .gitattributes -text for nine pinned files so fresh Windows and Linux checkouts preserve LF; complete CRLF checkouts accepted and canonicalized; mixed EOL, lone CR, invalid UTF-8, tampered content and wrong blob pins rejected.',
  'files': {f: {k: (v if k != 'upstream' else v) for k, v in e.items()} for f, e in manifest['files'].items()},
  'hostedV7Diagnosis': 'Hosted tests/chamber-v7.test.js failed on Ubuntu because src/lg-paper.css checked out as LF while the test expected the Windows CRLF raw hash. Fixed by pinning canonical LF/blob identity and checkout attributes, not by replacing the expected hash.'
 },
 'ch19Integration': {
  'pr': 306, 'basePr': 301, 'base': pins['301'], 'head': pins['ch19'], 'branch': 'claude/chamber-national-hardening-1217',
  'status': 'integrated_in_preview',
  'qualification': 'CH19 published REPORT.md, a scoped correction, targeted natview tests passing locally and in hosted CI, and hosted runs whose failures match the unmodified #301 base. PR #306 remains draft and published no release marker; this draft-PR commit is pinned exact and disclosed.',
  'sources': ['src/natview.js', 'src/natview.css'],
  'hooks': ['index.html', 'src/menu.js', 'src/ui.js', 'tests/harness.js'],
  'a11yFix': manifest['ch19Integration']['a11yFix'],
  'cssScopeFix': manifest['ch19Integration']['cssScopeFix'],
  'themeCompatibilityFix': manifest['ch19Integration']['themeCompatibilityFix'],
  'ch22Integration': manifest['ch19Integration']['ch22Integration'],
 'ch27Integration': {
  'pr': 312, 'commit': pins['ch27'], 'base': pins['ch27base'], 'branch': 'claude/chamber-playability-1217',
  'status': 'integrated_in_preview', 'releaseMarker': False,
  'scope': 'CH27 CSS-only playability corrections for Elections campaign tiles, Legislature agenda band and Press wire/masthead. Applied in src/lg-floor.css; tests/chamber-playability-1217.test.js and docs/chamber-playability-1217/README.md document the delta. Pinned V7/V8 sources and national-screen files are unchanged.',
  'independentReview': 'CH27 hid the full legislative guidance paragraph with display:none and stated it was repeated in the guide. Independent review found no exact duplicate in the guide. V8.1 keeps the paragraph visible in the compact agenda band and adds a test that the unique warning text stays visible and readable.',
  'guidanceText': 'Work the legislation you have introduced, or draft a new proposal. A vote or signature is never guaranteed.',
  'packagedCssSha256': sha((src / 'lg-floor.css').read_bytes()),
  'hostedNote': 'PR #312 had no hosted runs; local CH27 negative control and V8.1 four-size, zoom, accessibility and interaction checks are recorded in docs/chamber-v81/.'
 },
  'controls': {
   'settings': 'ST.nat (0 original / 1 A / 2 B) exposed by Settings #nat-view via stSet("nat", Number(value)).',
   'designs': 'National screens field maps original/A/B to ST.nat 0/1/2; install.js adopts Settings changes before draw and writes Designs changes through stSet("nat", n, 1).',
   'url': '?nat=1|2 is honored by CH19 nvUrl(); Preview also maps ?nat=1|2 or ?national=A|B.'
  },
  'review': ['Only src/natview.js and src/natview.css are transferred from CH19 and refined by CH22 (PR #309 draft, no release marker); natview.js carries two recorded V8 accessibility label fixes (metric rows and B tile map) and natview.css scopes .nv-b under .nvr so National B bars do not collide with Night view .nv-b, both reversing exactly to the CH22 blobs; the rest of CH19/CH22 is research, tests and QA tooling.', 'The V8 preview excludes .nvr subtrees from generic Foundation button rules in chamber-foundation.css, matching the earlier .xg Executive workspace exclusion; CH19 screens now pass contrast under the Foundation theme.', 'Hooks in ui.js, menu.js and index.html are the recorded minimal deltas over pinned V7 sources; V7 hashes are preserved under manifest v7 and verified by reverse transform.', 'National screens remain off by default and every V7 preset preserves national original.', 'CH19 screens are pure reads; rendering creates no people, consumes no rnd() and does not mutate G.', 'CH27 playability corrections are CSS-only in src/lg-floor.css; V8.1 keeps the legislative guidance paragraph visible rather than hiding it.', 'No experimental simulation rulesets (#295/#299) or base-failure test changes are imported.']
 },
 'ch34Integration': {
  'pr': 320, 'commit': pins['ch34'], 'base': pins['ch34base'], 'branch': 'claude/chamber-visual-coherence-1217',
  'status': 'integrated_in_preview', 'releaseMarker': False,
  'sources': ['chamber-office-national.css', 'chamber-office-national.js'],
  'packagePath': 'tools/qa/comparison-v8_2/',
  'sourcePaths': ['tools/qa/comparison-v8/chamber-office-national.css', 'tools/qa/comparison-v8/chamber-office-national.js'],
  'scope': 'Comparison-package overlay only, wired into the V8.2 build after the institutional refinement files and before preview.js/main.js. No production src/ file, no natview.*, no V8/V8.1 tooling or prior package changed.',
  'review': [
   'Qualified #320 scope verified at exact head 7329462a: four files (test, V8 build wiring, overlay CSS/JS), no production runtime and no release marker.',
   'Office: under html[data-ch-theme="foundation"] In the papers shows whole sentences (or the full text clamped by CSS to four lines) instead of a 150-character mid-word cut; the original abbreviation regex bug is fixed in the overlay copy only. Trailing rail sections move under the shorter main column only when the height gap shrinks; DOM reorder, restored on resize, pure render.',
   'National A/B: painted header band and Energy grid band use only approved existing scene plates (national-atlas, economic-office, power-grid, archives) and the default procedural Justice backdrop. Applied only under the foundation theme on the existing optional National A/B screens; every preset and the default national choice stay original (off).',
   'Unique Legislature guidance paragraph from V8.1 is untouched and stays visible; no #320 file touches src/lg-floor.css or the warning text.',
   'Independent correction (CH37): CH34 set the Energy grid band and pictogram offset to 78px; at 2560x1600 desktop auto-zoom (body zoom 1.333) subpixel rounding made the title overlap the pictogram top by ~1.6px. V8.2 uses 86px band/offset and asserts title clearance at four sizes.',
   'Independent checks: matched four-size comparisons, actual browser zoom, axe/contrast, overflow and save-purity checks are recorded in docs/chamber-v82/.'
  ],
  'overlaySha256': {'chamber-office-national.css': sha((here / 'chamber-office-national.css').read_bytes()), 'chamber-office-national.js': sha((here / 'chamber-office-national.js').read_bytes())},
  'sourceSha256': {'chamber-office-national.css': sha(raw_blob('ch34', 'tools/qa/comparison-v8/chamber-office-national.css')), 'chamber-office-national.js': sha(raw_blob('ch34', 'tools/qa/comparison-v8/chamber-office-national.js'))},
  'corrections': [{'file': 'chamber-office-national.css', 'finding': 'Energy painted band and pictogram offset of 78px let the zoomed title overlap the smokestack pictogram by ~1.6px at 2560x1600 (body zoom 1.333).', 'fix': 'Band height and pictogram margin-top set to 86px; title stays clear at 1280, 1440, 1920 and 2560.'}],
  'defaultNational': 'original (unchanged; National A/B remain optional Designs choices, neither selected by any preset)',
  'guidanceText': 'Work the legislation you have introduced, or draft a new proposal. A vote or signature is never guaranteed.'
 },
 'ch43Integration': {
  'base': 'v82base', 'baseHead': pins['v82base'], 'status': 'comparison_overlay_corrections', 'releaseMarker': False,
  'packagePath': 'tools/qa/comparison-v8_3/',
  'sources': ['chamber-v83-charts.css', 'chamber-v83-charts.js'],
  'scope': 'V8.3 comparison overlay only; production src/ and natview.js/css are unchanged, V8/V8.1/V8.2 tooling and ZIPs are preserved, and default national stays original.',
  'overlaySha256': {'chamber-v83-charts.css': sha((here / 'chamber-v83-charts.css').read_bytes()), 'chamber-v83-charts.js': sha((here / 'chamber-v83-charts.js').read_bytes())},
  'corrections': [
   {'id': 'office-carry-pledge-contrast', 'finding': 'V8.1/V8.2 inherited axe color-contrast on button[onclick="inboxAct(40, pledge)"] at 1920 and 2560. Root cause: the inherited .it fade animation runs opacity 0->1 for 0.3s; a scan 120ms after render measured #51412b on #a68e60 (3.11:1) while the settled colors #261a10 on #f4cd85 are 10.6:1.', 'fix': 'Under the foundation theme, chamber-v83-charts.css sets html[data-ch-theme="foundation"] .office-desk .it{animation:none}, so decision buttons stay fully opaque from the first frame.'},
   {'id': 'ohio-rank-strip-accessible-name', 'finding': 'National A rank-strip button g[aria-label="Ohio: 3.6%, 28th highest"] failed axe label-content-name-mismatch (WCAG 2.5.3) because its visible label is OH.', 'fix': 'chamber-v83-charts.js prefixes the visible abbreviation when missing: OH — Ohio: 3.6%, 28th highest; state/value/rank data are unchanged.'},
   {'id': 'energy-generation-legend-clipping', 'finding': 'The Energy generation chart legend text Natural gas measured about 79.6 viewBox units in a 76-unit right gutter and overflowed the SVG right edge by 3.4-7.5px at four desktop sizes; the Generation heading also touched the top edge at 1920/2560.', 'fix': 'The Energy mix SVG viewBox widens its right gutter from 560 to 584 units and the Generation heading baseline moves from y=12 to y=16; data, units and the price panel are unchanged.'},
   {'id': 'history-timeline-quarter-label-clipping', 'finding': 'History timeline quarter labels sat on the viewBox bottom and overflowed it by 3-6px at every desktop size.', 'fix': 'Extend the timeline viewBox height by 6 units; all plotted events and labels keep their data positions.'},
   {'id': 'nation-rank-strip-abbreviation-clipping', 'finding': 'The selected/home state abbreviation in the Nation rank strip overflowed the viewBox bottom by 1.3-2px at 1920 and 2560.', 'fix': 'Extend the rank-strip viewBox height by 4 units.'},
   {'id': 'history-record-filter-zoom-overflow', 'finding': 'At 1280x720 with 200% real browser page zoom (640 CSS px), the History "Your career" voting-record filter select#vt kept its intrinsic width and crossed the viewport right edge.', 'fix': 'Under the foundation theme, chamber-v83-charts.css gives .nv-rec .row>select#vt max-width:100% and min-width:0, and below 700 CSS px wraps the search input onto its own line (flex-basis:100%) so the select stays inside the viewport; the voting data and timeline are unchanged.'}
  ],
  'auditedCharts': ['Nation map/legend/rank strip (metric rows and B tiles)', 'Economy overview/state/federal charts', 'Energy generation/price, plant pipeline, capacity and national map', 'Justice flow and released-dot chart', 'History world timeline and career chain'],
  'review': ['Only demonstrated clipping or accessibility defects are corrected; every change is post-render DOM/attribute or scoped CSS, with no data or state change and no production source edit.', 'Original national default and unique Legislature guidance are untouched; prior V7/V8/V8.1/V8.2 packages and ZIPs are preserved.', 'Comparison tooling and tests live in tools/qa/comparison-v8_3/ and tests/chamber-v83-charts-a11y.test.js; evidence is in docs/chamber-v83/.']
 },
 'careerNavigationIntegration': {
  'pr': 293, 'head': pins['293'], 'branch': 'freebuff/career-interface-recovery-1216', 'status': 'integrated_on_branch',
  'source': ['src/menu.js'],
  'scope': 'Tab-switch scroll reset in snap/restore is preserved from #293; V8 menu.js adds only the recorded CH19 national-screen hooks over that base, with the V7 blob recorded under the source-integrity manifest v7 entry.',
  'evidenceClosure': {
   'pr': 296, 'head': pins['296'], 'branch': 'freebuff/career-evidence-closure-1216', 'status': 'integrated_on_branch',
   'files': closure,
   'scope': 'Refreshed Executive opt-in evidence records src/menu.js blob cf7a56bd..., office-tab-scroll Playwright CLI and career closure docs; no runtime change.'
  }
 },
 'ch47Integration': {
  'prs': [326, 321], 'head': pins['ch47'], 'ch40Head': pins['ch40'], 'base': 'ch47base', 'baseHead': pins['ch47base'],
  'status': 'comparison_overlay_integration', 'releaseMarker': False,
  'packagePath': 'tools/qa/comparison-v8_4/',
  'sources': {
   'chamber-ch40.css': {'pr': 321, 'path': 'tools/qa/comparison-ch40/ch40.css', 'sha256': 'c71ada13f7ec613de1b91f559c47748144908440a03de83a7166c3d79e4bdf0d'},
   'chamber-ch40.js': {'pr': 321, 'path': 'tools/qa/comparison-ch40/ch40.js', 'sha256': 'c576fde6215bd99859487b00e23e2f3eb338357c763fadb7e5eb105369c6971e'},
   'chamber-ch42.css': {'pr': 326, 'path': 'tools/qa/comparison-ch42/ch42.css', 'sha256': 'af4ea34a73945e0dc1285ab1bd0cc028edbccf0575ad921e52060e5b924f9d28'},
   'chamber-ch42-info.css': {'pr': 326, 'path': 'tools/qa/comparison-ch42/info.css', 'sha256': '79595f86dd918e6a9a8a5dfbff1ef7955af2a2ff38f05ecadc8c64359a5a11cf'},
   'chamber-ch42.js': {'pr': 326, 'path': 'tools/qa/comparison-ch42/ch42.js', 'sha256': 'b4fb447156d798fd2a912dea9ff6df32faf38ec3afc0a61bdb000dd7f8733b39'}
  },
  'default': 'off (no data-ch40, data-ch42 or data-ch42i attributes; default creator, information screens and national view unchanged)',
  'toggles': ['?ch42=A|B|off creator (Alt+Shift+C cycles)', '?ch42i=R refined Office/People/Stories (sets CH40 A, reads-only fold)', '?ch40=A|B|off CH40 base overlay (Alt+Shift+K cycles)'],
  'scope': 'Comparison-package overlay only, wired last before preview/comparison-v8 and main.js. Preserves V8.3 CH43 chart/accessibility corrections, V8.2 CH34 overlay, CH34 Office choices, approved art and production src/; #325 is not imported.',
  'review': ['Only #326 CH42 creator A/B and R information overlays plus their #321 CH40 dependency are transferred, byte-exact; no production source, natview.*, V8/V8.1/V8.2/V8.3 tooling or ZIP changed.', 'All toggles stay separate and default off; existing Designs, Settings, national and lane switches are unchanged.', 'R uses only existing markup and a closed press-echo fold; no new art or assets are added.']
 },
 'ch51Integration': {
  'pr': 331, 'baseHead': pins['ch51base'], 'status': 'comparison_overlay_accessibility_closure', 'releaseMarker': False,
  'packagePath': 'tools/qa/comparison-v8_4_1/',
  'sources': {
   'chamber-v84-a11y.js': {'pr': None, 'path': 'tools/qa/comparison-v8_4_1/chamber-v84-a11y.js', 'sha256': '1a812ad8296d6735b54c7e446087942b200f824d2559a242d52543bb34caffca'}
  },
  'scope': 'V8.4.1 comparison overlay only: adds chamber-v84-a11y.js after the CH42 overlay. Production src/, natview.*, V8.4 tooling and ZIP and all earlier packages are unchanged; default presentation and every toggle stay off.',
  'findings': [
   {'id': 'default-creator-pv-scroll-focus', 'finding': 'V8.4 default-off creator audit recorded two inherited axe scrollable-region-focusable rows on #pv at 1440x900 200% emulation: the selected portrait made the preview pane scroll and the pane had no focusable content while only ?ch42=A|B added tabindex.', 'fix': 'chamber-v84-a11y.js marks any genuinely scrollable #pv (and other listed scroll regions) with tabindex=0 only while it scrolls and has no focusable content; no tab stop is added when it does not scroll. Visual layout is unchanged.'}
  ],
  'review': ['Only a post-render attribute is added at runtime, plus one overlay script; no production source edit, no visual design change, no new art.', 'Default off; ?ch42=A|B, ?ch42i=R and ?ch40=A|B keep their exact behavior and byte-exact source hashes.']
 },
 'graphicsReviewFixes': [
  {
   'id': 'executive-selection-hierarchy',
   'finding': 'Under the Foundation theme (dusk, ink and studio presets) every Executive workspace tab, agency row, switch and button inherited the solid brass primary style because generic chamber-foundation.css button selectors outranked .xg rules. Active and inactive controls were visually identical.',
   'fix': 'Excluded .xg workspace subtrees from the generic Foundation button rules in src/chamber-foundation.css so .xg-tabs button.on, .xg-ag.on and .xg-switch .s.on keep their own hierarchy from exgov.css/#291.',
   'files': ['src/chamber-foundation.css'],
   'verification': 'tests/chamber-v7.test.js and capture/browser geometry compare active vs inactive Executive tabs, agency rows and switches under foundation theme; contrast and review captures refreshed.'
  },
  {
   'id': 'people-office-overlap',
   'finding': 'V6 carried a People action column that could overlap the Office content column and a mislabeled availability line.',
   'fix': 'Integrated the #297 officeDeskColH layout helper, office-deskcol styles and the office-avail label correction.',
   'files': ['src/screens.js', 'src/ui3.css', 'src/ui4.css'],
   'verification': 'Shell regression tests and geometry overlap scan (tools/qa/shell-1216) run against the V7 build; review captures inspected.'
  },
  {
   'id': 'dispatch-rail-focus-overlay',
   'finding': 'Under Dispatch shell at desktop widths below 1700px, a pointer click on a rail destination or focus restored to the rail Designs button after closing the Designs dialog left :focus-within active. The rail stayed 218px wide over the 60px content column after the pointer left, clipping the left edge of the screen.',
   'fix': 'comparison-v8.css limits Dispatch non-hover rail expansion to keyboard-visible focus (:has(:focus-visible)); install.js blurs pointer-activated rail buttons after their click handler so keyboard activation still opens the rail while pointer use collapses it.',
   'files': ['tools/qa/comparison-v8/comparison-v8.css', 'tools/qa/comparison-v8/install.js'],
   'verification': 'Browser journeys assert the rail is 60px wide and the content column starts at 60px after Designs apply and after pointer navigation at 1280 and 1440; capture and review screenshots inspected.'
  },
  {
   'id': 'dispatch-rail-pin-accessible-name',
   'finding': 'The Dispatch rail pin visible label (Keep menu open / Collapse menu) was not contained in its aria-label, failing WCAG 2.5.3 label-in-name in axe.',
   'fix': 'install.js sets the rail pin accessible name from its visible label and keeps the longer explanation on the data-t tooltip.',
   'files': ['tools/qa/comparison-v8/install.js'],
   'verification': 'All four browser suite sizes run axe (WCAG 2.0/2.1 A/AA) with zero violations; the rail scope is scanned at 1280.'
  },
  {
   'id': 'designs-dialog-auto-zoom',
   'finding': 'At 2560x1600 the application auto zoom (ST.au, body zoom 1.333) also scales the top-layer Designs dialog, so its 90vh cap became 1833px visual and the Apply/Cancel footer sat below the viewport. The 2560 browser journey could not reach Designs apply.',
   'fix': 'comparison-v8.css caps #designs max-height and max-width by the root --z zoom factor (calc(90vh / var(--z, 1))) so the dialog stays inside the visual viewport and its footer is reachable by scrolling.',
   'files': ['tools/qa/comparison-v8/comparison-v8.css'],
   'verification': 'The four-size browser suite (including 2560x1600 at device scale 1.25) applies Designs options through the dialog; tests/chamber-v7.test.js pins the zoom rule.'
  }
  ,
  {
   'id': 'v82-perf-identity',
   'finding': 'CH29 perf-desktop.json listed the same V8 revision 156f6d1e for both the V8 and V8.1 package builds because git rev-parse ran inside package copies without their own .git.',
   'fix': 'New CH37 performance harness (tools/qa/ch37/perf-desktop.js) records each build source identity, package manifest schema/revision and SHA-256 of key source/overlay/package files, and fails if two builds share the same identity.',
   'files': ['tools/qa/ch37/perf-desktop.js'],
   'verification': 'docs/chamber-v82/perf-desktop.json rows carry distinct package manifests, source revisions and overlay evidence hashes for V7, V8, V8.1 and V8.2.'
  },
  {
   'id': 'v82-overlay-scope',
   'finding': 'CH34 overlay was reviewed for scope, rendering purity, hidden guidance and default changes before integration.',
   'fix': 'Transferred byte-exact into tools/qa/comparison-v8_2 only; build pins the exact four-file PR delta and refuses production runtime changes; V8/V8.1 tooling and ZIPs stay untouched; tests/chamber-v82-coherence.test.js asserts the unique Legislature warning stays visible, presets keep national original, and overlay CSS uses only approved plates.',
   'files': ['tools/qa/comparison-v8_2/chamber-office-national.css', 'tools/qa/comparison-v8_2/chamber-office-national.js', 'tools/qa/comparison-v8_2/build.py', 'tests/chamber-v82-coherence.test.js'],
   'verification': 'Focused Node tests, four-size browser suite, actual zoom, contrast and fresh extraction verification in docs/chamber-v82/.'
  },
  {
   'id': 'v83-chart-accessibility',
   'finding': 'V8.2 evidence showed inherited Office carry-pledge contrast failures at 1920/2560, national A Ohio rank-strip accessible name mismatch, Energy generation legend clipping and minor bottom-edge clipping in the History timeline and Nation rank strip.',
   'fix': 'V8.3 comparison overlay adds chamber-v83-charts.css (disables the foundation .it fade opacity animation) and chamber-v83-charts.js (post-render DOM only: prefixes the visible abbreviation in rank-strip aria-label, widens the Energy chart viewBox right gutter and raises its heading, adds bottom viewBox margin to the History timeline and Nation rank strip).',
   'files': ['tools/qa/comparison-v8_3/chamber-v83-charts.css', 'tools/qa/comparison-v8_3/chamber-v83-charts.js', 'tests/chamber-v83-charts-a11y.test.js'],
   'verification': 'docs/chamber-v83/ browser, matched comparison, real zoom, contrast, keyboard/focus and extraction evidence.'
  },
  {
   'id': 'v84-creator-integration',
   'finding': 'V8.3 package had the V8.1 creator and unrefined information layout; #326 CH42 offers two creator designs and the R Office/People/Stories candidate without touching production source.',
   'fix': 'Integrated byte-exact #326 overlays and their #321 CH40 dependency as a separate default-off V8.4 package over V8.3; all prior toggles, V8.3 chart/accessibility corrections, CH34 choices, approved art and production source are preserved and #325 is excluded.',
   'files': ['tools/qa/comparison-v8_4/chamber-ch40.css', 'tools/qa/comparison-v8_4/chamber-ch40.js', 'tools/qa/comparison-v8_4/chamber-ch42.css', 'tools/qa/comparison-v8_4/chamber-ch42-info.css', 'tools/qa/comparison-v8_4/chamber-ch42.js', 'tests/chamber-v84-creator-integration.test.js'],
   'verification': 'docs/chamber-v84/ matched screenshots, audit, real zoom, contrast, keyboard, save/extraction checks.'
  },
  {
   'id': 'v84-accessibility-closure',
   'finding': 'V8.4 default-off creator preview (#pv) failed axe scrollable-region-focusable at 200% emulation once a portrait was selected; the preview pane scrolled with no focusable content and only the CH42 A/B overlay added tabindex.',
   'fix': 'V8.4.1 adds one comparison overlay script (chamber-v84-a11y.js) loaded last: it sets tabindex=0 on a scrollable region only while it scrolls and has no focusable content, and removes it otherwise. No visual change, no production source edit, no new art.',
   'files': ['tools/qa/comparison-v8_4_1/chamber-v84-a11y.js', 'tools/qa/comparison-v8_4_1/build.py', 'tools/qa/comparison-v8_4_1/bundle.py', 'tools/qa/comparison-v8_4_1/verify.cjs', 'tests/chamber-v841-accessibility-closure.test.js'],
   'verification': 'docs/chamber-v841/ baseline-vs-candidate audit, real browser zoom, keyboard reachability, contact sheet and extracted ZIP verification.'
  }

 ],
 'unifiedDesignControls': {
  'fields': ['opening', 'shell', 'elections', 'press', 'legislature', 'executive', 'night', 'theme', 'people', 'courts', 'stories', 'laws', 'refine', 'national'],
  'tokens': 'Canonical Opening C / Chamber token block in src/comparison-v8.css applies to body lane subtrees, .lgx.cir-refined and .xg.cir-exec so every design renders under Original, Foundation and Chamber 01 themes.',
  'narrowed': 'V8 keeps one Designs dialog (Alt+G), one storage namespace and one set of switches; Settings Interface shell and Designs Navigation share ST.shell, Settings National screens and Designs National screens share ST.nat, and no lane pill or lane-specific storage key is loaded.'
 }
}
write(root / 'SOURCES.json', json.dumps(sources, indent=2))
# Pinned design files, including Opening C byte-exact files.
for pr, folder, names in [
 (266, 'tools/qa/opening/', ['opening.css', 'opening.js']),
 (268, 'src/', ['proto.css']),
 (269, 'tools/qa/press-preview/', ['media.css', 'media.js']),
 (273, 'src/', ['elections.js', 'elections.css']),
 (274, 'src/', ['legislature.js', 'legislature.css']),
 (277, 'src/', ['exgov.js', 'exgov.css']),
 (281, 'src/', ['nightview.js', 'night.css'])]:
 for name in names: write(src / name, blob(pr, folder + name))
write(src / 'natview.js', Path('src/natview.js').read_text(encoding='utf8'))
write(src / 'natview.css', Path('src/natview.css').read_text(encoding='utf8'))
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
s = patch(s, '&&typeof legView==="function"?legView(ni)', '&&typeof legRecoveryView==="function"?legRecoveryView(ni)')
s = patch(s, 'class="nb" aria-hidden="true">${ni}</span>', 'class="nb" aria-hidden="true" data-count="${ni}"></span>')
s = patch(s, '<div class="foot">', '<div class="foot"><button class="nv looks" onclick="Preview.open()" aria-label="Designs" title="Designs (Alt+G)">◈ <span>Designs</span></button>')
write(src / 'ui.js', s)
# V6 preview, adapter boundary, foundation styles and pinned Chamber lane transfers.
for name in ['preview.js', 'preview.css', 'install.js', 'comparison-v8.css', 'chamber-adapter.js', 'chamber-foundation.css', 'chamber01.css', 'chamber-art.css', 'chamber-art.js', 'people-courts.css', 'stories-laws.css', 'chamber-institutional.css', 'chamber-institutional.js', 'chamber-office-national.css', 'chamber-office-national.js', 'chamber-v83-charts.css', 'chamber-v83-charts.js', 'chamber-ch40.css', 'chamber-ch40.js', 'chamber-ch42.css', 'chamber-ch42-info.css', 'chamber-ch42.js', 'chamber-v84-a11y.js']:
 shutil.copyfile(here / name, src / name)
if sha((src / 'chamber01.css').read_bytes()) != lanes['theme']['transferred']['sha256']: raise ValueError('Copied Chamber 01 CSS hash mismatch')
for f, info in lanes['art']['files'].items():
 if sha((src / Path(f).name).read_bytes()) != info['transferredSha256']: raise ValueError('Copied Chamber 02 file hash mismatch: ' + f)
if sha((src / 'people-courts.css').read_bytes()) != lanes['peopleCourts']['files']['chamber/pj.css']['transferredSha256']: raise ValueError('Copied People/Courts file hash mismatch')
if sha((src / 'stories-laws.css').read_bytes()) != lanes['storiesLaws']['files']['chamber/sl.css']['transferredSha256']: raise ValueError('Copied Stories/Laws file hash mismatch')
for name in ('chamber-institutional.css', 'chamber-institutional.js'):
 if sha((src / name).read_bytes()) != lanes['institutional']['files']['tools/qa/chamber-institutional-refinement/' + name]['transferredSha256']: raise ValueError('Copied institutional refinement hash mismatch: ' + name)
for _f, _h in {'chamber-v83-charts.css': '43980e178708c87f6c1d5e8e8ddf790ab8cc73ba8ed8ef06c01f9cc6dd68f983', 'chamber-v83-charts.js': 'aff6429e007b13d2ab3fe349bd63a07881d79c6fecc46f4b4f3f8305f873353d'}.items():
 if sha((here / _f).read_bytes()) != _h or (src / _f).read_bytes() != (here / _f).read_bytes(): raise ValueError('CH43 V8.3 overlay hash mismatch: ' + _f)
for _f, _h in {'chamber-ch40.css': 'c71ada13f7ec613de1b91f559c47748144908440a03de83a7166c3d79e4bdf0d', 'chamber-ch40.js': 'c576fde6215bd99859487b00e23e2f3eb338357c763fadb7e5eb105369c6971e', 'chamber-ch42.css': 'af4ea34a73945e0dc1285ab1bd0cc028edbccf0575ad921e52060e5b924f9d28', 'chamber-ch42-info.css': '79595f86dd918e6a9a8a5dfbff1ef7955af2a2ff38f05ecadc8c64359a5a11cf', 'chamber-ch42.js': 'b4fb447156d798fd2a912dea9ff6df32faf38ec3afc0a61bdb000dd7f8733b39'}.items():
 if sha((here / _f).read_bytes()) != _h or (src / _f).read_bytes() != (here / _f).read_bytes(): raise ValueError('CH47 V8.4 overlay hash mismatch: ' + _f)
if sha((here / 'chamber-v84-a11y.js').read_bytes()) != '1a812ad8296d6735b54c7e446087942b200f824d2559a242d52543bb34caffca' or (src / 'chamber-v84-a11y.js').read_bytes() != (here / 'chamber-v84-a11y.js').read_bytes(): raise ValueError('CH51 V8.4.1 accessibility overlay hash mismatch')
write(src / 'chamber-lanes.js', 'const CHAMBER_LANES = ' + json.dumps(lanes) + ';\n')
html = blob(274, 'index.html')
html = patch(html, '<link rel="stylesheet" href="src/exdesk.css">', '<link rel="stylesheet" href="src/exdesk.css">\n<link rel="stylesheet" href="src/exgov.css">\n<link rel="stylesheet" href="src/natview.css">')
html = patch(html, '<script src="src/almanac.js"></script>', '<script src="src/almanac.js"></script>\n<script src="src/natview.js"></script>')
html = patch(html, '</head>', ''.join('<link rel="stylesheet" href="src/' + n + '.css">\n' for n in ['proto', 'opening', 'elections', 'media', 'night', 'chamber-foundation', 'chamber01', 'chamber-art', 'people-courts', 'stories-laws', 'chamber-institutional', 'chamber-office-national', 'chamber-v83-charts', 'chamber-ch40', 'chamber-ch42', 'chamber-ch42-info', 'preview', 'comparison-v8']) + '<script src="src/chamber-lanes.js"></script>\n<script src="src/preview.js"></script></head>')
html = patch(html, '<script src="src/exview.js"></script>', '<script src="src/exview.js"></script>\n<script src="src/exgov.js"></script>')
html = patch(html, '<script src="src/hq.js"></script>', '<script src="src/hq.js"></script>\n<script src="src/nightview.js"></script>')
html = patch(html, '<script src="src/main.js">', ''.join('<script src="src/' + n + '.js"></script>\n' for n in ['opening', 'elections', 'media', 'chamber-adapter', 'install', 'chamber-institutional', 'chamber-art', 'chamber-office-national', 'chamber-v83-charts', 'chamber-ch40', 'chamber-ch42', 'chamber-v84-a11y']) + '<script src="src/main.js">')
html = patch(html, '<script src="src/opening.js">', '<script src="src/capture.js"></script><script src="src/opening.js">')
write(src / 'capture.js', 'Preview.base={menuScreen,stepH,pvH,navH,pfGridH};')
write(game / 'index.html', html)
shutil.copyfile(here / 'start.html', root / 'START HERE.html')
