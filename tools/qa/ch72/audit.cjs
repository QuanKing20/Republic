"use strict";
// CH72 portrait audit (real browser, real screens). Usage: [PW=playwright] node tools/qa/ch72/audit.cjs <mode:default|pilot> <out.json> [shotsDir]
// Records every portrait the game actually draws on People, Office, Chamber, Elections, Executive, Courts and the dossier for three reproducible careers,
// keyed by stable person id (instrumentation wraps portraitSvg in the page only; the game source is not changed).
const fs = require("fs"), path = require("path");
const { chromium } = require(process.env.PW || "playwright");
const mode = process.argv[2] || "default", out = process.argv[3] || "docs/ch72/audit-" + mode + ".json", shots = process.argv[4] || "";
const NEW = (seed, st, pt, se) => `newGame({st:"${st}",pt:"${pt}",sd:${seed},ix:-40,se:"${se}",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;G.inbox=[];`;
const CAREERS = { // three reproducible careers: seed, state, party, seat type, quarters played
  A_OH_D_safe: [NEW(7, "OH", "D", "safe"), 8], B_TX_R_comp: [NEW(11, "TX", "R", "comp"), 6], C_CA_D_up: [NEW(23, "CA", "D", "up"), 10] };
const SCREENS = ["Office", "People", "Elections", "Legislature", "Executive", "Courts"], SIZES = [[1280, 720], [1440, 900], [1920, 1080], [2560, 1600]];
const INSTR = `(function(){window.__P=[];const r0=window.render0;window.render0=function(){window.__P.length=0;return r0.apply(this,arguments)};const o=window.portraitSvg;window.portraitSvg=function(m,sz,cls){const r=o.apply(this,arguments);let file=null,ident=null;try{const f=typeof pfImg=="function"?pfImg(m,sz,cls):null;if(f){const x=/assets\\/portraits\\/([a-z0-9]+)\\.webp/.exec(f);file=x&&x[1];ident=file&&file.replace(/[a-e]$/,"")}}catch(e){}
 window.__P.push({id:m.id==null?null:m.id,P:m.P?1:0,nm:m.nm||"",sz:sz,ident:ident,file:file,kind:file?"painted":"drawn"});return r}})();`;
const R = { meta: { mode, when: new Date().toISOString(), careers: Object.keys(CAREERS) }, careers: {}, failures: [] };
(async () => {
  const b = await chromium.launch();
  for (const [name, [boot, q]] of Object.entries(CAREERS)) {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }), p = await ctx.newPage(), errs = []; p.on("pageerror", e => errs.push(e.message)); p.on("console", m => { if (m.type() === "error") errs.push(m.text()) });
    await p.goto("file://" + path.resolve("index.html") + "?look=dusk" + (mode === "pilot" ? "&pid=1" : "")); await p.waitForTimeout(300);
    await p.evaluate(s => (0, eval)(s), boot + `for(let i=0;i<${q};i++){tick(1);G.inbox=[]}G.en=null;MN.on=0;PRO=null;` + INSTR);
    const C = { screens: {}, errs };
    for (const t of SCREENS) {
      C.screens[t] = await p.evaluate(t => { window.__P.length = 0; try { tab = t; render(); } catch (e) { return { err: e.message } } return { items: window.__P.slice(), imgs: document.querySelectorAll("#main-content img.pt.pf").length, svgs: document.querySelectorAll("#main-content svg.pt, #main-content .pt-svg, #main-content svg[class*='pt']").length } }, t);
      if (shots && mode) { await p.setViewportSize({ width: 1440, height: 900 }); await p.waitForTimeout(250); await p.screenshot({ path: path.join(shots, `${name}-${t}-${mode}-1440.jpg`), type: "jpeg", quality: 82 }); }
    }
    // dossier: open the first six distinct people met on the People screen
    const ids = await p.evaluate(() => { tab = "People"; render(); return [...new Set([...document.querySelectorAll("[data-person]")].map(e => +e.dataset.person))].slice(0, 6) });
    C.dossier = [];
    for (const id of ids) C.dossier.push(await p.evaluate(id => { window.__P.length = 0; openPro(id); const items = window.__P.slice(); const m = who(id); return { id, nm: m && m.nm, items } }, id));
    // coverage/duplicates for the whole career roster the game can show (every person of the player's state chambers, federal leadership, executive and courts)
    C.roster = await p.evaluate(() => { const L = [], seen = new Set(); const add = (m, why) => { if (!m || m.id == null || m.id === 0 || seen.has(m.id)) return; seen.add(m.id); const f = typeof pfFile == "function" ? pfFile(m) : null; L.push({ id: m.id, nm: m.nm, why, file: f, ident: f && f.replace(/[a-e]$/, "") }) };
      for (const c of ["SH", "SS"]) members(c).forEach(m => add(m, c)); for (const c of ["USH", "USS"]) members(c).filter(m => m.st === G.home).forEach(m => add(m, c + "-delegation"));
      Object.values(G.ld || {}).forEach(l => l && [l.lead, l.min].forEach(x => add(typeof x == "object" ? x : who(x), "leader"))); add(G.gov, "governor"); add(typeof chief == "function" ? chief("F") : null, "president");
      ((G.ct && G.ct.sc && G.ct.sc.F) || []).forEach(x => add(who(typeof x == "object" ? x.id : x), "justice")); ((G.ct && G.ct.sc && G.ct.sc.S) || []).forEach(x => add(who(typeof x == "object" ? x.id : x), "justice"));
      if (typeof pidFlush == "function") pidFlush(); L.forEach(x => { const f = pfFile(who(x.id)); x.file = f; x.ident = f && f.replace(/[a-e]$/, "") }); return L });
    R.careers[name] = C; await ctx.close();
  }
  await b.close(); fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, JSON.stringify(R, null, 1)); console.log("wrote", out);
})();
