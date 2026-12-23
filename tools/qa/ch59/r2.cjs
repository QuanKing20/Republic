"use strict";
// CH59-R2: Original / R0 / R1 / A / B comparison for Economy, Energy and History. First-viewport measurements on 3 seeds,
// sparse and dense, four desktop sizes. Usage: node r2.cjs <R1 root> <R0 root> <outDir> [shotSeed]
const fs = require("fs"), path = require("path");
const { SIZES, chromium, open, DENSE, SPARSE } = require("./common.cjs");
const [root, r0root, out] = [path.resolve(process.argv[2]), path.resolve(process.argv[3]), path.resolve(process.argv[4])];
fs.mkdirSync(out, { recursive: true });
const SEEDS = [5, 11, 23], TABS = ["Economy", "Energy", "History"];
const VARIANTS = [["original", root, "&ch59=off"], ["R0", r0root, "&ch59=on"], ["R1", root, "&ch59=on"], ["A", root, "&ch59=on&ch59v=A"], ["B", root, "&ch59=on&ch59v=B"]];
const fix = (src, sd) => src.replace("sd:5", "sd:" + sd);
(async () => {
  const b = await chromium.launch(), rows = [];
  for (const [vn, vroot, q] of VARIANTS) for (const sd of SEEDS) for (const mode of ["dense", "sparse"]) for (const t of TABS) for (const [w, h, d] of SIZES) {
    const p = await open(b, vroot, w, h, d, "?look=dusk&theme=foundation" + q);
    await p.evaluate(s => (0, eval)("(function(){" + s + "})")(), fix(mode === "sparse" ? SPARSE : DENSE, sd)); await p.waitForTimeout(150);
    await p.evaluate(x => { tab = x; render(); }, t); await p.waitForTimeout(260); await p.mouse.move(w - 2, h - 2);
    const m = await p.evaluate(() => {
      const main = document.querySelector("#main-content"), bar = document.getElementById("bar"), barTop = bar ? bar.getBoundingClientRect().top : innerHeight, topBot = 57;
      const lead = main.querySelector("[data-ch59-lead]") || [...main.querySelectorAll(".c")].find(c => c.querySelector("svg.chart"));
      const chart = lead && lead.querySelector(".viz-chart, svg.chart"), cr = chart && chart.getBoundingClientRect();
      const ctrls = [...main.querySelectorAll("button,input,select,summary,a[href]")].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !e.hidden; });
      const inView = ctrls.filter(e => { const r = e.getBoundingClientRect(); return r.top >= topBot && r.bottom <= barTop; }).length;
      const clipped = ctrls.filter(e => { const r = e.getBoundingClientRect(); return r.top < barTop && r.bottom > barTop; }).length;
      const cards = [...main.querySelectorAll(".c,.kp,.kpis,.subnav")].filter(e => { const r = e.getBoundingClientRect(); return r.top < barTop && r.bottom > topBot; }).length;
      return { chartTop: cr ? Math.round(cr.top) : null, chartBottom: cr ? Math.round(cr.bottom) : null, barTop: Math.round(barTop), chartComplete: cr ? (cr.top >= topBot - 1 && cr.bottom <= barTop + 1) : null, controlsFullyInFirstView: inView, controlsClippedByBar: clipped, blocksTouchingFirstView: cards, w: main.scrollWidth - main.clientWidth };
    });
    rows.push({ variant: vn, seed: sd, mode, tab: t, size: w + "x" + h, ...m, errors: p.errs.length });
    if (sd === 5) { await p.screenshot({ path: path.join(out, `${vn}-${mode}-${t}-${w}x${h}.jpg`), type: "jpeg", quality: 72 }); }
    await p.context().close();
  }
  fs.writeFileSync(path.join(out, "r2-measurements.json"), JSON.stringify(rows, null, 1));
  const agg = {};
  for (const r of rows) { const k = r.variant + "|" + r.tab; (agg[k] = agg[k] || []).push(r); }
  for (const [k, v] of Object.entries(agg)) { const cc = v.filter(x => x.chartComplete !== null); console.log(k.padEnd(18), "chart complete", cc.length ? cc.filter(x => x.chartComplete).length + "/" + cc.length : "n/a", "| @1440:", v.filter(x => x.size === "1440x900" && x.chartComplete !== null).map(x => x.chartComplete ? "Y" : "N").join(""), "| ctrls in view", (v.reduce((a, x) => a + x.controlsFullyInFirstView, 0) / v.length).toFixed(1), "| clipped", v.reduce((a, x) => a + x.controlsClippedByBar, 0), "| errs", v.reduce((a, x) => a + x.errors, 0)); }
  await b.close();
})();
