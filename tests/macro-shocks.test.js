"use strict";
// Calibration of the national model's shocks (docs/research/macro-shocks-calibration.md):
// (1) an energy or supply-chain shock lifts inflation by a believable amount while output falls and unemployment rises (stagflation); before, 0.2 points;
// (2) recessions occur at about the historical frequency (quarters of falling real output: about 13% of quarters since 1948; the simulation had 7%).
const test = require("node:test"), assert = require("node:assert/strict"), { newGame } = require("./harness.js");
const tick = (g, n) => { for (let i = 0; i < n; i++) g.run("tick(1);G.inbox=[];if(G.en)G.en.seen=1"); };
test("a supply shock raises inflation 0.9–2.5 points at its peak, lowers output and raises unemployment (matched worlds with and without the shock)", () => {
  const peaks = [], dus = [], dys = [];
  for (const [st, sd] of [["OH", 31], ["TX", 32], ["CA", 33]]) {
    const run = shock => { const g = newGame(st, "D", sd); g.run("render=function(){}"); tick(g, 12); if (shock) g.run(`G.n.sk+=${shock}`); const s = []; for (let q = 0; q < 10; q++) { tick(g, 1); s.push(g.run("({u:G.n.u,y:G.n.rgdp,inf:G.n.inf})")); } return s; };
    const a = run(0), b = run(2.4);
    peaks.push(Math.max(...b.map((x, i) => x.inf - a[i].inf))); dus.push(Math.max(...b.map((x, i) => x.u - a[i].u))); dys.push(Math.min(...b.map((x, i) => (x.y / a[i].y - 1) * 100)));
  }
  const m = x => x.reduce((p, c) => p + c, 0) / x.length;
  assert.ok(m(peaks) >= 0.9 && m(peaks) <= 2.5, `peak inflation response ${m(peaks).toFixed(2)} points (${peaks.map(x => x.toFixed(2))})`);
  assert.ok(m(dus) >= 0.8, `unemployment rises with the shock: +${m(dus).toFixed(2)} points`);
  assert.ok(m(dys) <= -1, `real output falls: ${m(dys).toFixed(2)}%`);
});
// Sample size: the share of falling quarters differs a lot between single 26-year careers (5% to 30% on these seeds, standard deviation about 8 points), so three careers
// made this check depend on which seeds an unrelated change (a different retirement draw) happened to land on. Eight careers put the standard error near 3 points; the range
// is kept around the historical 13% with that error allowed for.
test("quarters of falling real output are 8–19% of quarters over eight 28-year careers (history about 13%)", () => {
  let neg = 0, tot = 0;
  for (const [st, pt, sd] of [["OH", "D", 611], ["TX", "R", 612], ["CA", "D", 613], ["NY", "R", 614], ["FL", "D", 615], ["WA", "R", 616], ["GA", "D", 617], ["MI", "R", 618]]) {
    const g = newGame(st, pt, sd); g.run("render=function(){}");
    for (let q = 0; q < 112; q++) { tick(g, 1); if (q >= 8) { tot++; if (g.run("G.n.gg") < 0) neg++; } }
  }
  const share = 100 * neg / tot;
  assert.ok(share >= 8 && share <= 19, `share of quarters with falling output ${share.toFixed(1)}% (${neg} of ${tot})`);
});
