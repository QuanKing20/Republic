#!/usr/bin/env node
"use strict";
// Browser profile of actual gameplay (desktop readiness, 2026-12-14): the same quarter is advanced in Chromium from a
// file:// build, so the numbers include real layout, paint preparation and localStorage writes.
//   node tools/dev/profile-browser.js [--q=40] [--marks=10,20,40] [--reps=6] [--out=qa-report/runtime/browser]
// Needs Playwright (NODE_PATH may point at another checkout's node_modules) and a Chromium build for it.
// What is measured at each checkpoint, all inside the page:
//   tick - one tick(1) wall time; autosave - sv("A",1) (saveText + packText + localStorage write); saveText - the
//   JSON alone; render - the game's own render() on every screen; heap - JS heap after a forced collection.
const fs = require("node:fs"), path = require("node:path");
const ROOT = path.resolve(__dirname, "../..");
const opt = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith("--")).map(a => { const [k, v] = a.slice(2).split("="); return [k, v === undefined ? true : v]; }));
const Q = +(opt.q || 40), REPS = +(opt.reps || 6), MARKS = String(opt.marks || `10,20,${Q}`).split(",").map(Number).filter(n => n > 0 && n <= Q);
let chromium;
try { ({ chromium } = require("playwright")); } catch (e) { console.error("Playwright is not installed here. Set NODE_PATH to a checkout that has it."); process.exit(2); }

const median = a => { const s = [...a].sort((x, y) => x - y); return s.length ? +s[Math.floor(s.length / 2)].toFixed(1) : null; };
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--disable-gpu"] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto("file:///" + path.join(ROOT, "index.html").replace(/\\/g, "/"));
  const cdp = await page.context().newCDPSession(page);
  const heap = async () => { await cdp.send("HeapProfiler.collectGarbage"); return +(await page.evaluate(() => performance.memory ? performance.memory.usedJSHeapSize / 1048576 : 0)).toFixed(1); };
  await page.evaluate(() => { newGame({ st: "OH", pt: "D", sd: 42, nm: "Profile Tester", ix: -40, start: "office", se: "comp", pri: ["edu", "hlt"] }); G.intro = 0; tab = "Office"; render(); });
  const rows = [], ticks = [];
  let done = 0;
  for (const mark of MARKS) {
    while (done < mark) {
      const r = await page.evaluate(() => {
        try { G.inbox.filter(i => i.st == "open").slice(0, 2).forEach(i => { try { inboxAct(i.id, (i.opts[0] || {}).id) } catch (e) { } }); } catch (e) { }
        const t = performance.now(); tick(1); const ms = performance.now() - t;
        try { if (G.en && !G.en.seen) { enSkip(); enClose() } } catch (e) { }
        return ms;
      });
      ticks.push(r); done++;
    }
    const saveTextMs = await page.evaluate(() => { const t = performance.now(); saveText(); return performance.now() - t; });
    const saveMs = await page.evaluate(() => { const t = performance.now(); sv("A", 1); return performance.now() - t; });
    const stored = await page.evaluate(() => { const raw = localStorage.getItem("rpsA") || ""; return { chars: raw.length, packed: raw.slice(0, 5) === "RPP1:" }; });
    const screens = await page.evaluate(async (reps) => {
      const out = [];
      for (const t of TABS.map(x => x[0])) {
        tab = t; PRO = null; HLP = 0; MNU = 0; render();
        const t0 = performance.now(); for (let i = 0; i < reps; i++) { PRO = null; render(); } const ms = (performance.now() - t0) / reps;
        out.push({ tab: t, ms: +ms.toFixed(1), kb: Math.round((document.getElementById("app").innerHTML || "").length / 1024) });
        await new Promise(r => setTimeout(r, 0));
      }
      tab = "Office"; render();
      return out;
    }, REPS);
    const h = await heap();
    rows.push({ mark, heapMB: h, saveTextMs: +saveTextMs.toFixed(1), saveMs: +saveMs.toFixed(1), storedKB: Math.round(stored.chars / 1024), packed: stored.packed,
      tick: { p50: median(ticks), max: +Math.max(...ticks).toFixed(1) }, ticksN: ticks.length, screens,
      renderTotalMs: +screens.reduce((a, x) => a + x.ms, 0).toFixed(1) });
    ticks.length = 0;
    process.stderr.write(`q${mark}: heap ${h} MB, tick p50 ${rows[rows.length - 1].tick.p50} ms, saveText ${rows[rows.length - 1].saveTextMs} ms, autosave ${rows[rows.length - 1].saveMs} ms, screens ${rows[rows.length - 1].renderTotalMs} ms\n`);
  }
  await browser.close();
  const last = rows[rows.length - 1] || {};
  const summary = { generatedAt: new Date().toISOString(), engine: "chromium", quarters: done, checkpoints: rows,
    worstScreens: (last.screens || []).slice().sort((a, b) => b.ms - a.ms).slice(0, 5),
    limits: ["One machine and one browser build; the numbers include layout for the current viewport only.",
      "Autosave is the shipped localStorage path (saveText + packText + setItem); the IndexedDB and worker previews are not measured here.",
      "Heap is measured after a forced collection through the DevTools protocol; performance.memory is coarse."] };
  const out = path.resolve(ROOT, opt.out || "qa-report/runtime/browser");
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, "browser.json"), JSON.stringify(summary, null, 1) + "\n");
  const md = [
    `# Browser gameplay profile — Chromium, ${done} quarters`, "",
    "| Quarter | Heap MB | Tick p50 ms | saveText ms | Autosave ms | Stored KB | Render, all screens ms |", "|---|---|---|---|---|---|---|",
    ...rows.map(r => `| ${r.mark} | ${r.heapMB} | ${r.tick.p50} | ${r.saveTextMs} | ${r.saveMs} | ${r.storedKB} | ${r.renderTotalMs} |`), "",
    "## Screens at the last checkpoint", "", "| Screen | ms | Built KB |", "|---|---|---|",
    ...(last.screens || []).map(r => `| ${r.tab} | ${r.ms} | ${r.kb} |`), "",
    ...summary.limits.map(l => `- ${l}`), "",
  ].join("\n");
  fs.writeFileSync(path.join(out, "browser.md"), md + "\n");
  console.log(md);
})().catch(e => { console.error(e); process.exitCode = 1; });
