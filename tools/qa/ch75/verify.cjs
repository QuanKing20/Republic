"use strict";
// CH75 verification in a real browser. Usage: node tools/qa/ch75/verify.cjs [out.json] [shotsDir]
// Needs dist/V849-PORTRAIT (node tools/qa/ch75/build.js). Compares default (all off), ?pid75=1 and ?pid75=full on identical careers at four desktop sizes.
const fs = require("fs"), path = require("path");
const { chromium } = require(process.env.PW || "playwright");
const out = process.argv[2] || "docs/ch75/verify.json", shots = process.argv[3] || "";
const ROOT = path.resolve("dist/V849-PORTRAIT/Game");
const SIZES = [[1280, 720], [1440, 900], [1920, 1080], [2560, 1600]], BAR = 56;
const MODES = { off: "", ids: "pid75=1", full: "pid75=full" };
const NEW = (seed, st) => `newGame({st:"${st}",pt:"D",sd:${seed},ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;G.inbox=[];for(let i=0;i<9;i++){tick(1);G.inbox=[]}G.en=null;MN.on=0;PRO=null;tab="People";render();`;
async function open(b, w, h, q, st, seed) {
  const ctx = await b.newContext({ viewport: { width: w, height: h } }), p = await ctx.newPage(); p.errs = []; p.bad = [];
  p.on("pageerror", e => p.errs.push(e.message)); p.on("console", m => { if (m.type() === "error") p.errs.push("console: " + m.text()); }); p.on("requestfailed", r => p.bad.push(r.url()));
  await p.goto("file://" + ROOT + "/index.html?look=dusk&" + q); await p.waitForTimeout(250);
  await p.evaluate(s => (0, eval)("(function(){" + s + "})")(), NEW(seed, st)); await p.waitForTimeout(500);
  await p.evaluate(async () => { await Promise.race([Promise.all([...document.images].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; }))), new Promise(r => setTimeout(r, 3000))]) }); return p;
}
const cards = (p) => p.evaluate(BAR => {
  const vh = innerHeight, lim = vh - BAR, all = [...document.querySelectorAll("#people-cards .person-card")];
  const comp = all.filter(e => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= lim + 1 && r.width > 0 });
  const faces = all.map(e => { const i = e.querySelector("img.pf"); return i ? i.getAttribute("src").replace(/^.*\//, "").replace(/[a-e]\.webp$/, "") : null });
  const painted = faces.filter(Boolean), dup = painted.length - new Set(painted).size;
  const first = all[0] && all[0].getBoundingClientRect(), gaps = all.filter(e => e.querySelector(".pid-gap")).length;
  const ctl = [...document.querySelectorAll(".people-directory button, .people-directory select, .people-directory input")], controls = { total: ctl.length, visible: ctl.filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== "hidden" }).length, tabsFiltersSearch: ["people-search", "people-party", "people-trust", "people-sort"].every(id => document.getElementById(id) && document.getElementById(id).getBoundingClientRect().width > 0) };
  return { controls, total: all.length, complete: comp.length, painted: painted.length, proceduralOrGap: all.length - painted.length, gapMarked: gaps, duplicatePaintedInView: dup, firstCardTop: first ? Math.round(first.top) : null, vh };
}, BAR);
const roster = p => p.evaluate(() => { // every person of the player's own chamber and delegation: what the People tab can show
  const seen = new Map(); let n = 0, painted = 0;
  for (const c of CHALL) for (const m of members(c)) { if (m.P || !m.id) continue; if (!(c === "SH" || c === "SS" || m.st === G.home)) continue; n++; const e = pfPick(m); if (e) { painted++; seen.set(e.i, (seen.get(e.i) || 0) + 1) } }
  const dupGroups = [...seen.values()].filter(x => x > 1).length, dupPeople = [...seen.values()].filter(x => x > 1).reduce((a, b) => a + b, 0);
  return { people: n, painted, distinct: seen.size, sharedGroups: dupGroups, sharedPeople: dupPeople, coverage: +(painted / n * 100).toFixed(2) };
});
const gh = p => p.evaluate(() => JSON.stringify(G));
const tabsToFirstCard = async p => { await p.evaluate(() => { document.activeElement && document.activeElement.blur(); window.scrollTo(0, 0); }); let n = 0; for (; n < 80; n++) { await p.keyboard.press("Tab"); if (await p.evaluate(() => !!(document.activeElement && document.activeElement.classList.contains("person-card")))) return n + 1; } return null; };
(async () => {
  const b = await chromium.launch(), res = { schema: "republic-ch75-verify/1", sizes: SIZES.map(s => s.join("x")), modes: {}, order: {}, errors: [] };
  for (const [name, q] of Object.entries(MODES)) {
    res.modes[name] = {};
    for (const [w, h] of SIZES) {
      const p = await open(b, w, h, q, "OH", 7), c = await cards(p), r = name === "off" ? await roster(p) : await roster(p);
      await p.evaluate(() => { const a = document.activeElement; a && a.blur && a.blur(); });
      const row = { ...c, tabsToFirstCard: await tabsToFirstCard(p), roster: r, errs: p.errs.length, failed: p.bad.length };
      if (name !== "off" && w === 1440) row.stats = await p.evaluate(() => pid75Stats());
      res.modes[name][w + "x" + h] = row;
      if (shots) { fs.mkdirSync(shots, { recursive: true }); await p.evaluate(() => { const a = document.activeElement; a && a.blur && a.blur(); const t = document.getElementById('tip'); t && (t.style.display = 'none'); window.scrollTo(0, 0); }); await p.waitForTimeout(150); await p.screenshot({ path: path.join(shots, `people-${name}-${w}x${h}.jpg`), type: "jpeg", quality: 82 }); }
      if (p.errs.length) res.errors.push({ mode: name, size: w + "x" + h, errs: p.errs.slice(0, 3) });
      await p.context().close();
    }
  }
  // Navigation order independence in the browser: same seed + actions, different tab/filter/sort paths, identical saved allocation and identical faces.
  const flows = { a: "tab='People';render();", b: "for(const t of ['Laws','Legislature','Elections','People']){tab=t;render()};PSORT='name';PPF='D';render();PSORT='role';PPF='all';render();PCH='SS';render();PCH='SH';render();PQ='a';render();PQ='';render();" };
  for (const [k, code] of Object.entries(flows)) { const p = await open(b, 1440, 900, "pid75=1", "OH", 7); await p.evaluate(c => (0, eval)(c), code); res.order[k] = { pf75: await p.evaluate(() => JSON.stringify(G.pf75)), pf: await p.evaluate(() => JSON.stringify(G.pf)), faces: await cards(p).then(c => c.painted) }; await p.context().close(); }
  res.order.identical = res.order.a.pf75 === res.order.b.pf75 && res.order.a.pf === res.order.b.pf;
  res.order.a.pf75 = res.order.a.pf75.length + " bytes"; res.order.b.pf75 = res.order.b.pf75.length + " bytes"; delete res.order.a.pf; delete res.order.b.pf;
  // Opening screens does not change G: serialize before and after cycling every tab.
  { const p = await open(b, 1440, 900, "pid75=1", "OH", 7); const g0 = await gh(p); await p.evaluate(() => { for (const t of ["Office", "Legislature", "People", "Elections", "Laws", "Courts", "News"]) { tab = t; render() } tab = "People"; render(); }); res.renderPure = (await gh(p)) === g0; await p.context().close(); }
  await b.close(); fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, JSON.stringify(res, null, 2) + "\n"); console.log(JSON.stringify({ order: res.order.identical, renderPure: res.renderPure, errors: res.errors.length, m1440: Object.fromEntries(Object.entries(res.modes).map(([k, v]) => [k, v["1440x900"]])) }, null, 1));
})();
