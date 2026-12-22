"use strict";
// Screenshots: (1) four modes at 1440x900 for three seeds, sparse and dense; (2) the combined build at four sizes. Usage: node shots.cjs <outDir>
const fs = require("fs"), path = require("path"), { chromium } = require("playwright"), fx = require("./fixture.cjs");
const out = process.argv[2] || "docs/ch63/screens", root = path.resolve("dist/ChamberV844/Game");
const boot = (dense, seed) => fx.boot("governor", dense).replace("sd:5", "sd:" + seed);
const MODES = { off: [0, 0], ch52: [1, 0], ch59: [0, 1], both: [1, 1] }, VIEWS = [["Laws"], ["Justice"], ["CourtsF", "Courts", "F"]];
async function page(b, w, h, dense, seed) {
  const ctx = await b.newContext({ viewport: { width: w, height: h } }), p = await ctx.newPage();
  await p.goto("file://" + root + "/index.html?look=dusk&theme=foundation"); await p.waitForTimeout(250);
  await p.evaluate(s => (0, eval)("(function(){" + s + "})")(), boot(dense, seed)); await p.waitForTimeout(150); return p;
}
const shot = async (p, [x52, x59], v, f) => { await p.evaluate(([a, c, t, k]) => { CH52.set(a ? "on" : "off"); CH59.set(!!c); tab = t; if (k) CTV = k; render(); }, [x52, x59, v[1] || v[0], v[2] || null]); await p.waitForTimeout(350); await p.screenshot({ path: f, type: "jpeg", quality: 72 }); };
(async () => {
  fs.mkdirSync(out, { recursive: true }); const b = await chromium.launch(); let n = 0;
  for (const seed of [5, 11, 23]) for (const dense of [false, true]) { const p = await page(b, 1440, 900, dense, seed);
    for (const [m, sw] of Object.entries(MODES)) for (const v of VIEWS) { await shot(p, sw, v, path.join(out, `modes-1440-s${seed}-${dense ? "dense" : "sparse"}-${v[0]}-${m}.jpg`)); n++; }
    await p.context().close(); }
  for (const [w, h] of [[1280, 720], [1440, 900], [1920, 1080], [2560, 1600]]) for (const dense of [false, true]) { const p = await page(b, w, h, dense, 5);
    for (const v of VIEWS) { await shot(p, MODES.both, v, path.join(out, `size-${w}-${dense ? "dense" : "sparse"}-${v[0]}-both.jpg`)); n++; } await p.context().close(); }
  await b.close(); console.log("shots", n);
})();
