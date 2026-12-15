#!/usr/bin/env node
"use strict";
// Rendering cost and memory of the shipped Executive screen against layouts A and B, in real Chromium.
// Per role and layout: median and p95 of render() and of the Executive builder alone (5 rounds x 40 renders after warm-up),
// DOM nodes in the view, JS heap after a forced collection, and heap growth over 400 more renders (a leak check).
// Usage: node tools/qa/executive-reset/bench.js [--out=file.json]
const path = require("path"), fs = require("fs");
const { chromium } = require("playwright");
const root = path.resolve(__dirname, "../../..");
const outArg = process.argv.find((a) => a.startsWith("--out=")), OUT = outArg ? path.resolve(outArg.slice(6)) : path.join(root, "QA/screenshots/executive-reset/benchmarks.json");
const SCEN = { gov: { seed: 5, ticks: 13, off: "gov" }, pres: { seed: 21, ticks: 13, off: "pres" }, leg: { seed: 21, ticks: 8, off: "leg" } };
const SETUP = (s) => `(()=>{newGame({st:"OH",pt:"D",sd:${s.seed},ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;G.inbox=[];for(let i=0;i<${s.ticks};i++)tick(1);G.en=null;${s.off === "leg" ? "" : `G.off=${s.off === "pres" ? 2 : 1};syncSeat();setExec('${s.off}',G.me);`}tab='Executive';render()})()`;
const stat = (a) => { const t = a.slice().sort((x, y) => x - y); return { median: t[Math.floor(t.length / 2)], p95: t[Math.floor(t.length * 0.95)] }; };
(async () => {
  const browser = await chromium.launch({ args: ["--allow-file-access-from-files", "--js-flags=--expose-gc"] }), res = {};
  // One page per role; the layouts take turns inside it (8 interleaved rounds), so machine drift hits all three alike.
  for (const scen of Object.keys(SCEN)) {
    const p = await browser.newPage({ viewport: { width: 1440, height: 900 } }), cdp = await p.context().newCDPSession(p);
    await p.goto("file://" + path.join(root, "executive-preview.html") + "?exg=");
    await p.locator(".mn").first().waitFor();
    await p.evaluate(SETUP(SCEN[scen]));
    await cdp.send("Performance.enable");
    const heap = async () => { await cdp.send("HeapProfiler.collectGarbage"); await cdp.send("HeapProfiler.collectGarbage"); const m = (await cdp.send("Performance.getMetrics")).metrics; const g = (n) => m.find((x) => x.name === n).value; return { mb: g("JSHeapUsedSize") / 1048576, nodes: g("Nodes") }; };
    const R = { "": { render: [], builder: [] }, a: { render: [], builder: [] }, b: { render: [], builder: [] } };
    await p.evaluate(() => { for (const m of ["", "a", "b"]) { ST.exg = m; for (let i = 0; i < 25; i++) render(); } });
    for (let r = 0; r < 8; r++) for (const mode of ["", "a", "b"]) {
      const t = await p.evaluate((mode) => { ST.exg = mode; const a = [], b = []; for (let i = 0; i < 40; i++) { let t0 = performance.now(); render(); a.push(performance.now() - t0); t0 = performance.now(); vX(); b.push(performance.now() - t0); } return { a, b }; }, mode);
      R[mode].render.push(...t.a); R[mode].builder.push(...t.b);
    }
    for (const mode of ["", "a", "b"]) {
      await p.evaluate((m) => { ST.exg = m; render(); }, mode);
      const h0 = await heap(); await p.evaluate(() => { for (let i = 0; i < 400; i++) render(); }); const h1 = await heap();
      const view = await p.evaluate(() => ({ nodes: document.querySelectorAll("main.view *").length, bytes: document.querySelector("main.view").innerHTML.length }));
      res[`${scen}-${mode || "before"}`] = { render: stat(R[mode].render), builder: stat(R[mode].builder), viewNodes: view.nodes, viewHtmlKB: +(view.bytes / 1024).toFixed(1), heapMB: +h0.mb.toFixed(2), heapGrowth400MB: +(h1.mb - h0.mb).toFixed(2), domNodes: h0.nodes };
    }
    await p.close();
  }
  const rows = [];
  for (const scen of Object.keys(SCEN)) { const b = res[scen + "-before"]; for (const m of ["before", "a", "b"]) { const r = res[`${scen}-${m}`]; rows.push(`${scen.padEnd(5)} ${m.padEnd(7)} render ${r.render.median.toFixed(2)} ms (p95 ${r.render.p95.toFixed(2)}) ${m === "before" ? "" : (((r.render.median / b.render.median) - 1) * 100).toFixed(0).padStart(4) + "%"}  builder ${r.builder.median.toFixed(2)} ms  view ${r.viewNodes} nodes ${r.viewHtmlKB} KB  heap ${r.heapMB} MB (+${r.heapGrowth400MB} after 400 renders)  page nodes ${r.domNodes}`); } }
  console.log(rows.join("\n"));
  fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT, JSON.stringify(res, null, 1));
  await browser.close();
})();
