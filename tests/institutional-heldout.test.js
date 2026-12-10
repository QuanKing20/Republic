"use strict";
// The held-out record must stay honest: the models did not generalise, the prompt did not change between them, and
// no result was tuned. A better run must be written as a new file, not by editing this one.
const test = require("node:test"), assert = require("node:assert");
const eight = require("../tools/qa/art-critic/evidence/qwen-heldout-8b.json");
const four = require("../tools/qa/art-critic/evidence/qwen-heldout-4b.json");

test("both models were asked the same frozen prompt on the same six held-out pairs", () => {
  assert.equal(eight.promptSha256, four.promptSha256);
  assert.equal(eight.summary.pairs, 6);
  assert.equal(four.summary.pairs, 6);
  assert.equal(eight.model, "qwen3-vl:8b-instruct");
  assert.equal(four.model, "qwen3-vl:4b-instruct");
  assert.match(eight.note, /Held-out images only/);
});

test("the recorded held-out result is the honest one, not the earlier 8/8", () => {
  assert.equal(eight.summary.expectationsMet, 1);
  assert.equal(four.summary.expectationsMet, 1);
  assert.equal(eight.summary.abstained, 0);
  assert.equal(four.summary.abstained, 0);
  assert.equal(eight.summary.consistentPairs, 3);
  assert.equal(four.summary.consistentPairs, 4);
});

test("no model abstained on the two ill-posed pairs and neither tied one screen at two widths", () => {
  for (const report of [eight, four]) {
    const illPosed = report.rows.filter(r => r.expected === "abstain");
    assert.equal(illPosed.length, 2);
    for (const r of illPosed) assert.notEqual(r.outcome, "abstained", r.pair);
    const widths = report.rows.find(r => r.pair === "president|president-1920");
    assert.notEqual(widths.outcome, "tie");
  }
});

test("the only pair both models get right is the real screen against the dashboard", () => {
  for (const report of [eight, four]) {
    const met = report.rows.filter(r => r.met).map(r => r.pair);
    assert.deepEqual(met, ["president|generic"]);
  }
});
