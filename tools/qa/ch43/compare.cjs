"use strict";
// CH43 matched comparison: V8.2 baseline vs V8.3 chart/accessibility corrections at four desktop sizes.
// Captures matched screenshots, measures chart label overflow, checks rank-strip accessible names, Office axe
// at the inherited scan timing, national A axe on all five screens, default-national preservation, guidance and purity.
// Usage: node tools/qa/ch43/compare.cjs [v82GameDir] [v83GameDir] [outputJson]
const fs = require("fs"), path = require("path"), { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const g82 = path.resolve(process.argv[2] || "../chamber-v82-coherence/dist/ChamberV82/Game");
const g83 = path.resolve(process.argv[3] || "dist/ChamberV83/Game");
const outFile = process.env.LOG || process.argv[4] || "docs/chamber-v83/compare.json";
const outDir = path.join(path.dirname(outFile), "compare");
const sizes = [[1280, 720, 1], [1440, 900, 1], [1920, 1080, 1], [2560, 1600, 1.25]];
const gov = `newGame({st:"OH",pt:"D",sd:5,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;G.inbox=[];for(let i=0;i<13;i++)tick(1);G.en=null;G.off=1;syncSeat();setExec("gov",G.me);G.cap=4;MN.on=0;`;
const GUIDANCE = "Work the legislation you have introduced, or draft a new proposal. A vote or signature is never guaranteed.";
const NAT_TABS = [["State", "nation"], ["Economy", "economy"], ["Energy", "energy"], ["Justice", "justice"], ["History", "history"]];
(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const axeSrc = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
  const out = {
    schema: "federalis-ch43-compare/1", v82: g82, v83: g83, sizes, shots: [], rows: [],
    axeViolationsNew: 0, failures: 0, errors: [],
    limitations: [
      "Author-collected on one Windows machine with fixture state; V8.2 and V8.3 packages built from the same production source differ only by the V8.3 comparison overlay.",
      "Office axe is recorded at the inherited 120ms scan timing to reproduce the fade-opacity false negative; settled static colors are recorded separately.",
      "Chart overflow is measured against each SVG viewBox rect; data values and units are checked by Node tests and extraction checks."
    ]
  };
  const browser = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    for (const [w, h, dpr] of sizes) {
      const row = { size: [w, h, dpr], builds: {} };
      for (const [label, dir] of [["V82", g82], ["V83", g83]]) {
        const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, offline: true });
        const p = await ctx.newPage(); p.setDefaultTimeout(20000);
        const errs = []; p.on("pageerror", e => errs.push(e.message));
        await p.goto(pathToFileURL(path.join(dir, "index.html")).href + "?look=dusk");
        await p.evaluate(src => { const run = (0, eval)("(function(){" + src + "})"); run(); Preview.theme = "foundation"; Preview.national = "original"; tab = "Office"; render(); }, gov);
        // Office axe exactly as CH37 measured inherited contrasts: 120ms after render, mid fade in V8.2.
        await p.waitForTimeout(120);
        const facts = {};
        facts.officeAxe = await p.evaluate(async ({ axeSrc }) => {
          const btn = document.querySelector('button[onclick*="pledge"]');
          const it = btn ? btn.closest(".it") : null;
          if (!window.axe) { const s = document.createElement("script"); s.textContent = axeSrc; document.head.appendChild(s); }
          const r = await window.axe.run(document.querySelector("main.view"), { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] } });
          return {
            violations: r.violations.map(v => ({ id: v.id, nodes: v.nodes.length, target: String(v.nodes[0].target), summary: v.nodes[0].failureSummary.slice(0, 180) })),
            itAnimation: it ? getComputedStyle(it).animationName : "missing",
            settled: btn ? { fg: getComputedStyle(btn).color, bg: getComputedStyle(btn).backgroundColor, fw: getComputedStyle(btn).fontWeight, fs: getComputedStyle(btn).fontSize } : null
          };
        }, { axeSrc });
        async function shot(name, wait = 300) {
          await p.mouse.move(w - 4, h - 4); await p.waitForTimeout(wait);
          const file = path.join(outDir, `${w}-${label}-${name}.jpg`);
          await p.screenshot({ path: file, type: "jpeg", quality: 88, animations: "disabled" });
          out.shots.push(path.relative(process.cwd(), file).replace(/\\/g, "/"));
        }
        facts.defaultNational = await p.evaluate(() => ({ nat: ST.nat, head: !!document.querySelector(".nv-head"), sky: !!document.querySelector(".nv-skywrap") }));
        await shot("default-national-nation");
        await p.evaluate(() => { tab = "Office"; render(); });
        await shot("office", 350);
        await p.evaluate(() => { Preview.theme = "foundation"; Preview.national = "A"; });
        facts.nationalA = {};
        for (const [tabName, key] of NAT_TABS) {
          await p.evaluate(t => { tab = t; if (t === "History") HSUB = "world"; render(); }, tabName);
          await p.waitForTimeout(160);
          const m = await p.evaluate(async ({ axeSrc, tabName }) => {
            const main = document.querySelector("main.view");
            if (!window.axe) { const s = document.createElement("script"); s.textContent = axeSrc; document.head.appendChild(s); }
            const ar = await window.axe.run(main, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] } });
            const overflow = [];
            for (const svg of main.querySelectorAll(".nvr svg")) {
              const r = svg.getBoundingClientRect();
              for (const t of svg.querySelectorAll("text")) {
                const tr = t.getBoundingClientRect();
                if (!tr.width || !tr.height) continue;
                const overR = +(tr.right - r.right).toFixed(2), overB = +(tr.bottom - r.bottom).toFixed(2), overT = +(r.top - tr.top).toFixed(2), overL = +(r.left - tr.left).toFixed(2);
                if (overR > 1 || overB > 1 || overT > 1 || overL > 1) overflow.push({ svg: svg.getAttribute("class"), text: t.textContent.slice(0, 40), overR, overB, overT, overL });
              }
            }
            const outM = { axe: ar.violations.map(v => ({ id: v.id, target: String(v.nodes[0].target), summary: v.nodes[0].failureSummary.slice(0, 180) })), overflow };
            if (tabName === "Energy") {
              const svg = main.querySelector(".nv-energy svg.nv-stack");
              const legend = [...main.querySelectorAll(".nv-energy svg.nv-stack text.nv-end")].map(t => ({ text: t.textContent.trim(), overRight: svg ? +(t.getBoundingClientRect().right - svg.getBoundingClientRect().right).toFixed(2) : null }));
              outM.energy = { viewBox: svg ? svg.getAttribute("viewBox") : null, legend, headingY: main.querySelector(".nv-energy svg.nv-stack text.nv-pl")?.getAttribute("y") || null };
              const tbl = main.querySelector(".nv-energy .nv-data table");
              outM.energy.tableRows = tbl ? tbl.querySelectorAll("tbody tr").length : 0;
              outM.energy.units = { generation: main.textContent.includes("TWh a year"), price: main.textContent.includes("cents per kWh"), naturalGas: main.textContent.includes("Natural gas") };
            }
            if (tabName === "History") {
              const svg = main.querySelector(".nv-hist svg.nv-tl");
              outM.history = { viewBox: svg ? svg.getAttribute("viewBox") : null };
            }
            if (tabName === "State") {
              const map = main.querySelector(".nv-nation svg.usmap");
              outM.nation = { mapLabel: map ? map.getAttribute("aria-label") : null };
              const rks = [...main.querySelectorAll(".nv-rk[role='button']")];
              const mism = rks.map(g => { const v = g.querySelector(".nv-rkl")?.textContent.trim() || ""; const a = g.getAttribute("aria-label") || ""; return v && !a.includes(v) ? { visible: v, aria: a } : null; }).filter(Boolean);
              const rsv = main.querySelector(".nv-nation svg.nv-rkstrip");
              outM.rankStrip = { buttons: rks.length, mismatches: mism.length, sample: mism[0] || null, viewBox: rsv ? rsv.getAttribute("viewBox") : null, mapLabels: [...main.querySelectorAll(".nv-nation svg.usmap .sl")].slice(0, 5).map(t => t.textContent) };
            }
            return outM;
          }, { axeSrc, tabName });
          facts.nationalA[key] = m;
          await shot("national-A-" + key, 80);
        }
        await p.evaluate(() => { Preview.national = "B"; tab = "State"; render(); });
        await p.waitForTimeout(120);
        facts.nationalB = await p.evaluate(() => ({ tiles: document.querySelectorAll(".nv-tile").length, mapLabel: document.querySelector(".nv-tilemap")?.getAttribute("aria-label") || null }));
        await shot("national-B-nation", 80);
        // Original look: unique Legislature guidance visible.
        await p.goto(pathToFileURL(path.join(dir, "index.html")).href + "?look=original");
        await p.evaluate(() => { newGame({ st: "OH", pt: "D", sd: 42, ix: -40, se: "comp", nm: "CH29 Check", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" }); G.intro = 0; G.inbox = []; G.off = 0; syncSeat(); for (let i = 0; i < 5; i++) tick(1); G.en = null; G.off = 0; syncSeat(); G.cap = 4; MN.on = 0; tab = "Legislature"; render(); });
        await p.waitForTimeout(200);
        facts.legislature = await p.evaluate(() => {
          const g = document.querySelector(".view .career-brief-head p"), cs = g ? getComputedStyle(g) : null, r = g ? g.getBoundingClientRect() : null;
          return { display: cs ? cs.display : "", visibility: cs ? cs.visibility : "", w: r ? +r.width.toFixed(1) : 0, h: r ? +r.height.toFixed(1) : 0, text: g ? g.textContent.trim() : "" };
        });
        // Render purity.
        await p.goto(pathToFileURL(path.join(dir, "index.html")).href + "?look=dusk");
        await p.evaluate(src => { const run = (0, eval)("(function(){" + src + "})"); run(); }, gov);
        facts.purity = await p.evaluate(() => { const g0 = JSON.stringify(G), r0 = R; Preview.theme = "foundation"; Preview.national = "A"; tab = "Office"; render(); tab = "State"; render(); tab = "Energy"; render(); tab = "History"; render(); return { stateSame: JSON.stringify(G) === g0, rndSame: R === r0 }; });
        row.builds[label] = facts;
        if (errs.length) out.errors.push(`${w} ${label}: ${errs.join(" | ")}`);
        await ctx.close();
      }
      const a = row.builds.V82, b = row.builds.V83;
      const fail = [];
      if (a.officeAxe.violations.length) row.baselineOfficeAxe = a.officeAxe.violations;
      if (b.officeAxe.violations.length) fail.push("V8.3 Office axe: " + JSON.stringify(b.officeAxe.violations).slice(0, 240));
      if (b.officeAxe.itAnimation !== "none") fail.push("V8.3 Office .it animation not disabled: " + b.officeAxe.itAnimation);
      if (!b.officeAxe.settled || b.officeAxe.settled.bg !== "rgb(244, 205, 133)" || b.officeAxe.settled.fg !== "rgb(38, 26, 16)") fail.push("V8.3 Office pledge colors changed: " + JSON.stringify(b.officeAxe.settled));
      if (JSON.stringify(b.defaultNational) !== JSON.stringify(a.defaultNational) || b.defaultNational.nat !== 0 || b.defaultNational.head) fail.push("V8.3 default national changed: " + JSON.stringify([a.defaultNational, b.defaultNational]));
      row.baseline = { energyLegendOverflow: a.nationalA.energy.overflow.length, historyOverflow: a.nationalA.history.overflow.length, rankMismatch: a.nationalA.nation.rankStrip.mismatches, stateAxe: a.nationalA.nation.axe.length };
      // Every national A screen under V8.3: zero axe violations and zero clipped SVG labels.
      for (const [, key] of NAT_TABS) {
        const bk = b.nationalA[key];
        if (bk.axe.length) fail.push("V8.3 national axe " + key + ": " + JSON.stringify(bk.axe).slice(0, 220));
        if (bk.overflow.length) fail.push("V8.3 chart labels overflow " + key + ": " + JSON.stringify(bk.overflow).slice(0, 240));
      }
      { const av = (a.nationalA.energy.energy.viewBox || "").split(" "), bv = (b.nationalA.energy.energy.viewBox || "").split(" "); if (bv[2] !== "584" || bv[3] !== av[3]) fail.push("V8.3 Energy viewBox unchanged: " + b.nationalA.energy.energy.viewBox + " vs " + a.nationalA.energy.energy.viewBox); }
      if (b.nationalA.energy.energy.headingY !== "16") fail.push("V8.3 Energy heading Y: " + b.nationalA.energy.energy.headingY);
      if (!b.nationalA.energy.energy.units.generation || !b.nationalA.energy.energy.units.price || !b.nationalA.energy.energy.units.naturalGas) fail.push("V8.3 Energy units/legend missing: " + JSON.stringify(b.nationalA.energy.energy.units));
      if (b.nationalA.energy.energy.tableRows !== b.nationalA.energy.energy.tableRows || b.nationalA.energy.energy.tableRows < 2) fail.push("V8.3 Energy data table missing rows");
      if (b.nationalA.nation.rankStrip.mismatches !== 0) fail.push("V8.3 rank-strip label mismatch: " + JSON.stringify(b.nationalA.nation.rankStrip));
      if (b.nationalA.nation.rankStrip.buttons !== 50) fail.push("V8.3 rank-strip buttons: " + b.nationalA.nation.rankStrip.buttons);
      if (b.nationalA.nation.rankStrip.viewBox !== "0 0 1000 124") fail.push("V8.3 rank-strip viewBox: " + b.nationalA.nation.rankStrip.viewBox);
      { const av = (a.nationalA.history.history.viewBox || "").split(" "), bv = (b.nationalA.history.history.viewBox || "").split(" "); if (!/^0 0 \d+ \d+$/.test(b.nationalA.history.history.viewBox || "") || +bv[3] !== +av[3] + 6) fail.push("V8.3 history viewBox: " + b.nationalA.history.history.viewBox + " vs " + a.nationalA.history.history.viewBox); }
      if (b.nationalB.tiles !== 50) fail.push("V8.3 National B tiles: " + b.nationalB.tiles);
      if (b.legislature.text !== GUIDANCE || b.legislature.display === "none" || b.legislature.visibility !== "visible" || b.legislature.w < 100) fail.push("V8.3 guidance hidden: " + JSON.stringify(b.legislature));
      if (a.legislature.text !== GUIDANCE) fail.push("V8.2 baseline guidance mismatch");
      if (!b.purity.stateSame || !b.purity.rndSame) fail.push("V8.3 render impure");
      // Baselines show the demonstrated defects at least once across sizes (not a pass condition for V8.3).
      row.failures = fail;
      if (fail.length) out.failures++;
      out.rows.push(row);
      console.log(w + "x" + h, fail.length ? "FAIL " + fail.join("; ") : "ok",
        "office axe", a.officeAxe.violations.length, "->", b.officeAxe.violations.length,
        "energy overflow", a.nationalA.energy.overflow.length, "->", b.nationalA.energy.overflow.length,
        "history overflow", a.nationalA.history.overflow.length, "->", b.nationalA.history.overflow.length,
        "rank mismatch", a.nationalA.nation.rankStrip.mismatches, "->", b.nationalA.nation.rankStrip.mismatches);
    }
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    fs.writeFileSync(outFile, JSON.stringify(out, null, 2) + "\n");
    console.log(JSON.stringify({ sizes: sizes.length, shots: out.shots.length, failures: out.failures, errors: out.errors.length }));
    if (out.failures || out.errors.length) process.exitCode = 1;
  } finally { await browser.close(); }
})().catch(e => { console.error(e.stack || e); process.exit(1); });
