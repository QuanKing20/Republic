"use strict";
// Incumbents in NPC chamber races lose at a believable rate. Real benchmarks: state legislative incumbents lost 3.9% of general elections in 2022 (Ballotpedia),
// U.S. House incumbents were re-elected 94% of the time including primaries (OpenSecrets). The measured simulation rate was 1.5% before the calibration (docs/research/npc-electoral-calibration.md).
const test = require("node:test"), assert = require("node:assert/strict"), { newGame } = require("./harness.js");
test("NPC incumbents lose general elections at a realistic rate, neither never nor constantly", () => {
  let ran = 0, lost = 0, cycles = 0;
  for (const [st, pt, sd] of [["OH", "D", 501], ["TX", "R", 502], ["CA", "D", 503]]) {
    const g = newGame(st, pt, sd); g.run("render=function(){}");
    g.run(`globalThis.__W=[];{const o=chamberRace;chamberRace=function(ch,mood,ps,filt){const n=members(ch).filter(m=>!m.P&&(!filt||filt(m))).length,r=o.apply(this,arguments);if(ch=="USH"||ch=="SH")__W.push([n,r.ret,r.def]);return r}}`);
    for (let q = 0; q < 64; q++) g.run("tick(1);G.inbox=[];if(G.en)G.en.seen=1");
    for (const [n, ret, def] of JSON.parse(g.run("JSON.stringify(__W)"))) if (n > 20) { ran += n - ret; lost += def; cycles++; }
  }
  assert.ok(cycles >= 12, `enough election cycles measured (${cycles})`);
  const rate = 100 * lost / ran;
  assert.ok(rate >= 2.5 && rate <= 6.5, `incumbent defeat rate ${rate.toFixed(2)}% over ${cycles} cycles must be within 2.5–6.5%`);
});
