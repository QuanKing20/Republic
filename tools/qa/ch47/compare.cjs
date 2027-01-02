"use strict";
// CH47 matched comparison: V8.3 baseline vs V8.4 creator A/B and R information overlays at four desktop sizes.
// Captures matched screenshots, checks default-off equality, creator stage function, information retention and default national.
// Usage: node tools/qa/ch47/compare.cjs [v83GameDir] [v84GameDir] [outputJson]
const fs = require("fs"), path = require("path"), crypto = require("crypto"), { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const g83 = path.resolve(process.argv[2] || "dist/ChamberV83/Game");
const g84 = path.resolve(process.argv[3] || "dist/ChamberV84/Game");
const outFile = process.env.LOG || process.argv[4] || "docs/chamber-v84/compare.json";
const outDir = path.join(path.dirname(outFile), "compare");
const sizes = [[1280, 720, 1], [1440, 900, 1], [1920, 1080, 1], [2560, 1600, 1.25]];
const STAGES = ["Portrait-unselected", "Portrait-selected", "Identity", "Politics", "Background", "Homestate", "Review"];
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const infoBoot = st => `newGame({st:"OH",pt:"D",sd:5,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"${st}"});G.intro=0;G.inbox=[];for(let i=0;i<8;i++)tick(1);G.en=null;G.off=${st === "citizen" ? -1 : 1};${st === "citizen" ? "" : 'syncSeat();setExec("gov",G.me);'}G.cap=4;MN.on=0;Preview.theme="foundation";`;
(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const out = { schema: "federalis-ch47-compare/1", v83: g83, v84: g84, sizes, creator: [], info: [], shots: [], failures: 0, errors: [], limitations: [
    "Author-collected on one Windows machine with fixture state; V8.3 and V8.4 packages differ only by the V8.4 comparison overlays.",
    "Creator captures use the default C Chamber presentation (plain index.html); information captures use ?look=dusk&theme=foundation.",
    "Default-off equality compares V8.3 and V8.4 screenshots byte-for-byte for the creator and text lines for information screens."
  ] };
  const browser = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    for (const [w, h, dpr] of sizes) {
      // ---------- creator ----------
      const creatorStates = {};
      for (const [label, dir, query] of [["V83-off", g83, ""], ["V84-off", g84, ""], ["V84-A", g84, "?ch42=A"], ["V84-B", g84, "?ch42=B"]]) {
        const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, offline: true });
        const p = await ctx.newPage(); p.setDefaultTimeout(20000);
        const errs = []; p.on("pageerror", e => errs.push(e.message));
        await p.goto(pathToFileURL(path.join(dir, "index.html")).href + query);
        await p.waitForTimeout(400);
        await p.evaluate(() => { MN.v = "new"; NG = NGD(); NG.age = 36; render(); });
        await p.waitForTimeout(450);
        const hashes = {}; const dom = {};
        async function shot(stage) {
          await p.mouse.move(w - 4, h - 4); await p.waitForTimeout(280);
          const file = path.join(outDir, `${w}-${label}-creator-${stage}.jpg`);
          await p.screenshot({ path: file, type: "jpeg", quality: 88, animations: "disabled" });
          const buf = fs.readFileSync(file); hashes[stage] = sha(buf);
          out.shots.push(path.relative(process.cwd(), file).replace(/\\/g, "/"));
          dom[stage] = await p.evaluate(() => ({ file: !!document.querySelector(".ch42-file"), years: !!document.querySelector(".ch42-years"), rows: document.querySelectorAll(".ch42-file li").length, reviewDossier: (() => { const d = document.querySelector(".op-step-5 .dossier > div"); if (!d) return null; const r = d.getBoundingClientRect(), s = getComputedStyle(d); return { columns: s.columnCount, overflowVisible: s.overflow === "visible", h: Math.round(r.height) }; })() }));
        }
        await shot("Portrait-unselected");
        await p.locator("#pfg button.pfo").nth(1).click();
        await shot("Portrait-selected");
        for (let i = 1; i < 6; i++) {
          if (i === 2) await p.fill("#ng-nm", "Dana Whitfield");
          await p.locator("#wnext").click();
          await shot(STAGES[i + 1]);
        }
        const end = await p.evaluate(() => JSON.stringify({ pid: NG.app.pid, nm: NG.nm, age: NG.age, pos: NG.pos, pri: NG.pri, st: NG.st, start: NG.start, bg: NG.bg, step: MN.step }));
        creatorStates[label] = { hashes, dom, end, x: await p.evaluate(() => ({ ch42: document.documentElement.getAttribute("data-ch42") })) };
        const row = { size: [w, h, dpr], build: label, end, dom, errors: errs.length };
        if (label === "V84-off") row.defaultOffPixelEqual = STAGES.every(s => hashes[s] === creatorStates["V83-off"].hashes[s]);
        if (label !== "V84-off" && label !== "V83-off") {
          row.candidateFile = label === "V84-A" ? STAGES.every(s => dom[s].file && dom[s].rows === 6) : STAGES.every(s => !dom[s].file);
          row.agingStrip = STAGES.every(s => dom[s].years === (s === "Identity"));
          row.reviewColumns = dom.Review.reviewDossier && dom.Review.reviewDossier.columns === "2" && dom.Review.reviewDossier.overflowVisible;
          if (!row.candidateFile) { row.failure = "candidate file state"; out.failures++; }
          if (!row.agingStrip) { row.failure = "aging strip state"; out.failures++; }
          if (!row.reviewColumns) { row.failure = "review dossier"; out.failures++; }
        }
        if (row.defaultOffPixelEqual === false) { row.failure = "default-off creator pixels differ"; out.failures++; }
        if (errs.length) { out.errors.push(label + " " + w + ": " + errs.join(" | ")); }
        out.creator.push(row);
        await ctx.close();
      }
      if (!(creatorStates["V84-A"].end === creatorStates["V84-B"].end && creatorStates["V84-A"].end === creatorStates["V84-off"].end && creatorStates["V84-off"].end === creatorStates["V83-off"].end)) { out.failures++; out.errors.push(w + " creator end state differs"); }

      // ---------- information ----------
      for (const st of ["citizen", "office"]) {
        const base = {};
        for (const [label, dir, query] of [["V83-base", g83, "?look=dusk&theme=foundation"], ["V84-off", g84, "?look=dusk&theme=foundation"], ["V84-R", g84, "?look=dusk&theme=foundation&ch42i=R"]]) {
          const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, offline: true });
          const p = await ctx.newPage(); p.setDefaultTimeout(20000);
          const errs = []; p.on("pageerror", e => errs.push(e.message));
          await p.goto(pathToFileURL(path.join(dir, "index.html")).href + query);
          await p.waitForTimeout(350);
          await p.evaluate(src => { const run = (0, eval)("(function(){" + src + "})"); run(); }, infoBoot(st));
          await p.waitForTimeout(250);
          for (const t of ["Office", "People", "Stories"]) {
            await p.evaluate(t => { tab = t; render(); }, t);
            await p.waitForTimeout(450);
            const L = await p.evaluate(() => ({ inner: document.querySelector("main.view").innerText.split("\n").map(s => s.trim()).filter(s => s.length > 3), all: document.querySelector("main.view").textContent.replace(/\s+/g, " ").toLowerCase() }));
            if (label === "V83-base") base[t] = L;
            if (label !== "V84-off") {
              const file = path.join(outDir, `${w}-${label}-${st}-${t}.jpg`);
              await p.mouse.move(w - 4, h - 4); await p.waitForTimeout(200);
              await p.screenshot({ path: file, type: "jpeg", quality: 88, animations: "disabled" });
              out.shots.push(path.relative(process.cwd(), file).replace(/\\/g, "/"));
            }
            const facts = await p.evaluate(() => ({
              overflow: Math.max(0, document.documentElement.scrollWidth - innerWidth),
              fold: (() => { const f = document.querySelector(".office-press .ch42-fold"); return f ? { open: f.open, summary: f.querySelector("summary")?.textContent || "" } : null; })(),
              ch42i: document.documentElement.getAttribute("data-ch42i"), ch40: document.documentElement.getAttribute("data-ch40")
            }));
            const row = { size: [w, h, dpr], start: st, build: label, tab: t, overflow: facts.overflow, fold: facts.fold, ch42i: facts.ch42i, ch40: facts.ch40, errors: errs.length };
            if (label === "V84-off") {
              row.matchesBase = L.inner.length === base[t].inner.length && L.inner.every((s, i) => s === base[t].inner[i]);
              if (!row.matchesBase) { row.failure = "default-off info differs from V8.3"; out.failures++; }
            }
            if (label === "V84-R") {
              const miss = base[t].inner.filter(s => !L.all.includes(s.replace(/\s+/g, " ").toLowerCase()));
              const hidden = base[t].inner.filter(s => L.all.includes(s.replace(/\s+/g, " ").toLowerCase()) && !L.inner.includes(s));
              row.linesInBase = base[t].inner.length; row.missingFromDom = miss.length; row.missingExamples = miss.slice(0, 5); row.onlyInsideClosedFold = hidden.length; row.foldExamples = hidden.slice(0, 4);
              if (miss.length) { row.failure = "information missing"; out.failures++; }
              if (st === "citizen" && t === "Office") {
                const sent = await p.evaluate(() => { const ps = [...document.querySelectorAll(".office-district-note p.m")]; return ps.length > 1 ? getComputedStyle(ps[1]).display : null; });
                row.districtSentenceDisplay = sent;
                if (sent === "none") { row.failure = "district sentence hidden"; out.failures++; }
              }
              if (t === "Office" && !facts.fold) { row.failure = "press fold missing"; out.failures++; }
            }
            if (errs.length) { out.errors.push(label + " " + st + " " + w + ": " + errs.join(" | ")); }
            out.info.push(row);
          }
          await ctx.close();
        }
      }
      console.log("size", w + "x" + h, "shots", out.shots.length, "failures", out.failures);
    }
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    fs.writeFileSync(outFile, JSON.stringify(out, null, 2) + "\n");
    console.log(JSON.stringify({ shots: out.shots.length, creator: out.creator.length, info: out.info.length, failures: out.failures, errors: out.errors.length }));
    if (out.failures || out.errors.length) process.exitCode = 1;
  } finally { await browser.close(); }
})().catch(e => { console.error(e.stack || e); process.exit(1); });
