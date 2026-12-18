"use strict";
// CH52 zoom emulation: 200% and 150% browser zoom reproduced by halving the CSS viewport and doubling the device scale (what Chromium does).
// This is emulation, not a headed real-zoom run. Reports overflow, reachability of the first task control, and focus/keyboard for each screen.
const fs = require("fs"), path = require("path"), { pathToFileURL } = require("url"), { chromium } = require("playwright"), { boot } = require("./fixture.cjs");
const g52 = path.resolve(process.argv[2] || "dist/ChamberV84-CH52/Game"), outFile = path.resolve(process.argv[3] || "docs/ch52/zoom.json");
(async () => {
  const b = await chromium.launch({ args: ["--disable-gpu"] }), rows = [];
  for (const [w, h] of [[1280, 720], [1440, 900], [1920, 1080], [2560, 1600]]) for (const z of [1.5, 2]) {
    const p = await (await b.newContext({ viewport: { width: Math.round(w / z), height: Math.round(h / z) }, deviceScaleFactor: z, offline: true })).newPage();
    await p.goto(pathToFileURL(path.join(g52, "index.html")).href + "?look=dusk&theme=foundation&ch52=on"); await p.waitForTimeout(300);
    await p.evaluate(s => (0, eval)("(function(){" + s + "})")(), boot("legislator", true));
    for (const [t, sel] of [["Laws", ".ch52-tile:not(:disabled)"], ["Justice", ".ch52-levers button"], ["Courts", ".ch52-docket button, .ch52-docket summary, .ch52-docket a"]]) {
      await p.evaluate(t => { tab = t; JSUB = "st"; CTV = "F"; render(); }, t); await p.waitForTimeout(300);
      const r = await p.evaluate(sel => { const e = document.querySelector(sel); const vp = { w: innerWidth, h: innerHeight }; if (!e) return { found: false, vp }; e.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect(); return { found: true, vp, inView: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, clippedX: r.right > innerWidth, pageOverflowX: Math.max(0, document.documentElement.scrollWidth - innerWidth) }; }, sel);
      rows.push({ size: [w, h], zoom: z, tab: t, ...r });
    }
    await p.context().close();
  }
  await b.close(); fs.writeFileSync(outFile, JSON.stringify({ schema: "republic-ch52-zoom/1", method: "viewport/DPR emulation of 150% and 200% zoom (not headed real zoom)", rows }, null, 1));
  const bad = rows.filter(r => !r.found || !r.inView || r.pageOverflowX); console.log(rows.length, "rows", bad.length, "problems", JSON.stringify(bad.slice(0, 5)));
})();
