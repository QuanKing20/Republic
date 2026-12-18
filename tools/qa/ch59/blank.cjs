"use strict";
// Dead-zone metric: share of sample points (24 px grid) inside the main content area that are NOT covered by any card, tile,
// tab bar or heading. firstView = the visible first viewport; page = the whole main column. Usage: node blank.cjs <root> <out.json> <query> [sizeIdx,...]
const fs = require("fs"), path = require("path");
const { SIZES, chromium, open, game } = require("./common.cjs");
const [root, out, q, sz = "0,1,2,3"] = [path.resolve(process.argv[2]), process.argv[3], process.argv[4] || "", process.argv[5] || "0,1,2,3"];
const TABS = ["Justice", "Economy", "Energy", "History", "Stories", "Laws"];
(async () => {
  const b = await chromium.launch(), R = [];
  for (const si of sz.split(",").map(Number)) { const [w, h, d] = SIZES[si];
    for (const mode of ["dense", "sparse"]) for (const t of TABS) {
      const p = await open(b, root, w, h, d, "?look=dusk&theme=foundation" + q); await game(p, t, mode);
      const MEAS = () => { const m = document.querySelector("#main-content"), mr = m.getBoundingClientRect(), covers = ".c,.kp,.kpis,.subnav,.just-brief,.ch59-dateline,.doc,.story-command,header,.scene,.paper,.ch59-top,.economic-year,.ch59-papers,p,h2,h3,small,button,details,section.policy-portfolio";
        let n = 0, blank = 0; const y1 = Math.min(mr.bottom, innerHeight - 70); for (let y = Math.max(mr.top + 4, 60); y < y1; y += 24) for (let x = mr.left + 12; x < mr.right - 12; x += 24) { const e = document.elementFromPoint(x, y); n++; if (!e || e === m || !m.contains(e) || !e.closest(covers)) blank++; } return [n, blank, m.scrollHeight]; };
      const f = await p.evaluate(MEAS);
      await p.setViewportSize({ width: w, height: Math.min(f[2] + 140, 6000) }); await p.waitForTimeout(250);
      const a = await p.evaluate(MEAS);
      R.push({ mode, tab: t, size: w + "x" + h, firstViewBlankPct: +(100 * f[1] / f[0]).toFixed(1), pageBlankPct: +(100 * a[1] / a[0]).toFixed(1), mainHeight: a[2] });
      await p.context().close();
    }
  }
  fs.writeFileSync(out, JSON.stringify(R, null, 1));
  const by = {}; for (const x of R) { by[x.tab] = by[x.tab] || []; by[x.tab].push(x.pageBlankPct); }
  console.log(Object.entries(by).map(([k, v]) => k + " " + (v.reduce((a, c) => a + c, 0) / v.length).toFixed(1)).join(" | "));
  await b.close();
})();
