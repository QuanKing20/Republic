"use strict";
// CH77: combined CH73 + portrait overlay verification in real Chromium. Usage: node tools/qa/ch77/verify.cjs [out.json] [shotsDir]
// Needs dist/V849-PORTRAIT (node tools/qa/ch75/build.js --base=dist/ChamberV849/Game) and dist/ChamberV849 (the CH73 package it was built on).
const fs = require("fs"), path = require("path"), { pathToFileURL } = require("url");
const { chromium } = require(process.env.PW || "playwright");
const ROOT = path.resolve(__dirname, "..", "..", ".."), OUT = process.argv[2] || path.join(ROOT, "docs/ch77/verify.json"), SHOTS = process.argv[3] || "";
const PORT = pathToFileURL(path.join(ROOT, "dist/V849-PORTRAIT/Game/index.html")).href, BASE = pathToFileURL(path.join(ROOT, "dist/ChamberV849/Game/index.html")).href;
const LAUNCH = pathToFileURL(path.join(ROOT, "dist/V849-PORTRAIT/LAUNCH.html")).href;
const SIZES = [[1280, 720], [1440, 900], [1920, 1080], [2560, 1600]];
const NEWG = (seed, start, q, se) => `newGame({st:"OH",pt:"D",sd:${seed},ix:-40,se:"${se || "comp"}",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"${start || "office"}"});G.intro=0;G.inbox=[];for(let i=0;i<${q};i++){tick(1);G.inbox=[]}G.en=null;MN.on=0;PRO=null;`;
const R = { schema: "republic-ch77-verify/1", failures: [], launcher: null, modes: {}, parity: {}, scenes: [], dossier: null, saveLoad: null, denominators: null, starts: {}, keyboard: {} };
const fail = (what, d) => { R.failures.push({ what, ...d }); console.log("FAIL", what, JSON.stringify(d)); };
async function open(b, url, q, boot, w = 1440, h = 900) {
  const ctx = await b.newContext({ viewport: { width: w, height: h } }), p = await ctx.newPage(); p.errs = []; p.bad = [];
  p.on("pageerror", e => p.errs.push(String(e && e.message || e).split("\n")[0])); p.on("console", m => { if (m.type() === "error") p.errs.push("console: " + m.text().slice(0, 140)); }); p.on("requestfailed", r => p.bad.push(r.url().slice(-60)));
  await p.goto(url + "?look=dusk" + (q ? "&" + q : ""), { waitUntil: "load" }); await p.waitForTimeout(200);
  if (boot) { await p.evaluate(s => (0, eval)("(function(){" + s + "})()"), boot); await p.waitForTimeout(300); }
  return p;
}
const settle = p => p.evaluate(async () => { await Promise.race([Promise.all([...document.images].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; }))), new Promise(r => setTimeout(r, 3000))]) });
const show = async (p, t, js) => { await p.evaluate(([t, js]) => { tab = t; render(); if (js) (0, eval)(js); }, [t, js || ""]); await p.waitForTimeout(250); await settle(p); };
const gHash = p => p.evaluate(() => { const j = JSON.stringify(G); let h = 7; for (let i = 0; i < j.length; i++) h = (h * 31 + j.charCodeAt(i)) | 0; return j.length + ":" + h + ":" + R });
const text = p => p.evaluate(() => document.getElementById("main-content").innerText.replace(/\s+/g, " ").trim());
const snap = p => p.evaluate(() => {
  const m = document.getElementById("main-content"), im = [...m.querySelectorAll("img.pf")], ids = im.map(i => i.getAttribute("src").replace(/^.*\//, "").replace(/[a-e]\.webp$/, ""));
  const broken = im.filter(i => i.complete && i.naturalWidth === 0).length, dup = ids.length - new Set(ids).size;
  return { images: im.length, procedural: m.querySelectorAll("svg.pt:not(.pid-gap)").length, gapMarked: m.querySelectorAll(".pid-gap").length, brokenImages: broken, duplicateFacesInView: dup, hOverflow: document.documentElement.scrollWidth > innerWidth + 1 };
});
const shot = async (p, name) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await p.evaluate(() => { const a = document.activeElement; a && a.blur && a.blur(); const t = document.getElementById("tip"); t && (t.style.display = "none"); window.scrollTo(0, 0); }); await p.waitForTimeout(120); await p.screenshot({ path: path.join(SHOTS, name + ".jpg"), type: "jpeg", quality: 80 }); };
(async () => {
  const b = await chromium.launch();
  // A. launcher: 28 modes, first 26 are the CH73 modes in order
  { const p = await open(b, LAUNCH, "", null).catch(() => null); const c = await b.newContext(), pg = await c.newPage(); await pg.goto(LAUNCH);
    const links = await pg.evaluate(() => [...document.querySelectorAll("a.mode")].map(a => [a.dataset.mode, a.getAttribute("href")]));
    const man = JSON.parse(fs.readFileSync(path.join(ROOT, "dist/V849-PORTRAIT/CH75-MANIFEST.json"), "utf8")), base = JSON.parse(fs.readFileSync(path.join(ROOT, "dist/ChamberV849/CH73-MANIFEST.json"), "utf8"));
    R.launcher = { links: links.length, ids: links.map(l => l[0]) }; if (links.length !== 28) fail("launcher link count", { n: links.length });
    base.modes.forEach((m, i) => { if (links[i][0] !== m.id || links[i][1] !== m.query) fail("launcher mode differs from CH73", { m: m.id, got: links[i] }); });
    if (links[0][1] !== "Game/index.html") fail("default is not all-off", { got: links[0] }); if (man.modes.length !== 28) fail("manifest mode count", {});
    await c.close(); if (p) await p.context().close(); }
  // B. every mode loads a real career without page errors or failed requests
  const manModes = JSON.parse(fs.readFileSync(path.join(ROOT, "dist/V849-PORTRAIT/CH75-MANIFEST.json"), "utf8")).modes;
  for (const m of manModes) {
    const q = (m.query.split("?")[1] || ""); const p = await open(b, PORT, q, NEWG(7, "office", 3)); const tabs = {};
    for (const t of ["Office", "Legislature", "People", "Elections"]) { await show(p, t); tabs[t] = await snap(p); }
    R.modes[m.id] = { errs: p.errs.length, failedRequests: p.bad.length, tabs }; if (p.errs.length || p.bad.length) fail("mode errors", { mode: m.id, errs: p.errs.slice(0, 3), bad: p.bad.slice(0, 3) });
    for (const [t, s] of Object.entries(tabs)) if (s.brokenImages) fail("broken portrait image", { mode: m.id, tab: t });
    await p.context().close();
  }
  // C. all-off parity against the unchanged CH73 package: same save state, same text on every main tab
  { const a = await open(b, PORT, "", NEWG(7, "office", 6)), z = await open(b, BASE, "", NEWG(7, "office", 6)); R.parity = { gSame: (await gHash(a)) === (await gHash(z)), tabs: {} };
    for (const t of ["Office", "Legislature", "People", "Elections", "Laws", "News", "Economy"]) { await show(a, t); await show(z, t); const same = (await text(a)) === (await text(z)); R.parity.tabs[t] = same; if (!same) fail("default text differs from CH73", { tab: t }); }
    if (!R.parity.gSame) fail("default game state differs from CH73", {}); await a.context().close(); await z.context().close(); }
  // D. portrait-on scenes at four sizes: People under CH57 A/B + second catalog, Elections, Chamber leadership
  const SC = [["people-A", "pid75=1&ch57=A", "People"], ["people-B", "pid75=1&ch57=B", "People"], ["people-A-cat2", "pid75=1&ch57=A&ch57cat=1", "People"], ["people-B-cat2", "pid75=1&ch57=B&ch57cat=1", "People"], ["people-full", "pid75=full", "People"],
    ["elections-A", "pid75=1&elx=1", "Elections"], ["elections-B", "pid75=1&elx=2", "Elections"], ["chamber-B", "pid75=1&ch70c=B", "Legislature"], ["chamber-default", "pid75=1", "Legislature"], ["office", "pid75=1", "Office"]];
  for (const [name, q, t] of SC) for (const [w, h] of SIZES) {
    const p = await open(b, PORT, q, NEWG(7, "office", 9), w, h); await show(p, t); const s = await snap(p), row = { scene: name, size: w + "x" + h, ...s, errs: p.errs.length, failedRequests: p.bad.length, stats: await p.evaluate(() => { const S = pid75Stats(); delete S.gapIds; return S }) };
    R.scenes.push(row); if (row.errs || row.failedRequests || row.brokenImages || row.hOverflow) fail("scene problem", row); if (name.startsWith("people") && row.images < 3) fail("People shows too few painted faces", row);
    if (row.stats.sharedPeople) fail("shared faces", row); await shot(p, `${name}-${w}x${h}`); await p.context().close();
  }
  // E. dossier: the face on the card, in the dossier and in the Chamber plan is the same identity
  { const p = await open(b, PORT, "pid75=1&ch70c=B", NEWG(7, "office", 9)); await show(p, "People");
    const id = await p.evaluate(() => { const c = [...document.querySelectorAll("#people-cards .person-card")].find(e => e.querySelector("img.pf")); return c ? +c.dataset.person : null });
    const want = await p.evaluate(id => pfFile(who(id)), id); await p.evaluate(id => openPro(id), id); await p.waitForTimeout(400); await settle(p);
    const inDossier = await p.evaluate(w => [...document.querySelectorAll("img.pf")].some(i => i.getAttribute("src").endsWith(w + ".webp")), want), again = await p.evaluate(id => pfFile(who(id)), id);
    R.dossier = { id, face: want, inDossier, stable: want === again }; if (!id || !inDossier || want !== again) fail("dossier face mismatch", R.dossier); await shot(p, "dossier-1440x900"); await p.context().close(); }
  // F. save/load keeps every face
  { const p = await open(b, PORT, "pid75=1", NEWG(7, "office", 9)); const r = await p.evaluate(() => { const ids = pid75Roster().map(x => x[1]), f = () => ids.map(i => pfFile(who(i))); const a = f(), t = saveText(), ok = loadText(t); render = render; const z = f(); return { people: ids.length, ok, same: JSON.stringify(a) === JSON.stringify(z), err: P75.err } });
    R.saveLoad = r; if (!r.ok || !r.same || r.err) fail("save/load changed faces", r); await p.context().close(); }
  // G. own-view and world denominators (never blended)
  { const p = await open(b, PORT, "pid75=1", NEWG(7, "office", 9)); R.denominators = await p.evaluate(() => { const Rr = pid75Roster(), own = Rr.filter(r => r[0] <= 1.5), has = r => !!pfPick(r[2]); return { world: { painted: Rr.filter(has).length, of: Rr.length }, ownView: { painted: own.filter(has).length, of: own.length }, library: PFL.length, shared: pid75Stats().sharedPeople } }); await p.context().close(); }
  // H. sparse (no quarters), full (many quarters), citizen start
  for (const [k, boot] of [["sparse", NEWG(11, "office", 0)], ["full", NEWG(11, "office", 14)], ["citizen", NEWG(11, "citizen", 2)]]) {
    const p = await open(b, PORT, "pid75=1", boot); const row = { errs: 0 }; for (const t of ["People", "Legislature", "Elections"]) { await show(p, t); row[t] = await snap(p); }
    row.errs = p.errs.length; row.stats = await p.evaluate(() => { const S = pid75Stats(); delete S.gapIds; return S }); row.p75err = await p.evaluate(() => P75.err); R.starts[k] = row;
    if (row.errs || row.p75err || row.stats.sharedPeople) fail("start problem " + k, { errs: p.errs.slice(0, 3), p75: row.p75err, stats: row.stats }); await shot(p, `start-${k}-1440x900`); await p.context().close();
  }
  // I. real keyboard on the Chamber with the portrait overlay on: same behaviour as the unchanged CH73 package
  for (const [k, url, q] of [["portrait", PORT, "pid75=1&ch70c=B"], ["ch73", BASE, "ch70c=B"]]) {
    const p = await open(b, url, q, NEWG(7, "office", 9)); await show(p, "Legislature"); await p.evaluate(() => { document.activeElement && document.activeElement.blur(); window.scrollTo(0, 0) });
    let presses = null; for (let n = 1; n <= 250; n++) { await p.keyboard.press("Tab"); if (await p.evaluate(() => !!(document.activeElement && document.activeElement.classList.contains("seat")))) { presses = n; break } }
    const seat0 = await p.evaluate(() => document.activeElement && document.activeElement.getAttribute("aria-label")); await p.keyboard.press("ArrowRight"); const seat1 = await p.evaluate(() => document.activeElement && document.activeElement.getAttribute("aria-label"));
    await p.keyboard.press("Enter"); await p.waitForTimeout(350); const opened = await p.evaluate(() => typeof PRO !== "undefined" && PRO != null);
    const kbd = await p.evaluate(() => document.documentElement.getAttribute("data-ch73kbd")); R.keyboard[k] = { presses, moved: seat0 !== seat1, enterOpensDossier: opened, kbdFlag: kbd, errs: p.errs.length, plan: await p.evaluate(() => document.querySelectorAll(".lgx-plan .seat").length) };
    await p.context().close();
  }
  const K = R.keyboard; if (K.portrait.presses !== K.ch73.presses || K.portrait.moved !== K.ch73.moved || K.portrait.enterOpensDossier !== K.ch73.enterOpensDossier || K.portrait.plan !== K.ch73.plan || !K.portrait.moved || !K.portrait.enterOpensDossier) fail("keyboard behaviour differs from CH73", K);
  await b.close(); fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT, JSON.stringify(R, null, 1) + "\n");
  console.log(JSON.stringify({ failures: R.failures.length, scenes: R.scenes.length, parity: R.parity, dossier: R.dossier, saveLoad: R.saveLoad, denominators: R.denominators, keyboard: R.keyboard }, null, 1));
  process.exit(R.failures.length ? 1 : 0);
})();
