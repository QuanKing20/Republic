"use strict";
// The before/after pair spans a schema change. The shared projection must keep every field both revisions have and drop
// only the added conviction rate, so a matching hash means the same seeded game rather than the same file format.
const test = require("node:test"), assert = require("node:assert");
const { sharedState } = require("../tools/qa/courts-justice/state");

const base = () => ({
  q: 9,
  cs: [[1, "closed", "F"], [2, "inj", "S"]],
  sc: { F: [11, 12], S: [13] },
  vac: [{ lv: "F", i: 1, q: 0 }],
  jx: { O: { v: 509 }, rr: 0.57, h: [[509, 2816, 700, 40000, 0.98, 0.57, 2.3, 0.1, 44000]] }
});

test("the shared projection drops only the added conviction field", () => {
  const a = base(), b = base();
  b.jx.cf = 0.42;
  b.jx.h[0].push(42);
  assert.notEqual(JSON.stringify(a), JSON.stringify(b), "the full states really differ");
  assert.equal(JSON.stringify(sharedState(a)), JSON.stringify(sharedState(b)), "the shared projections match");
  assert.equal(sharedState(b).jx.h[0].length, 9, "history rows are cut to the base width");
  assert.equal("cf" in sharedState(b).jx, false, "the added rate is not in the shared projection");
  assert.deepEqual(sharedState(b).cs, b.cs, "the docket is kept");
  assert.deepEqual(sharedState(b).vac, b.vac, "the vacancy is kept");
});

test("the projection keeps a genuine state difference", () => {
  const a = base(), b = base();
  b.q = 10;
  assert.notEqual(JSON.stringify(sharedState(a)), JSON.stringify(sharedState(b)), "a different quarter is not equivalent");
  const c = base(); c.sc.F = [11];
  assert.notEqual(JSON.stringify(sharedState(a)), JSON.stringify(sharedState(c)), "a different bench is not equivalent");
});
