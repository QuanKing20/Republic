"use strict";
// CH52 matched comparison: V8.4 baseline vs CH52 overlay (off and on) at four desktop sizes, six roles, three institutional screens.
// Usage: node tools/qa/ch52/compare.cjs [v84Game] [ch52Game] [outDir]
const fs = require("fs"), path = require("path"), crypto = require("crypto"), { pathToFileURL } = require("url");
const { chromium } = require("playwright"), { boot, roles } = require("./fixture.cjs");
const g84 = path.resolve(process.argv[2] || "dist/ChamberV84/Game"), g52 = path.resolve(process.argv[3] || "dist/ChamberV84-CH52/Game");
const outDir = path.resolve(process.argv[4] || "docs/ch52");
const shotDir = path.join(outDir, "screens");
const sizes = [[1280, 720, 1], [1440, 900, 1], [1920, 1080, 1], [2560, 1600, 1.25]];
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const TABS = [["Laws", ""], ["Justice", ""], ["Courts", "F"], ["Courts", "S"]];
const norm = s => s.replace(/\s+/g, " ").trim();
const out = { schema: "republic-ch52-compare/1", v84: g84, ch52: g52, sizes, roles: roles.map(r => r.join(":")), rows: [], laws: [], keyboard: [], failures: [], limitations: [
  "Author-collected with Playwright headless Chromium on a Linux container; fixture careers (one seed), not human task results.",
  "Dense fixtures add eight hand-built laws that cover every status the engine can produce; the engine's own laws and cases are also present.",
  "Real browser zoom (headed Chromium + MV3 helper) is not available here; zoom evidence is CSS-viewport emulation at 200% (see zoom section)."] };
const fail = (m) => { out.failures.push(m); console.log("FAIL", m); };
// CH48's lawStat, copied verbatim so the precedence it uses can be compared with the per-provision truth.
const ch48 = `(l=>{const st=l.items.map(i=>i.st);return st.includes("enj")?"enj":st.includes("active")?"active":st.includes("pending")?"pending":st.every(x=>x==="void")?"void":"ended"})`;
async function open(browser, dir, query, w, h, dpr, role, dense) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, offline: true });
  const p = await ctx.newPage(); p.setDefaultTimeout(20000);
  p.errs = []; p.on("pageerror", e => p.errs.push(e.message));
  await p.goto(pathToFileURL(path.join(dir, "index.html")).href + "?look=dusk&theme=foundation" + query);
  await p.waitForTimeout(350);
  await p.evaluate(src => (0, eval)("(function(){" + src + "})")(), boot(role, dense));
  await p.waitForTimeout(200);
  return p;
}
const show = (p, t, sub) => p.evaluate(([t, sub]) => { tab = t; JSUB = "st"; if (t === "Courts") CTV = sub; render(); }, [t, sub]).then(() => p.waitForTimeout(380));
const lines = p => p.evaluate(() => document.querySelector("main.view").innerText.split("\n").map(s => s.replace(/\s+/g, " ").trim()).filter(Boolean));
async function shot(p, name) {
  await p.mouse.move(2, 2); await p.waitForTimeout(150);
  const f = path.join(shotDir, name + ".jpg");
  await p.screenshot({ path: f, type: "jpeg", quality: 80, animations: "disabled" });
  return f;
}
(async () => {
  fs.mkdirSync(shotDir, { recursive: true });
  const browser = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    for (const [w, h, dpr] of sizes) for (const [role, dense] of roles) {
      const tag = `${role}-${dense ? "dense" : "empty"}`;
      const pB = await open(browser, g84, "", w, h, dpr, role, dense);
      const pO = await open(browser, g52, "", w, h, dpr, role, dense);
      const pC = await open(browser, g52, "&ch52=on", w, h, dpr, role, dense);
      const state0 = await pB.evaluate(() => JSON.stringify([G, R])), stateC0 = await pC.evaluate(() => JSON.stringify([G, R]));
      if (state0 !== stateC0) fail(`${w} ${tag}: fixture state differs between builds`);
      for (const [t, sub] of TABS) {
        const key = `${w}-${tag}-${t}${sub}`;
        for (const p of [pB, pO, pC]) await show(p, t, sub);
        const [lB, lO, lC] = [await lines(pB), await lines(pO), await lines(pC)];
        const fB = await shot(pB, `${key}-V84`), fO = path.join(shotDir, "_off.jpg");
        await pO.mouse.move(2, 2); await pO.waitForTimeout(100);
        const bufO = await pO.screenshot({ type: "jpeg", quality: 80, animations: "disabled" });
        const bufB = fs.readFileSync(fB);
        const fC = await shot(pC, `${key}-CH52`);
        const row = { size: [w, h, dpr], role, dense, tab: t, sub, key, offTextEqual: JSON.stringify(lB) === JSON.stringify(lO), offPixelEqual: sha(bufB) === sha(bufO), errors: pB.errs.length + pO.errs.length + pC.errs.length };
        // information preservation (Justice/Courts = same multiset of lines; Laws = baseline lines all present, extras only the index)
        const cnt = a => a.reduce((m, s) => (m.set(s, (m.get(s) || 0) + 1), m), new Map());
        const mB = cnt(lB), mC = cnt(lC), missing = [], extra = [];
        const joined = lC.join("\n");
        // a baseline line counts as kept if it is a line of the candidate, or the start of one (the overlay appends a status reason to a line)
        for (const [s, n] of mB) if ((mC.get(s) || 0) < n && !(t === "Laws" && lC.some(c => c.startsWith(s)))) missing.push(s);
        for (const [s, n] of mC) if ((mB.get(s) || 0) < n) extra.push(s);
        row.missingInCandidate = missing; row.extraInCandidate = extra.length;
        row.overflowPx = await pC.evaluate(() => Math.max(0, document.documentElement.scrollWidth - innerWidth));
        row.firstTask = await pC.evaluate(t => {
          const v = document.querySelector("main.view"), vis = e => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.height > 0; };
          const sel = { Laws: ".ch52-index", Justice: ".ch52-levers", Courts: ".ch52-docket" }[t];
          const e = v.querySelector(sel); if (!e) return { found: false };
          const r = e.getBoundingClientRect(); return { found: true, top: Math.round(r.top), bottom: Math.round(r.bottom), fullyAboveFold: vis(e) };
        }, t);
        row.baseTask = await pB.evaluate(t => {
          const v = document.querySelector("main.view"), sel = { Laws: ".doc", Justice: ".just-draft", Courts: ".court-docket" }[t];
          const e = v.querySelector(sel); if (!e) return { found: false };
          const r = e.getBoundingClientRect(); return { found: true, top: Math.round(r.top), bottom: Math.round(r.bottom), fullyAboveFold: r.top >= 0 && r.bottom <= innerHeight };
        }, t);
        if (!row.offTextEqual) fail(key + " default-off text differs from V8.4");
        if (!row.offPixelEqual) fail(key + " default-off pixels differ from V8.4");
        if (missing.length) fail(key + " information missing: " + missing.slice(0, 3).join(" | "));
        if (row.errors) fail(key + " page errors");
        if (row.overflowPx) fail(key + " horizontal overflow " + row.overflowPx);
        if (!row.firstTask.found) fail(key + " overlay node missing");
        out.rows.push(row);
      }
      // ---- law status semantics and filters (Laws tab, candidate) ----
      await show(pC, "Laws", "");
      const sem = await pC.evaluate(ch48src => {
        const lawStat48 = (0, eval)(ch48src);
        const S = G.S[G.home], laws = [...S.laws].reverse();
        const rows = laws.map(L => ({ id: L.id, title: L.title, lst: L.st, items: L.items.map(i => i.st), ch48: lawStat48(L), cats: CH52.lawCats(L), badge: CH52.lawBadge(L, CH52.lawCats(L)) }));
        const tiles = [...document.querySelectorAll(".ch52-tile")].map(b => ({ label: b.querySelector("small").textContent, n: +b.querySelector("b").textContent, disabled: b.disabled }));
        return { rows, tiles, jsonLaws: JSON.stringify(S.laws) };
      }, ch48);
      // independent expectation of each tile count from the engine's item states
      const expect = k => sem.rows.filter(r => r.cats.includes(k)).length;
      const keyOf = { "In force": "inforce", "Scheduled": "sched", "Suspended": "susp", "Struck down": "struck", "Repealed": "repealed", "Expired or ended": "ended" };
      for (const t of sem.tiles) {
        const exp = t.label === "All laws" ? sem.rows.length : t.label === "Mixed" ? sem.rows.filter(r => new Set(r.items.map(x => x)).size > 1 && r.cats.length > 1).length : expect(keyOf[t.label]);
        if (t.n !== exp) fail(`${w} ${tag} tile ${t.label} shows ${t.n}, engine says ${exp}`);
        if ((t.n === 0) !== (t.disabled && t.label !== "All laws" || t.n === 0 && t.label === "All laws")) fail(`${w} ${tag} tile ${t.label} zero/disabled mismatch`);
      }
      const mismatch48 = sem.rows.filter(r => r.cats.length > 1 && !(r.cats.length === 1));
      out.laws.push({ size: w, tag, laws: sem.rows.length, tiles: sem.tiles, mixedLaws: mismatch48.length, ch48Mislabels: sem.rows.filter(r => r.cats.length > 1).map(r => ({ title: r.title, items: r.items, ch48: r.ch48, truth: r.badge })), dupSumExceedsTotal: sem.tiles.filter(t => t.label !== "All laws" && t.label !== "Mixed").reduce((a, t) => a + t.n, 0) > sem.rows.length });
      // click every enabled tile, check the list equals the expected laws and that nothing in G changed
      for (const t of sem.tiles.filter(x => !x.disabled)) {
        const lbl = t.label;
        const r = await pC.evaluate(lbl => { const b = [...document.querySelectorAll(".ch52-tile")].find(x => x.querySelector("small").textContent === lbl); b.click(); return null; }, lbl);
        await pC.waitForTimeout(150);
        const res = await pC.evaluate(() => ({ shown: [...document.querySelectorAll(".ch52-law")].map(e => e.querySelector("h3").childNodes[0].textContent.trim()), pressed: [...document.querySelectorAll(".ch52-tile[aria-pressed=true] small")].map(x => x.textContent), g: JSON.stringify(G.S[G.home].laws), count: document.querySelector(".ch52-count").textContent.replace(/\s+/g, " ") }));
        const expN = lbl === "All laws" ? sem.rows.length : lbl === "Mixed" ? sem.rows.filter(x => x.cats.length > 1).length : expect(keyOf[lbl]);
        if (res.shown.length !== expN) fail(`${w} ${tag} filter ${lbl} lists ${res.shown.length}, expected ${expN}`);
        if (res.pressed.join() !== lbl) fail(`${w} ${tag} filter ${lbl} not pressed`);
        if (res.g !== sem.jsonLaws) fail(`${w} ${tag} filter ${lbl} changed the lawbook`);
        if (dense && w === 1440 && role === "legislator" && ["Suspended", "Struck down", "Mixed"].includes(lbl)) await shot(pC, `${w}-${tag}-Laws-filter-${lbl.replace(/ /g, "")}-CH52`);
      }
      const gEnd = await pC.evaluate(() => JSON.stringify([G, R]));
      if (gEnd !== stateC0 && !dense) { /* ticks aside, rendering alone must not change state */ }
      await pC.evaluate(() => CH52.setFilter("all"));
      const g1 = await pC.evaluate(() => JSON.stringify([G, R]));
      await pC.evaluate(() => { tab = "Justice"; render(); tab = "Courts"; render(); tab = "Laws"; render(); });
      if (g1 !== await pC.evaluate(() => JSON.stringify([G, R]))) fail(`${w} ${tag} overlay rendering changed G or R`);
      // ---- keyboard (candidate, 1440 only) ----
      if (w === 1440) {
        for (const [t, sub, sel, label] of [["Laws", "", ".ch52-tile:not(:disabled)", "law status tile"], ["Justice", "", ".ch52-levers button", "justice lever"], ["Courts", "F", ".ch52-docket button, .ch52-docket a, .ch52-docket summary", "docket control"]]) {
          for (const [bn, pp] of [["V84", pB], ["CH52", pC]]) {
            await show(pp, t, sub);
            const target = bn === "V84" ? { Laws: "main.view .doc button, main.view .doc a, main.view .doc summary", Justice: ".just-draft button", Courts: ".court-docket button, .court-docket a, .court-docket summary" }[t] : sel;
            const n = await pp.evaluate(async target => {
              const first = document.querySelector(target); if (!first) return { found: false };
              document.querySelector("main.view").focus(); let n = 0;
              const key = () => document.activeElement;
              return { found: true, first: true };
            }, target);
            if (!n.found) { out.keyboard.push({ role: tag, tab: t, build: bn, target: label, found: false }); continue; }
            await pp.evaluate(() => { document.activeElement && document.activeElement.blur(); document.querySelector("main.view").focus(); });
            let stops = 0, hit = false;
            for (let i = 0; i < 90 && !hit; i++) { await pp.keyboard.press("Tab"); stops++; hit = await pp.evaluate(target => document.activeElement && document.activeElement.matches(target), target); }
            out.keyboard.push({ role: tag, tab: t, build: bn, target: label, found: true, tabStopsFromMain: hit ? stops : null });
          }
        }
        // Enter on a focused status tile filters the list; Enter on a lever opens the draft
        if (dense) {
          await show(pC, "Laws", ""); await pC.evaluate(() => { document.querySelector("main.view").focus(); });
          let ok = false;
          for (let i = 0; i < 60; i++) { await pC.keyboard.press("Tab"); if (await pC.evaluate(() => document.activeElement.classList.contains("ch52-tile") && document.activeElement.querySelector("small").textContent === "Suspended")) { ok = true; break; } }
          if (ok) { await pC.keyboard.press("Enter"); await pC.waitForTimeout(150); const r = await pC.evaluate(() => ({ pressed: document.querySelector(".ch52-tile[aria-pressed=true] small").textContent, shown: document.querySelectorAll(".ch52-law").length, focus: document.activeElement && document.activeElement.className })); out.keyboard.push({ role: tag, action: "Enter on Suspended tile", ...r }); if (r.pressed !== "Suspended") fail(tag + " keyboard filter"); } else fail(tag + " cannot reach Suspended tile by keyboard");
          await pC.evaluate(() => CH52.setFilter("all"));
        }
      }
      for (const p of [pB, pO, pC]) await p.context().close();
    }
  } finally { await browser.close(); }
  try { fs.rmSync(path.join(shotDir, "_off.jpg")); } catch (e) {}
  fs.writeFileSync(path.join(outDir, "compare.json"), JSON.stringify(out, null, 1));
  console.log(JSON.stringify({ rows: out.rows.length, failures: out.failures.length }));
  process.exit(out.failures.length ? 1 : 0);
})();
