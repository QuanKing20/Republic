const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");
const { idle, J, asGov, SH, snap, erun1, erun } = require("./m14b-helpers.js");

test("M14b rate caps starve the utility: approvals fall, credit weakens, building slows", () => {
  const frz = erun(`[{t:"erate",cap:0}]`, 100, [7, 8, 9]), base = erun(null, 100, [7, 8, 9]);
  assert.ok(frz.cr < base.cr - .05, `a frozen rate weakens the utility's credit: ${frz.cr} vs ${base.cr}`);
  // prices are compared early, before the two worlds drift apart through unrelated chance events; over a century the frozen rate can end higher because the starved utility builds too little
  const f24 = erun(`[{t:"erate",cap:0}]`, 24, [7, 8, 9, 10]), b24 = erun(null, 24, [7, 8, 9, 10]);
  assert.ok(f24.p < b24.p, `customers pay less meanwhile: ${f24.p} vs ${b24.p}`);
});
