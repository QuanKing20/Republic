const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");
const { idle, J, asGov, SH, snap, erun1, erun } = require("./m14b-helpers.js");

test("M14b thirty idle years stay finite and bounded: price, reserve, debt, jobs", () => {
  for (const [st, sd] of [["OH", 3], ["TX", 4], ["WV", 5]]) {
    const g = newGame(st, "D", sd); idle(g, 120);
    const r = J(g, `(()=>{const o={};for(const id in G.S){const s=G.S[id],E=s.en;o[id]=[E.p,E.rm,E.co2,E.H,E.aq,s.u,s.res,E.rb,E.bill,s.inv,E.p0]}return o})()`);
    for (const id in r) { assert.ok(r[id].every(Number.isFinite), id + " finite: " + r[id]); const [p, rm, , H, , u, , , , , p0] = r[id]; assert.ok(p / p0 > .75 && p / p0 < 1.45, id + " price drifts but stays near its start: " + p + " vs " + p0); assert.ok(rm > -.25 && rm < .6, id + " reserve " + rm); assert.ok(H < 400 && u < 25, id + " outages/unemployment " + H + "/" + u); }
    const debt = g.run("G.F.debt"), inf = g.run("G.macro?G.macro.inf:0"); assert.ok(Number.isFinite(debt) && debt < 4e5 && Math.abs(inf) < 12, "no runaway debt or inflation: " + debt + " " + inf);
  }
});

test("M14b rate caps starve the utility: approvals fall, credit weakens, building slows", () => {
  const frz = erun(`[{t:"erate",cap:0}]`, 100, [7, 8, 9]), base = erun(null, 100, [7, 8, 9]);
  assert.ok(frz.cr < base.cr - .05, `a frozen rate weakens the utility's credit: ${frz.cr} vs ${base.cr}`);
  // prices are compared early, before the two worlds drift apart through unrelated chance events; over a century the frozen rate can end higher because the starved utility builds too little
  const f24 = erun(`[{t:"erate",cap:0}]`, 24, [7, 8, 9, 10]), b24 = erun(null, 24, [7, 8, 9, 10]);
  assert.ok(f24.p < b24.p, `customers pay less meanwhile: ${f24.p} vs ${b24.p}`);
});
