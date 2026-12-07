"use strict";
// Labor productivity must keep compounding. A hard ceiling of 3x froze it after about 70 game years while wages and prices kept growing, and idle worlds then drifted into
// runaway debt (625% to 1,224% of GDP by quarter 800) and double-digit unemployment. Found by tools/sim-horizon.js (OH D 601, TX R 624, CA D 647, NE R 670).
// Source of the rate: BLS, nonfarm business labor productivity, 1948-2024, about 2.1% a year (output per hour, roughly 7.5-fold over 76 years).
const test = require("node:test"), assert = require("node:assert/strict"), { newGame } = require("./harness.js");
test("productivity grows past 3x instead of stopping there", () => {
  const g = newGame("OH", "D", 601); g.run("render=function(){}");
  g.run("for(const id in G.S)G.S[id].ec.prod=3");
  const before = g.run("G.S.OH.ec.prod");
  for (let i = 0; i < 8; i++) g.run("tick(1);G.inbox=[];if(G.en)G.en.seen=1");
  const after = g.run("G.S.OH.ec.prod");
  assert.ok(after > before * 1.01, `productivity at the old ceiling must keep rising: ${before} -> ${after}`);
  assert.ok(after < before * 1.05, "and at a sane rate (a few percent over two years)");
});
test("a world at quarter 600 is not in a debt spiral and keeps 2%-ish inflation", () => {
  const g = newGame("OH", "D", 601); g.run("render=function(){}");
  let infSum = 0, n = 0;
  for (let q = 1; q <= 600; q++) { g.run("tick(1);G.inbox=[];if(G.en)G.en.seen=1"); if (q > 500) { infSum += g.run("G.n.inf"); n++; } }
  const dpt = g.run("G.F.dpt"), inf = infSum / n;
  assert.ok(dpt < 260, `federal debt ${dpt.toFixed(0)}% of GDP at quarter 600 (limit 260)`);
  assert.ok(inf > 1 && inf < 4, `mean inflation over quarters 501-600 is ${inf.toFixed(2)}`);
});
