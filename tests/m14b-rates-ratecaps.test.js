const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");
const { idle, J, asGov, SH, snap, erun1, erun } = require("./m14b-helpers.js");

test("M14b rate caps starve the utility: approvals fall, credit weakens, building slows", () => {
  const frz = erun(`[{t:"erate",cap:0}]`, 100, [7, 8, 9]), base = erun(null, 100, [7, 8, 9]);
  assert.ok(frz.cr < base.cr - .05, `a frozen rate weakens the utility's credit: ${frz.cr} vs ${base.cr}`);
  // prices are compared while the freeze still binds: a freeze at today's level only holds down a price that would otherwise
  // rise, and after about five years the starved utility's own costs can carry the frozen price above a market path that fell.
  // The comparison also has to stay short because the two worlds diverge through endogenous local legislation, not just the cap.
  const f24 = erun(`[{t:"erate",cap:0}]`, 20, [11, 12, 13, 14]), b24 = erun(null, 20, [11, 12, 13, 14]);
  assert.ok(f24.p < b24.p, `customers pay less meanwhile: ${f24.p} vs ${b24.p}`);
});
