"use strict";
// CH68 combined successor verification: 15 tabs default + combined, clean console, overflow, saving/import, quarter advance,
// CH67 default-off text/state parity and CH19/CH56 overlay phase labels from the CH66 receipts.
// Usage: NODE_PATH=<playwright node_modules> node tools/qa/ch68/verify.cjs
const fs = require("fs"), path = require("path"), crypto = require("crypto"), { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const ROOT = path.join(__dirname, "..", "..", "..");
const OUT = path.join(ROOT, "docs", "ch68");
const SHOTS = path.join(OUT, "shots");
fs.mkdirSync(SHOTS, { recursive: true });
const ENTRY = path.join(ROOT, "dist", "ChamberV847", "Game", "index.html");
const BASE = pathToFileURL(ENTRY).href;
const TABS = ["Office", "Stories", "People", "Elections", "Legislature", "Draft", "Laws", "Executive", "Courts", "Justice", "State", "Economy", "Energy", "News", "History"];
const sha = p => crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");
const NEWG = seed => `newGame({st:"OH",pt:"D",sd:${seed},ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;G.inbox=[];`;
const DENSE = seed => NEWG(seed) + `for(let i=0;i<10;i++)tick(1);G.en=null;G.off=1;syncSeat();setExec("gov",G.me);G.cap=4;MN.on=0;PRO=null;tab="Office";render();`;
const SPARSE = seed => NEWG(seed) + `MN.on=0;PRO=null;tab="Office";render();`;
async function open(b, query, boot) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, offline: true }), p = await ctx.newPage();
  p.errs = []; p.consoleErrs = []; p.on("pageerror", e => p.errs.push(e.message)); p.on("console", m => { if (m.type() === "error") p.consoleErrs.push(m.text()); });
  await p.goto(BASE + (query || ""), { waitUntil: "load" }); await p.waitForTimeout(300);
  if (boot) { await p.evaluate(s => (0, eval)("(function(){" + s + "})")(), boot); await p.waitForTimeout(250); }
  return p;
}
const hashG = p => p.evaluate(() => { const j = JSON.stringify(G); let h = 7; for (let i = 0; i < j.length; i++) h = (h * 31 + j.charCodeAt(i)) | 0; return j.length + ":" + h + ":" + R; });
const mainText = p => p.evaluate(() => document.getElementById("main-content").innerText.replace(/\s+/g, " ").trim());
const scroll = p => p.evaluate(() => ({ docOverflow: document.documentElement.scrollWidth - window.innerWidth, bodyOverflow: document.body.scrollWidth - window.innerWidth }));
(async () => {
  const b = await chromium.launch(), R = { schema: "federalis-ch68-verify/1", entry: "dist/ChamberV847/Game/index.html", entrySha256: sha(ENTRY), failures: [], captures: [], pageErrors: [], consoleErrors: [], parity: [], purity: [], save: {}, quarter: {}, overlayLabels: {} };
  const fail = (what, d) => R.failures.push({ what, ...d });
  // 15 tabs default + combined (Laws A / Stories B provisional) on populated and sparse states.
  for (const [stateName, boot] of [["dense", DENSE(11)], ["sparse", SPARSE(5)]]) for (const [modeName, query] of [["default", ""], ["combined", "?ch67l=A&ch67s=B"]]) {
    const p = await open(b, query, boot); if (stateName === "sparse" && modeName === "combined") { /* still run all 15 tabs */ }
    for (const t of TABS) {
      const nb = p.locator("nav button.nv").filter({ hasText: t }).first();
      if (await nb.count()) await nb.click(); else await p.evaluate(t => { tab = t; render(); }, t);
      await p.waitForTimeout(200);
      const info = await p.evaluate(() => ({ screen: document.querySelector("main.view") && document.querySelector("main.view").dataset.screen, textLen: (document.getElementById("main-content") || {}).innerText ? document.getElementById("main-content").innerText.trim().length : 0 }));
      const sc = await scroll(p);
      const name = `${stateName}-${modeName}-${t}`;
      const file = `shots/${name}.jpg`;
      if (stateName === "dense" || t === "Laws" || t === "Stories") await p.screenshot({ path: path.join(OUT, file), type: "jpeg", quality: 82, animations: "disabled" });
      R.captures.push({ name, state: stateName, mode: modeName, tab: t, screen: info.screen, textLen: info.textLen, shot: (stateName === "dense" || t === "Laws" || t === "Stories") ? file : null, docOverflow: sc.docOverflow, bodyOverflow: sc.bodyOverflow });
      if (info.screen !== t) fail("tab did not render", { name, screen: info.screen, expected: t });
      if (info.textLen < 20) fail("empty tab", { name, textLen: info.textLen });
      if (sc.docOverflow > 1 || sc.bodyOverflow > 1) fail("horizontal overflow", { name, ...sc });
    }
    // CH67 combined actually shows the workspaces on Stories/Laws
    if (modeName === "combined") {
      await p.evaluate(() => { tab = "Laws"; render(); }); await p.waitForTimeout(250);
      const laws = await p.evaluate(() => ({ la: !!document.querySelector(".ch67-la"), lb: !!document.querySelector(".ch67-lb") }));
      if (!laws.la) fail("combined Laws A workspace missing", laws);
      await p.evaluate(() => { tab = "Stories"; render(); }); await p.waitForTimeout(250);
      const sto = await p.evaluate(() => ({ sb: !!document.querySelector(".ch67-sb"), sa: !!document.querySelector(".ch67-sa") }));
      if (!sto.sb) fail("combined Stories B workspace missing", sto);
    }
    R.pageErrors.push(...p.errs.map(e => ({ mode: modeName, state: stateName, e }))); R.consoleErrors.push(...p.consoleErrs.map(e => ({ mode: modeName, state: stateName, e })));
    if (p.errs.length || p.consoleErrs.length) fail("console or page errors", { modeName, stateName, errs: p.errs, consoleErrs: p.consoleErrs });
    await p.context().close();
  }
  // CH67 default-off parity + state/RNG purity on the same seed (Stories/Laws text and G/R hash).
  {
    const base = await open(b, "", DENSE(11)), on = await open(b, "?ch67l=A&ch67s=B", DENSE(11));
    for (const t of ["Stories", "Laws"]) {
      await base.evaluate(t => { tab = t; render(); }, t); await on.evaluate(t => { tab = t; render(); }, t); await base.waitForTimeout(200); await on.waitForTimeout(200);
      const txt = await mainText(base); await on.evaluate(() => { CH67.setStories(""); CH67.setLaws(""); }); await on.waitForTimeout(250);
      const offTxt = await mainText(on), eq = txt === offTxt;
      R.parity.push({ tab: t, equal: eq }); if (!eq) fail("CH67 off text differs from base", { tab: t });
    }
    const h0 = await hashG(base);
    for (const [s, l] of [["A", ""], ["B", ""], ["", "A"], ["", "B"], ["", ""]]) {
      const p = await open(b, "", DENSE(11)); const before = await hashG(p);
      await p.evaluate(([s, l]) => { CH67.setStories(s); CH67.setLaws(l); tab = "Laws"; render(); }, [s, l]); await p.waitForTimeout(180);
      await p.evaluate(() => { tab = "Stories"; render(); }); await p.waitForTimeout(180);
      const after = await hashG(p); R.purity.push({ stories: s || "off", laws: l || "off", same: before === after && before === h0 });
      if (before !== after || before !== h0) fail("CH67 changed G/RNG", { s, l, before, after });
      R.pageErrors.push(...p.errs.map(e => ({ purity: true, e }))); if (p.errs.length) fail("purity page errors", p.errs);
      await p.context().close();
    }
    await base.context().close(); await on.context().close();
  }
  // Real quarter advance + save/export/import on the combined candidate (production save functions, real controls in page).
  {
    const p = await open(b, "?ch67l=A&ch67s=B", DENSE(11));
    const q0 = await p.evaluate(() => G.n.q), h0 = await hashG(p);
    await p.evaluate(() => { tab = "Office"; render(); }); await p.waitForTimeout(200);
    const adv = p.locator("#bar button, #bar [role=button], main.view button").filter({ hasText: /Advance a quarter/i }).first();
    const clickable = await adv.count();
    if (clickable) { await adv.click(); await p.waitForTimeout(500); }
    const q1 = await p.evaluate(() => G.n.q);
    R.quarter = { clickable: !!clickable, q0, q1, advanced: q1 !== q0 };
    if (R.quarter.advanced !== true && clickable) fail("quarter did not advance after click", R.quarter);
    if (!clickable) fail("quarter control not found", R.quarter);
    const exported = await p.evaluate(() => { try { return typeof saveText === "function" ? saveText() : (typeof exportSave === "function" ? exportSave() : null); } catch (e) { return null; } });
    if (exported) {
      const p2 = await open(b, "?ch67l=A&ch67s=B", "");
      const loaded = await p2.evaluate(raw => { try { return typeof loadText === "function" ? !!loadText(raw) : false; } catch (e) { return false; } }, exported);
      const h2 = await hashG(p2), q2 = await p2.evaluate(() => G.n.q);
      R.save = { exportedBytes: exported.length, loaded, qAfterLoad: q2, hashMatch: h2 === (await hashG(p)) };
      if (!loaded || h2 !== (await hashG(p))) fail("save import differs", R.save);
      R.pageErrors.push(...p2.errs.map(e => ({ save: true, e }))); await p2.context().close();
    } else fail("save export helper missing", {});
    await p.context().close();
  }
  // CH19/CH56 phase labels from the CH66 real-click overlay receipts (if the audit has run).
  const recPath = path.join(OUT, "receipts-ch66.json");
  if (fs.existsSync(recPath)) {
    const rec = JSON.parse(fs.readFileSync(recPath, "utf8")), ov = rec.overlays || {};
    const checks = [];
    for (const m of ["ch19-C-default", "ch19-A", "ch19-B"]) {
      const ph = ov.primaryPhase && ov.primaryPhase[m], lo = ov.primaryLoss && ov.primaryLoss[m];
      if (ph) { const t = ph.text || ""; checks.push({ mode: m, phase: "primary", noOldBallot: !/On the ballot:/i.test(t), noAheadBadge: !/POLLING\s+AHEAD/i.test(t) && !/Polling\s+AHEAD/i.test(t), primaryBallot: /On the primary ballot/i.test(t), ifWin: /If you win the nomination/i.test(t) }); }
      if (lo) { const t = lo.text || ""; checks.push({ mode: m, phase: "loss", no2028: !/next on the ballot in 2028/i.test(t), next2030: /2030/.test(t) }); }
    }
    for (const m of ["ch56-A", "ch56-B", "ch56-C"]) {
      const ph = ov.primaryPhase && ov.primaryPhase[m], lo = ov.primaryLoss && ov.primaryLoss[m];
      if (ph) { const t = ph.text || ""; checks.push({ mode: m, phase: "primary", oldBallot: !/On the ballot:\s*State legislative seat/i.test(t), primaryBallot: /On the primary ballot/i.test(t), primaryFiled: /filed for the 2028 primary/i.test(t) }); }
      if (lo) { const t = lo.text || ""; checks.push({ mode: m, phase: "loss", no2028: !/next on the ballot in 2028/i.test(t), next2030: /2030/.test(t) }); }
    }
    R.overlayLabels = { rows: checks, passed: checks.length > 0 && checks.every(c => Object.entries(c).every(([k, v]) => ["mode", "phase"].includes(k) || v === true)) };
    if (!R.overlayLabels.passed) fail("CH19/CH56 phase label checks failed", R.overlayLabels.rows.filter(c => Object.entries(c).some(([k, v]) => !["mode", "phase"].includes(k) && v !== true)));
  }
  R.summary = { captures: R.captures.length, tabs: TABS.length, pageErrors: R.pageErrors.length, consoleErrors: R.consoleErrors.length, parity: R.parity.length, parityFailures: R.parity.filter(x => !x.equal).length, purity: R.purity.length, purityFailures: R.purity.filter(x => !x.same).length, failures: R.failures.length };
  fs.writeFileSync(path.join(OUT, "verify.json"), JSON.stringify(R, null, 2) + "\n");
  console.log(JSON.stringify(R.summary, null, 2)); if (R.failures.length) console.log(JSON.stringify(R.failures.slice(0, 12), null, 2));
  await b.close(); process.exit(R.failures.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
