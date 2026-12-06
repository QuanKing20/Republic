"use strict";
// Does a long career grow the browser's JS heap without bound? This plays quarters in the real page (the game's own tick and
// render), visits every rail screen on each sample, forces a GC through the DevTools protocol and records usedJSHeapSize.
//
//   node tools/qa/lab/heap-probe.js --q=120 --every=10 --st=OH --sd=8
//
// It reports the measured numbers; it does not assert a leak or a pass. Coarse heap buckets are avoided by launching
// Chromium with --enable-precise-memory-info. No game state is edited beyond creating the career and advancing time, which
// is what a player does; decisions are left to the game's own defaults and the screen rotation only reads state.
const { chromium } = require("playwright");
const path = require("node:path");

const opt = Object.fromEntries(process.argv.slice(2).map(a => { const m = a.match(/^--([^=]+)=?(.*)$/); return m ? [m[1], m[2] === "" ? true : m[2]] : [a, true]; }));
const Q = Math.max(1, +(opt.q || 120)), EVERY = Math.max(1, +(opt.every || 10)), ST = String(opt.st || "OH"), SD = +(opt.sd || 8);
const ROOT = path.resolve(__dirname, "../../..");
const CFG = { st: ST, pt: "D", sd: SD, start: "office", se: "comp", nm: "Heap Probe", age: 45, pri: ["edu", "hlt"], ix: -32 };

(async () => {
  const browser = await chromium.launch({ headless: true, args: ["--enable-precise-memory-info", "--js-flags=--expose-gc"] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on("pageerror", e => errors.push(String(e.message).slice(0, 200)));
  await page.goto("file://" + path.join(ROOT, "index.html"));
  await page.evaluate(cfg => { newGame(cfg); if (typeof MN !== "undefined") MN.on = 0; render(); }, CFG);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("HeapProfiler.enable");
  const sample = async q => {
    await cdp.send("HeapProfiler.collectGarbage");
    return page.evaluate(q => ({ q, heapMB: +(performance.memory.usedJSHeapSize / 1048576).toFixed(1), people: (G.pool || []).length, bills: G.bills.length, laws: (G.me.acc || []).length, off: typeof OFFN === "function" ? OFFN() : "?" }), q);
  };
  const screens = ["Office", "People", "Chamber", "Legislature", "Elections"];
  const samples = [await sample(0)];
  for (let q = 1; q <= Q; q++) {
    try { await page.evaluate(() => { if (typeof G !== "undefined" && G.n) { tick(1); render(); } }); }
    catch (e) { errors.push(`quarter ${q}: ${String(e.message).slice(0, 160)}`); break; }
    if (q % EVERY === 0) {
      // Force the overlays (election night, decisions) closed the way the player does, so a sample is taken on the desk.
      for (const _ of [0, 1, 2]) {
        const night = page.locator(".night"); if (await night.count()) { await page.keyboard.press("Escape").catch(() => { }); await page.evaluate(() => { if (G.en) { G.en.seen = 1; G.en.t = 99; } render(); }); }
        const scrim = page.locator(".scrim, .drawer"); if (await scrim.count()) await page.keyboard.press("Escape").catch(() => { });
      }
      for (const s of screens) { await page.evaluate(t => { try { tab = t; render(); } catch (e) { } }, s); }
      samples.push(await sample(q));
    }
  }
  await browser.close();
  const first = samples.find(s => s.q >= EVERY) || samples[0], last = samples[samples.length - 1];
  const report = {
    at: new Date().toISOString(), cfg: CFG, quarters: Q, every: EVERY, samples, errors,
    firstSampleMB: first.heapMB, lastSampleMB: last.heapMB,
    growthMB: +(last.heapMB - first.heapMB).toFixed(1),
    perQuarterKB: last.q > first.q ? +(((last.heapMB - first.heapMB) * 1024) / (last.q - first.q)).toFixed(1) : null,
    peakMB: Math.max(...samples.map(s => s.heapMB)),
  };
  console.log(JSON.stringify(report, null, 1));
  process.exit(errors.length ? 1 : 0);
})();
