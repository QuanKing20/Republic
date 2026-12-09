"use strict";
// The differential audit is a measurement tool, so its tests check the two things a measurement can get wrong:
// the aggregation (a party gap must not be averaged away, a state must keep its own row) and determinism
// (the same seed must produce the same career, otherwise before/after comparisons are meaningless).
const test = require("node:test"), assert = require("node:assert");
const D = require("../tools/qa/lab/differential.js");

const run = (st, pt, share, won, lean, laws = 0) => ({ st, pt, first: { yr: 2030, share, won }, finalOff: won ? 0 : -1, laws, lean });

test("aggregation keeps state rows and the within-state party gap", () => {
  const a = D.analyse([
    run("CA", "D", 70, true, 29), run("CA", "R", 45, false, 29),
    run("WY", "D", 44, false, -43), run("WY", "R", 68, true, -43),
  ]);
  assert.equal(a.careers, 4);
  assert.equal(a.states.length, 2, "two states, not one pooled average");
  const ca = a.states.find(s => s.st === "CA"), wy = a.states.find(s => s.st === "WY");
  assert.equal(ca.gap, 25); assert.equal(wy.gap, -24);
  assert.equal(a.partyGap.mean, 0.5, "the opposite-signed gaps average to 0.5, not to a party win");
  assert.equal(a.byParty.D.winRate, 0.5); assert.equal(a.byParty.R.winRate, 0.5);
});

test("a party that wins everywhere is not hidden by the state split", () => {
  const a = D.analyse([run("CA", "D", 60, true, 29), run("WY", "D", 55, true, -43), run("TX", "D", 51, true, -5.6)]);
  assert.equal(a.byParty.D.winRate, 1);
  assert.equal(a.states.length, 3);
  assert.ok(a.spread.sd > 0, "the spread is reported");
});

test("a natural career is reproducible from its seed", () => {
  /* whether a given seed reaches a general election within 16 quarters depends on the whole world, so the first seed that does is used */
  let sd = 0, one = null; for (const c of [1, 2, 3, 4, 5, 6, 7, 8]) { one = D.career("VT", "D", c, 16); sd = c; if (one.first) break; }
  const two = D.career("VT", "D", sd, 16);
  assert.ok(one.first, "the career reached a general election");
  assert.ok(one.first.share > 0 && one.first.share <= 100, "share is a percentage");
  assert.deepEqual(
    { first: one.first, off: one.finalOff, laws: one.laws, errors: one.errors },
    { first: two.first, off: two.finalOff, laws: two.laws, errors: two.errors });
  assert.equal(one.errors, 0, "no unhandled exception in the measured career");
});

test("the world-only probe reports the state's own lean and winner", () => {
  const w = D.world("OH", 11, 8);
  assert.equal(w.st, "OH");
  assert.equal(typeof w.lean, "number");
  assert.ok(w.P, "a presidential election ran within 40 quarters");
  assert.ok(w.P.homeD > 0 && w.P.homeD <= 100, "the home-state Democratic share is a percentage");
  assert.ok(["D", "R"].includes(w.P.homeWin));
});
