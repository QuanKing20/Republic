"""Assemble the consolidated Graphics Recovery 10 V3 comparison from pinned reviewed Git blobs.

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
 '279':'46a26c2a475d695bd3ae1c12295c306f1a5f65be'}
pending={
 '272':{'pr':272,'head':'0f873ceee2dbef4580e3a1486b497d3618a64c60','status':'superseded_by_277',
        'reason':'Draft #272 was superseded by released #277; V3 integrates the released #277 Executive alternatives.'},
 '278-successor':{'pr':278,'originalHead':'1e80328fe04371890bf3d747d2b937ca2739dbe1',
        'branch':'freebuff/election-night-gate-closure-1215','status':'excluded_pending_release_and_review',
        'reason':'FB2 had no released fixed exact revision with independent security/QA review at build time; V3 is Executive-ready and election-night remains pending.'}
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
root=Path('dist/Comparison')
game=root/'Game'
src=game/'src'
if root.exists(): raise ValueError('Move the previous comparison aside first')
sp.run(['node','tools/package.js'],check=True)
shutil.copytree('dist/Republic',game)
for f in ['office.js','career.js']:
 if (src/f).read_text()!=blob(267,'src/'+f): raise ValueError(f)
sources={
 'schema':'republic-graphics-comparison-v3',
 'base':'264',
 'previousPackage':{'pr':279,'head':pins['279']},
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
  '277':'Executive Original/A/B: exact src/exgov.js and src/exgov.css, loaded after exview.js before comparison install'
 },
 'pending':pending,
 'executiveIntegration':{
  'pin':'277',
  'files':['src/exgov.js','src/exgov.css'],
  'loadOrder':'exgov.js loads after govui.js, menu.js and exview.js and before comparison install.js, so its vX/banner wrappers run on the real Executive path with no double draw.',
  'review':['wraps vX and banner only when ST.exg is a or b','ST.ex2 old desk preview is disabled when a layout is selected','fallback returns the shipped vX with a visible alert and counts the failure','XGVIEW state, xgSafe escaping and lazy levers preserved','career.js/office.js from #277 are excluded to preserve #267 fixes']
 },
 'optimizations':[
  {'file':'src/legislature.js','pin':'274',
   'reason':'Delay closed details content (routine bill cards, division names, resolved/full record) until opened; reduces initial DOM and render cost without changing visible design, controls or state.',
   'handlers':['LGX.openBreakdown','LGX.openRoutine','LGX.openRecord']},
  {'file':'src/comparison-v3.css','scope':'.lgx .lgx-panel',
   'reason':'Render-bounding for off-screen Legislature panels (content-visibility:auto with remembered intrinsic size). Static markup caching was measured at under 0.3 ms and risked stale state, so no prebuilt stale DOM is kept.'},
  {'file':'src/comparison-v3.css','scope':'Elections at max-width 1366px',
   'reason':'Put the campaign desk first in the reading column at 1280x720 desktop widths so the primary fundraising and advertising controls are visible above the fixed command bar in A/B/C. #273 files stay exact.'}
 ],
 'namespace':{'preview':'republic.compare07.','previousPreviews':['republic.compare06.','republic.compare05.'],'normalGame':'unchanged'},
 'chamberArt':{
  'assignment':'FB2 CHAMBER 02 — scene/art coherence (comparison overlay only)',
  'cReference':{'pin':'266','head':pins['266'],'file':'tools/qa/opening/opening.css','scope':'.op-C'},
  'files':['src/chamber-art.js','src/chamber-art.css'],
     'treatments':{'elections':{'D':'Chamber Console','E':'Chamber Folio'},'press':{'C':'Chamber Gallery','D':'Chamber Folio'}},
   'art':{'Elections':'none (no existing plate has demonstrated fit; campaign-hq.webp excluded per owner direction)','Press':'assets/scenes/news-room.webp','Poll Watch':'assets/scenes/news-room.webp (labeled research desk; no poll-specific plate exists)'},
  'scope':'Scoped to .ca-el and .ca-press; existing Elections A/B/C, Press Print/Broadcast, campaign rules, save shape and shared shell/theme are unchanged.'
 }
}
write(root/'SOURCES.json',json.dumps(sources,indent=2))
for pr,folder,names in [
 (266,'tools/qa/opening/',['opening.css','opening.js']),
 (268,'src/',['proto.css']),
 (269,'tools/qa/press-preview/',['media.css','media.js']),
 (273,'src/',['elections.js','elections.css']),
 (274,'src/',['legislature.js','legislature.css','menu.js','ui.js']),
 (277,'src/',['exgov.js','exgov.css'])]:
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
for name in ['preview.js','preview.css','install.js','comparison-v3.css']: shutil.copyfile(here/name,src/name)
for name in ['chamber-art.js','chamber-art.css']: shutil.copyfile(Path('tools/qa/chamber-art-coherence')/name,src/name)
html=blob(274,'index.html')
html=patch(html,'<link rel="stylesheet" href="src/exdesk.css">','<link rel="stylesheet" href="src/exdesk.css">\n<link rel="stylesheet" href="src/exgov.css">')
html=patch(html,'</head>',''.join('<link rel="stylesheet" href="src/'+n+'.css">\n' for n in ['proto','opening','elections','media','preview','comparison-v3','chamber-art'])+'<script src="src/preview.js"></script></head>')
html=patch(html,'<script src="src/exview.js"></script>','<script src="src/exview.js"></script>\n<script src="src/exgov.js"></script>')
html=patch(html,'<script src="src/main.js">',''.join('<script src="src/'+n+'.js"></script>\n' for n in ['opening','elections','media','install'])+'<script src="src/main.js">')
html=patch(html,'<script src="src/main.js">','<script src="src/chamber-art.js"></script>\n<script src="src/main.js">')
html=patch(html,'<script src="src/opening.js">','<script src="src/capture.js"></script><script src="src/opening.js">')
write(src/"capture.js","Preview.base={menuScreen,stepH,pvH,navH,pfGridH};")
write(game/'index.html',html)
shutil.copyfile(here/'start.html',root/'START HERE.html')
