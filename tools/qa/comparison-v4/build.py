"""Assemble the consolidated Graphics Recovery 12 V4 comparison from pinned reviewed Git blobs.

Run from a clean checkout with all pinned commits available. Nothing is merged: the game is copied by
tools/package.js and the reviewed design files are read from the named commits below.
"""
from pathlib import Path
import subprocess as sp, shutil, json
here=Path(__file__).parent
pins={
 '264':'145e968aa46f916a3ae4a51c2b2bff29cf031a03',
 '266':'9c2b61e0a7c558863b8dfaa62545a84e3a303156',
 '267':'bb75ba218fd497dfd9bb4330200fe9c8b09316b9',
 '268':'fb858015070153dd48ec737e30707c445f654cdf',
 '269':'fe9540c76d124f816c214890d344476cb5b57707',
 '270':'b6bdc24106ea62252ac7df640f6f5ddd7d3a37aa',
 '273':'f8247bdd7da41d7ffff87f56fcd5bad0c8c07f1f',
 '274':'b24a51ba4a0dc5ec372cd41e6d6800541801fc90',
 '277':'7b9081342c17b983a06c089bed1fee769e2ca600',
 '279':'46a26c2a475d695bd3ae1c12295c306f1a5f65be',
 '283':'aa78b7dcd5bc3dd27a3a31687405d23d9a7ab7df',
 '281':'c0f9bac6d27e95f2192f725cfd7cf8c4e6f2de96',
 '284':'79e732ca06a77dc5ec2020216ad8f72ecd5db10e'}
pending={
 '272':{'pr':272,'head':'0f873ceee2dbef4580e3a1486b497d3618a64c60','status':'superseded_by_277',
        'reason':'Draft #272 was superseded by released #277; V3/V4 integrate the released #277 Executive alternatives.'},
 '278':{'pr':278,'head':'1e80328fe04371890bf3d747d2b937ca2739dbe1','status':'superseded_by_281',
        'reason':'Draft #278 was superseded by released #281, which fixes its gallery DOM-value and preview reflection findings.'},
 '281':{'pr':281,'head':pins['281'],'status':'integrated_preview_only_runtime',
        'reason':'Exact released #281 runtime delta (src/nightview.js, src/night.css) is included for visual review only. Its developer preview tooling is excluded. FB2 desktop security closure #284 is released at 79e732ca06a77dc5ec2020216ad8f72ecd5db10e and fixes the four inherited base test/tool CodeQL findings in its own branch; those test/tool files are outside this package. Production security clearance requires owner integration of #284 and is not claimed here.'}
}
def blob(pr,name):
 return sp.check_output(['git','show',pins[str(pr)]+':'+name]).decode()
def patch(s,a,b):
 if s.count(a)!=1: raise ValueError(a)
 return s.replace(a,b)
def write(file,s): file.write_bytes(s.encode())
def changed(a,b,paths):
 out=sp.check_output(['git','diff','--name-only',pins[a],pins[b],'--']+paths).decode().splitlines()
 return set(x.strip() for x in out if x.strip())
# Verify the exact scoped reviewed deltas before composing them.
if changed('270','273',['src','index.html'])!= {'src/elections.css','src/elections.js'}:
 raise ValueError('Unexpected #273 runtime scope')
if changed('264','274',['src','index.html'])!= {'index.html','src/legislature.css','src/legislature.js','src/menu.js','src/ui.js'}:
 raise ValueError('Unexpected #274 runtime scope')
# #277 is additive to the V2 game source: only its two scoped Executive files are used. The older career.js and
# office.js in its lineage are not copied, so the #267 campaign lifecycle fixes in V2 stay exact.
if changed('279','277',['src','index.html'])!= {'src/career.js','src/office.js','src/exgov.css','src/exgov.js'}:
 raise ValueError('Unexpected #277 scoped delta')
if git_head:=sp.check_output(['git','rev-parse','--verify',pins['277']+'^{commit}'],text=True).strip():
 if git_head!=pins['277']: raise ValueError('Unexpected #277 release head')
# #281 is released and changes only its scoped runtime files relative to #264. Its flagged developer-only tooling
# (preview package scripts and inherited base test/tool findings) is never copied into this package.
if changed('264','281',['src','index.html'])!= {'index.html','src/night.css','src/nightview.js'}:
 raise ValueError('Unexpected #281 runtime scope')
if sp.check_output(['git','rev-parse','--verify',pins['281']+'^{commit}'],text=True).strip()!=pins['281']:
 raise ValueError('Unexpected #281 release head')
marker281=sp.check_output(['git','log','-1','--format=%s',pins['281']],text=True)
if '"action":"release"' not in marker281 or '"branch":"freebuff/election-night-gate-closure-1215"' not in marker281:
 raise ValueError('Unexpected #281 release marker')
for f in ['src/nightview.js','src/night.css']:
 if Path(f).read_text(encoding='utf8')!=blob(281,f): raise ValueError('Branch runtime differs from #281: '+f)
# #284 (FB2 desktop security closure) is released at its exact head. It fixes four inherited base test/tool CodeQL
# findings and changes no game runtime file. Those fixed test/tool files stay outside this package, which excludes them.
if changed('281','284',['src','index.html']): raise ValueError('Unexpected #284 runtime scope')
if sp.check_output(['git','rev-parse','--verify',pins['284']+'^{commit}'],text=True).strip()!=pins['284']:
 raise ValueError('Unexpected #284 release head')
marker284=sp.check_output(['git','log','-1','--format=%s',pins['284']],text=True)
if '"action":"release"' not in marker284 or '"branch":"freebuff/desktop-security-closure-1215"' not in marker284:
 raise ValueError('Unexpected #284 release marker')
if changed('281','284',['tests','tools'])!={'tests/courts-judicial-classification.test.js','tests/desktop-security-closure.test.js','tools/qa/save/old-save.js'}:
 raise ValueError('Unexpected #284 test/tool scope')
root=Path('dist/Comparison')
game=root/'Game'
src=game/'src'
if root.exists(): raise ValueError('Move the previous comparison aside first')
sp.run(['node','tools/package.js'],check=True)
shutil.copytree('dist/Federalis',game)
for f in ['office.js','career.js']:
 if (src/f).read_text()!=blob(267,'src/'+f): raise ValueError(f)
sources={
 'schema':'federalis-graphics-comparison-v4',
 'base':'264',
 'previousPackage':{'pr':283,'head':pins['283']},
 'pins':pins,
 'treatments':{
  '264':'Game, assets, original renderers and original Legislature',
  '266':'Three openings with reversible wizard functions',
  '267':'campaign.js/office.js campaign lifecycle fixes and tests',
  '268':'Two shell/navigation styles controlled on render',
  '269':'Print and Broadcast Press with reversible original view',
  '270':'Elections A/B/C base and CSS',
  '273':'Elections refinement: exact src/elections.js and src/elections.css',
  '274':'Legislature Original/M1/M2/A/B: exact src/legislature.js, src/legislature.css and menu/ui/index hooks',
  '277':'Executive Original/A/B: exact src/exgov.js and src/exgov.css, loaded after exview.js before comparison install',
  '281':'Election Night Original/A/B: exact src/nightview.js and src/night.css, loaded after hq.js; preview-only runtime delta',
  '284':'FB2 desktop security closure (external, not imported): fixes four inherited base test/tool CodeQL findings; flagged test/tool files stay outside this package'
 },
 'pending':pending,
 'executiveIntegration':{
  'pin':'277',
  'files':['src/exgov.js','src/exgov.css'],
  'loadOrder':'exgov.js loads after govui.js, menu.js and exview.js and before comparison install.js, so its vX/banner wrappers run on the real Executive path with no double draw.',
  'review':['wraps vX and banner only when ST.exg is a or b','ST.ex2 old desk preview is disabled when a layout is selected','fallback returns the shipped vX with a visible alert and counts the failure','XGVIEW state, xgSafe escaping and lazy levers preserved','career.js/office.js from #277 are excluded to preserve #267 fixes']
 },
 'nightIntegration':{
  'pin':'281',
  'files':['src/night.css','src/nightview.js'],
  'loadOrder':'night.css loads with comparison styles; nightview.js loads after hq.js and before comparison install.js. The adapter sets window.__NIGHT_VARIANT__ before each draw; Original/empty delegates to the shipped nightH byte-for-byte.',
  'scope':'Exact #281 runtime delta only; no old simulation, index or harness wholesale import; no #281 developer preview tooling. Preview-only candidate with no release clearance.',
  'review':['default nightH delegates unchanged and rendering does not mutate G.en','A broadcast and B dossier use real G.en frames, shares, EV, state calls and career record with escaped text','Next report, Skip to results and Continue use the real handlers','focus trap, keyboard wrap and return focus use the existing .night[role=dialog] modal path','focus visibility fix in install.js scrolls a focused Night control into view after the shared modal focus path (tall results opened at final)','comparison-v4.css short-desktop refinement keeps presidential A final result and Continue above the fold at 1280x720; #281 night.css stays byte-exact','save and next-quarter equivalence verified for Original/A/B','safe static gallery and no remote requests'],
  'security':'#281 fixed its gallery DOM-value sink and preview-server reflection. Four inherited base CodeQL findings (tests/courts-judicial-classification.test.js and tools/qa/save/old-save.js) are fixed in released FB2 desktop security closure #284 at 79e732ca06a77dc5ec2020216ad8f72ecd5db10e; their test/tool files are not imported by this package. Production security clearance requires owner integration of #284 and is not claimed here.'
 },
 'securityClosure':{
  'pr':284,
  'head':pins['284'],
  'status':'released_external',
  'scope':'FB2 desktop-security-closure-1215 released marker 79e732ca06a77dc5ec2020216ad8f72ecd5db10e fixes four inherited base CodeQL findings in tests/courts-judicial-classification.test.js and tools/qa/save/old-save.js; no game runtime file changes.',
  'packageTreatment':'Those fixed test/tool files are not included in this V4 ZIP and flagged paths are excluded. Production security clearance requires owner integration of #284 and is not claimed here.'
 },
 'optimizations':[
  {'file':'src/legislature.js','pin':'274',
   'reason':'Delay closed details content (routine bill cards, division names, resolved/full record) until opened; reduces initial DOM and render cost without changing visible design, controls or state.',
   'handlers':['LGX.openBreakdown','LGX.openRoutine','LGX.openRecord']},
  {'file':'src/comparison-v4.css','scope':'.lgx .lgx-panel > :not(summary)',
   'reason':'Render-bounding for off-screen Legislature panel bodies (content-visibility:auto with remembered intrinsic size). Scoped to bodies, not the whole <details>, because Chromium omits skipped content-visibility subtrees from the accessibility tree; V4 independently verifies keyboard focus, screen-reader exposure of all panel summaries, scrolling/late layout, p95 and full interaction cost. Static markup caching was measured under 0.3 ms and risked stale state, so no prebuilt stale DOM is kept.'},
  {'file':'src/comparison-v4.css','scope':'Elections at max-width 1366px',
   'reason':'Put the campaign desk first in the reading column at 1280x720 desktop widths so the primary fundraising and advertising controls are visible above the fixed command bar in A/B/C. #273 files stay exact.'}
 ],
 'namespace':{'preview':'federalis.compare08.','previousPreviews':['federalis.compare07.','federalis.compare06.','federalis.compare05.'],'normalGame':'unchanged'}
}
write(root/'SOURCES.json',json.dumps(sources,indent=2))
for pr,folder,names in [
 (266,'tools/qa/opening/',['opening.css','opening.js']),
 (268,'src/',['proto.css']),
 (269,'tools/qa/press-preview/',['media.css','media.js']),
 (273,'src/',['elections.js','elections.css']),
 (274,'src/',['legislature.js','legislature.css','menu.js','ui.js']),
 (277,'src/',['exgov.js','exgov.css']),
 (281,'src/',['nightview.js','night.css'])]:
 for name in names: write(src/name,blob(pr,folder+name))
# Delay content inside closed <details> panels in the #274 Legislature alternatives. Rendering is unchanged;
# content is built on the native toggle event from the live model, so opened panels stay complete and real.
s=(src/'legislature.js').read_text(encoding='utf8')
s=patch(s,
 '      ${full ? `<details class="lgx-breakdown"><summary>Names by recorded vote</summary>${groups.map(([k, label, ids]) => `<div class="lgx-names"><small>${label} · ${ids.length}</small><div>${ids.map(id => `<span>${E(nmOfId(id))}</span>`).join("")}</div></div>`).join("")}</details>` : ""}',
 '      ${full ? `<details class="lgx-breakdown" data-bill="${b.id}" ontoggle="LGX.openBreakdown(this)"><summary>Names by recorded vote</summary><div data-lgx-body></div></details>` : ""}')
s=patch(s,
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
s=patch(s,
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
s=patch(s,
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
write(src/'legislature.js',s)
def read(name): return (src/name).read_text(encoding='utf8')
# Separate save slots and settings, including packed values. Keep experimental IDB out.
for name in ['sim.js','menu.js']:
 write(src/name,read(name).replace('localStorage','comparisonStorage'))
# #274's menu.js predates the #270/#273 Elections masthead hook; restore that scoped call on top of #274's menu.
s=read('menu.js')
s=patch(s,'case"Elections":return sceneH("hq","Campaign headquarters",esc(me.nm)+" for "+sn(G.home),"Races, polls and the machine that wins them.",portrait(me,112,"priority"),11);',
        'case"Elections":return typeof electionsBannerH==="function"?electionsBannerH():sceneH("hq","Elections",esc(me.nm)+" · "+sn(G.home),"Candidacy, campaign, polling and the count.",portrait(me,104,"priority"),11);')
write(src/'menu.js',s)
write(src/'save-browser.js',patch(read('save-browser.js'),'typeof location!=="undefined"&&new URLSearchParams(location.search).get("storage")==="idb"','false'))
# Install once. Dispatch original wizard functions when the player selects the baseline.
s=read('opening.js')
s=patch(s,'typeof location==="undefined"?null:new URLSearchParams(location.search).get("opening")','Preview.opening')
s=patch(s,'if(active()){','{')
s=patch(s,'mode=k;','mode=k;Preview.opening=k;')
s=patch(s,'return {active,screen','return {select:k=>{mode=k},active,screen')
s=patch(s,'</nav>`;','<button onclick="Preview.open()">Designs</button></nav>`;')
s=patch(s,'const button=e.target.closest("button");','if(!active())return;const button=e.target.closest("button");')
write(src/'opening.js',s)
s=read('media.js')
s=patch(s,'new URLSearchParams(location.search).get("press")','Preview.press')
s=patch(s,'if (!["A","B"].includes(mode)) return;','')
s=patch(s,'if(mode==="original")return original();','mode=Preview.press;if(mode==="original")return original();')
s=patch(s,'case "view":mode=v;', 'case "view":Preview.press=mode=v;')
write(src/'media.js',s)
# Reconcile shared hooks: #274's legRecoveryView dispatch plus the comparison Elections dispatch and Designs entry.
s=read('ui.js')
s=patch(s,'${tab==="Legislature"','${tab==="Elections"&&electionsPreviewActive()?electionsView():tab==="Legislature"')
s=patch(s,'class="nb" aria-hidden="true">${ni}</span>', 'class="nb" aria-hidden="true" data-count="${ni}"></span>')
s=patch(s,'<div class="foot">','<div class="foot"><button class="nv looks" onclick="Preview.open()" aria-label="Designs" title="Designs (Alt+G)">◈ Designs</button>')
write(src/'ui.js',s)
for name in ['preview.js','preview.css','install.js','comparison-v4.css']: shutil.copyfile(here/name,src/name)
html=blob(274,'index.html')
html=patch(html,'<link rel="stylesheet" href="src/exdesk.css">','<link rel="stylesheet" href="src/exdesk.css">\n<link rel="stylesheet" href="src/exgov.css">')
html=patch(html,'</head>',''.join('<link rel="stylesheet" href="src/'+n+'.css">\n' for n in ['proto','opening','elections','media','night','preview','comparison-v4'])+'<script src="src/preview.js"></script></head>')
html=patch(html,'<script src="src/exview.js"></script>','<script src="src/exview.js"></script>\n<script src="src/exgov.js"></script>')
html=patch(html,'<script src="src/hq.js"></script>','<script src="src/hq.js"></script>\n<script src="src/nightview.js"></script>')
html=patch(html,'<script src="src/main.js">',''.join('<script src="src/'+n+'.js"></script>\n' for n in ['opening','elections','media','install'])+'<script src="src/main.js">')
html=patch(html,'<script src="src/opening.js">','<script src="src/capture.js"></script><script src="src/opening.js">')
write(src/"capture.js","Preview.base={menuScreen,stepH,pvH,navH,pfGridH};")
write(game/'index.html',html)
shutil.copyfile(here/'start.html',root/'START HERE.html')
