"use strict";
// CH63 verification. Usage: [AXE=path/to/axe.min.js] node tools/qa/ch63/verify.cjs [out.json] [shotsDir]
// Builds nothing; expects dist/ChamberV843 (CH59-R2) and dist/ChamberV844 (CH63). Compares off/off, CH52-only, CH59-only, both.
const fs = require("fs"), path = require("path"), { chromium } = require("playwright");
const fx = require("./fixture.cjs");
const out = process.argv[2] || "docs/ch63/verify.json", shots = process.argv[3] || "";
const axeSrc = process.env.AXE ? fs.readFileSync(process.env.AXE, "utf8") : null;
const R44 = path.resolve("dist/ChamberV844/Game"), R43 = path.resolve("dist/ChamberV843/Game");
const SIZES = [[1280, 720, 1], [1440, 900, 1], [1920, 1080, 1], [2560, 1600, 1]];
const MODES = { off: "ch52=off&ch59=off", c52: "ch52=on&ch59=off", c59: "ch52=off&ch59=on", both: "ch52=on&ch59=on", sw63: "ch63=on" };
const SEEDS = [5, 11, 23];
const boot = (role, dense, seed) => fx.boot(role, dense).replace("sd:5", "sd:" + seed);
async function open(b, root, w, h, q, role, dense, seed, tabName, ctv) {
  const ctx = await b.newContext({ viewport: { width: w, height: h } }), p = await ctx.newPage(); p.errs = []; p.on("pageerror", e => p.errs.push(e.message));
  await p.goto("file://" + root + "/index.html?look=dusk&theme=foundation&" + q); await p.waitForTimeout(250);
  await p.evaluate(s => (0, eval)("(function(){" + s + "})")(), boot(role, dense, seed)); await p.waitForTimeout(150);
  await p.evaluate(([t, c]) => { tab = t; if (c) CTV = c; render(); }, [tabName, ctv || null]); await p.waitForTimeout(350);
  return p;
}
const state = p => p.evaluate(() => { const j = JSON.stringify(G); let h = 7; for (let i = 0; i < j.length; i++) h = (h * 31 + j.charCodeAt(i)) | 0; return j.length + ":" + h + ":" + rnd(); });
const textOf = p => p.evaluate(() => document.querySelector("#main-content").innerText.replace(/\s+/g, " ").trim());
(async () => {
  const b = await chromium.launch(), R = { schema: "federalis-ch63-verify/1", parity: [], defaultOff: [], precedence: [], lawStatus: [], courts: [], keyboard: [], axe: [], overlap: [], shots: 0, errors: 0 };
  const views = [["Laws"], ["Justice"], ["Courts", "F"], ["Courts", "S"]];
  for (const seed of SEEDS) for (const [role, dense] of fx.roles) {
    // one page per build per configuration; modes are switched in the page, so the same G is rendered four ways
    const a = await open(b, R43, 1440, 900, "ch59=off", role, dense, seed, "Laws"), z = await open(b, R44, 1440, 900, "ch52=off&ch59=off&ch63=off", role, dense, seed, "Laws");
    const base = await state(z);
    for (const [t, c] of views) {
      const tag = `${role}-${dense ? "dense" : "empty"}-s${seed}-${t}${c || ""}`;
      for (const p of [a, z]) { await p.evaluate(([t, c]) => { tab = t; if (c) CTV = c; render(); }, [t, c]); await p.waitForTimeout(250); }
      R.defaultOff.push({ tag, sameText: (await textOf(a)) === (await textOf(z)) });
      for (const [m, [x52, x59]] of Object.entries({ off: [0, 0], c52: [1, 0], c59: [0, 1], both: [1, 1] })) {
        await z.evaluate(([x52, x59]) => { CH52.set(x52 ? "on" : "off"); CH59.set(!!x59); }, [x52, x59]); await z.waitForTimeout(250);
        const st = await z.evaluate(() => CH63.status()), after = await state(z);
        R.parity.push({ tag, mode: m, sameAsOff: after.split(":").slice(0, 2).join() === base.split(":").slice(0, 2).join(), conflicts: st.conflicts });
        if (m === "both") R.precedence.push({ tag, mode: m, conflicts: st.conflicts, leversParent: st.justiceLeversParent, indexHidden: st.lawsIndexHidden });
      }
      await z.evaluate(() => { CH52.set("off"); CH59.set(false); });
    }
    R.defaultOff.push({ tag: `${role}-${dense ? "dense" : "empty"}-s${seed}-state`, sameState: (await state(a)).split(":").slice(0, 2).join() === base.split(":").slice(0, 2).join() });
    R.errors += a.errs.length + z.errs.length; await a.context().close(); await z.context().close();
  }
  { const p = await open(b, R44, 1440, 900, "ch63=on", "governor", true, 5, "Laws"); // the one-switch path
    for (const t of ["Laws", "Justice"]) { await p.evaluate(t => { tab = t; render(); }, t); await p.waitForTimeout(250); R.precedence.push({ tag: "switch-ch63-" + t, mode: "sw63", conflicts: (await p.evaluate(() => CH63.status())).conflicts }); }
    await p.context().close(); }
  // law status truth (dense, three seeds): chips vs engine items, no false whole-law labels, filters
  for (const seed of SEEDS) for (const role of ["citizen", "legislator", "governor"]) {
    const p = await open(b, R44, 1440, 900, "ch63=on", role, true, seed, "Laws");
    const r = await p.evaluate(() => {
      const L = [...G.S[G.home].laws].reverse(), docs = [...document.querySelectorAll(".doc.ch52-law")], res = [];
      const lab = { inforce: "In force", sched: "Scheduled", susp: "Suspended", struck: "Struck down", repealed: "Repealed", ended: "Expired or ended", carried: "Carried out", unres: "Unresolved" };
      const expect = (l, it) => { if (it.st === "active") return "In force"; if (it.st === "pending") return "Scheduled"; if (it.st === "enj") return "Suspended"; if (it.st === "done") return "Carried out"; const rp = l.st === "repealed" || it.rep;
        if (it.st === "void") return rp ? "Repealed" : (it.blk || []).some(b => b.m === "void") ? "Struck down" : "Unresolved"; if (it.st === "ended") return rp ? "Repealed" : "Expired or ended"; return "Unresolved"; };
      docs.forEach((d, i) => { const law = L[i], cats = CH52.lawCats(law), chip = d.querySelector(".ch52-chip").textContent;
        const shown = [...d.querySelectorAll(":scope > .n")].map(n => lab[n.dataset.ch52Item]), want = law.items.map(it => expect(law, it));
        res.push({ title: law.title, chip, cats, mixedHonest: cats.length < 2 || /^Mixed/.test(chip), itemsMatch: JSON.stringify(shown) === JSON.stringify(want), hasUndefined: /undefined/.test(d.innerText) }); });
      const tiles = [...document.querySelectorAll(".ch52-tile")].map(t => [t.querySelector("small").textContent, +t.querySelector("b").textContent]);
      return { n: docs.length, total: L.length, res, tiles };
    });
    const bad = r.res.filter(x => !x.mixedHonest || !x.itemsMatch || x.hasUndefined);
    R.lawStatus.push({ seed, role, shown: r.n, total: r.total, mixed: r.res.filter(x => x.cats.length > 1).length, carriedOut: r.res.filter(x => x.chip === "Carried out").length, unresolved: r.res.filter(x => x.chip === "Unresolved").length, wrongLabels: bad.map(x => x.title), tiles: r.tiles });
    // click the Suspended tile: only laws with a suspended provision remain, in the real engine data
    await p.click('.ch52-tile:has-text("Suspended")'); await p.waitForTimeout(300);
    const f = await p.evaluate(() => ({ shown: document.querySelectorAll(".doc.ch52-law").length, expect: G.S[G.home].laws.filter(l => l.items.some(it => it.st === "enj")).length }));
    R.lawStatus[R.lawStatus.length - 1].suspendedFilter = f; await p.context().close();
  }
  // courts: dense docket case and judgments; empty docket routes work by click
  for (const role of ["citizen", "legislator", "governor"]) for (const dense of [false, true]) {
    const p = await open(b, R44, 1440, 900, "ch63=on", role, dense, 5, "Courts", "F");
    const r = await p.evaluate(() => ({ docketBeforeBench: !!(document.querySelector(".court-docket").compareDocumentPosition(document.querySelector(".judicial-bench")) & 4), cases: document.querySelectorAll(".judicial-case").length, routes: [...document.querySelectorAll(".ch63-docket-empty button")].map(x => x.textContent), open: G.ct.cs.filter(c => c.lv === "F" && c.st !== "closed").length }));
    let click = null;
    if (r.routes.includes("Review the lawbook")) { await p.click('.ch63-docket-empty button:has-text("Review the lawbook")'); await p.waitForTimeout(250); click = await p.evaluate(() => tab); }
    let openCase = null;
    if (r.cases) { await p.click(".judicial-case button.s >> nth=0"); await p.waitForTimeout(250); openCase = await p.evaluate(() => /Injunction|Trial|Appeal|Supreme|valid|invalid|stands|at issue|struck/i.test(document.querySelector(".judicial-case").innerText)); }
    R.courts.push({ role, dense, ...r, routeClickTab: click, openCaseShowsJudgment: openCase, emptyHasRoutes: r.open ? "n/a" : r.routes.length >= 2 }); await p.context().close();
  }
  // keyboard on the real page (both on): Tab reaches first docket control, a law status tile, a Justice Draft button; Enter works
  { const p = await open(b, R44, 1440, 900, "ch63=on", "governor", true, 5, "Laws");
    let reached = false, n = 0; for (; n < 40 && !reached; n++) { await p.keyboard.press("Tab"); reached = await p.evaluate(() => document.activeElement.classList.contains("ch52-tile")); }
    await p.keyboard.press("Enter"); await p.waitForTimeout(250); const filt = await p.evaluate(() => document.querySelector(".ch52-count").textContent.trim());
    const ring = await p.evaluate(() => { const e = document.activeElement; return getComputedStyle(e).outlineStyle !== "none" || /rgb/.test(getComputedStyle(e).boxShadow); });
    R.keyboard.push({ screen: "Laws", tabsToFirstTile: n, reached, afterEnter: filt, focusIndicator: ring });
    await p.evaluate(() => { tab = "Justice"; render(); }); await p.waitForTimeout(300);
    let r2 = false, n2 = 0; for (; n2 < 60 && !r2; n2++) { await p.keyboard.press("Tab"); r2 = await p.evaluate(() => /Draft/.test(document.activeElement.getAttribute("aria-label") || "")); }
    await p.keyboard.press("Enter"); await p.waitForTimeout(300);
    R.keyboard.push({ screen: "Justice", tabsToFirstDraft: n2, reached: r2, afterEnterTab: await p.evaluate(() => tab) }); await p.context().close(); }
  // axe (scoped to main content) with both on
  if (axeSrc) for (const [role, dense] of [["governor", true], ["governor", false], ["citizen", false], ["legislator", true]]) for (const [t, c] of views) {
    const p = await open(b, R44, 1440, 900, "ch63=on", role, dense, 5, t, c); await p.evaluate(s => (0, eval)(s), axeSrc);
    const v = await p.evaluate(async () => (await axe.run(document.querySelector("#main-content"))).violations.map(x => x.id + ":" + x.nodes.length));
    R.axe.push({ role, dense, view: t + (c || ""), violations: v }); await p.context().close();
  }
  // obscured controls: at each size, the docket's first control and the first law tile are inside the viewport width and not under the fixed bars
  for (const [w, h] of SIZES) for (const [t, c, sel] of [["Courts", "F", ".court-docket button, .court-docket .ch63-actions button"], ["Laws", null, ".ch52-tile"], ["Justice", null, ".just-draft button"]]) {
    const p = await open(b, R44, w, h, "ch63=on", "governor", true, 5, t, c);
    const o = await p.evaluate(sel => { const m = document.querySelector("#main-content"), e = document.querySelector(sel); if (!e) return { found: false }; e.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect(), top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return { found: true, hit: e === top || e.contains(top), overflowX: m.scrollWidth - m.clientWidth }; }, sel);
    R.overlap.push({ size: w + "x" + h, view: t + (c || ""), ...o });
    if (shots) { fs.mkdirSync(shots, { recursive: true }); await p.evaluate(() => document.querySelector("#main-content").scrollTo ? document.querySelector("#main-content").scrollTo(0, 0) : 0); await p.evaluate(() => window.scrollTo(0, 0)); await p.screenshot({ path: path.join(shots, `${w}-gov-dense-${t}${c || ""}.png`) }); R.shots++; }
    await p.context().close();
  }
  await b.close(); fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, JSON.stringify(R, null, 1));
  const f = x => x.filter(Boolean).length;
  console.log("defaultOff", R.defaultOff.every(x => x.sameText !== false && x.sameState !== false), R.defaultOff.length, "| parity", R.parity.every(x => x.sameAsOff), R.parity.length,
    "| conflicts", R.precedence.reduce((a, x) => a + x.conflicts.length, 0), "| lawWrong", R.lawStatus.reduce((a, x) => a + x.wrongLabels.length, 0), "| errors", R.errors, "| axe", R.axe.reduce((a, x) => a + x.violations.length, 0), "| hidden", R.overlap.filter(x => !x.found || !x.hit).length);
})();
