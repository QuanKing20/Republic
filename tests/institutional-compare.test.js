"use strict";
// Reversed-order comparisons for the family pilot: the same image must win in both orders, "abstain" is preserved,
// and the stored model evidence must agree with what its own calls produce.
const test = require("node:test"), assert = require("node:assert");
const { parseFamilyAnswer, identityWinner, summarizeFamily } = require("../tools/qa/art-critic/institutional-compare");
const qwen4b = require("../tools/qa/art-critic/evidence/qwen-institutional-4b.json");
const qwen8b = require("../tools/qa/art-critic/evidence/qwen-institutional-8b.json");

const ok = (winner, confidence, reasons) => ({ ok: true, winner, confidence, reasons: reasons || [] });

test("a family answer is parsed strictly and malformed output is not repaired", () => {
  assert.deepEqual(parseFamilyAnswer('```json\n{"winner":"B","confidence":0.72,"reasons":["own record"]}\n```'),
    { ok: true, winner: "b", confidence: 0.72, reasons: ["own record"] });
  assert.equal(parseFamilyAnswer('{"winner":"C","confidence":0.5}').ok, false);
  assert.equal(parseFamilyAnswer('{"winner":"A","confidence":1.4}').ok, false);
  assert.equal(parseFamilyAnswer('{"winner":"A"}').ok, false);
  assert.equal(parseFamilyAnswer("no json here").ok, false);
  assert.equal(parseFamilyAnswer('{"winner":"abstain","confidence":0.2}').ok, true);
});

test("an answer names the image, not the position", () => {
  assert.equal(identityWinner("actual", "generic", "a"), "actual");
  assert.equal(identityWinner("actual", "generic", "b"), "generic");
  assert.equal(identityWinner("actual", "generic", "tie"), "tie");
  assert.equal(identityWinner("actual", "generic", "abstain"), "abstain");
});

test("a consistent pair keeps its identity and a position flip is inconsistent", () => {
  const consistent = summarizeFamily([
    { pair: "actual|generic", family: "Courts", expected: "actual", order: ["actual", "generic"], answer: ok("a", 0.9) },
    { pair: "actual|generic", family: "Courts", expected: "actual", order: ["generic", "actual"], answer: ok("b", 0.8) },
  ]);
  assert.equal(consistent.consistentPairs, 1);
  assert.equal(consistent.actualCorrectPairs, 1);
  assert.equal(consistent.positionBias, 0.5);

  const flipped = summarizeFamily([
    { pair: "actual|generic", family: "Courts", expected: "actual", order: ["actual", "generic"], answer: ok("a", 0.9) },
    { pair: "actual|generic", family: "Courts", expected: "actual", order: ["generic", "actual"], answer: ok("a", 0.8) },
  ]);
  assert.equal(flipped.consistentPairs, 0);
  assert.equal(flipped.inconsistentPairs, 1);
  assert.equal(flipped.pairs[0].identity, null);
  assert.equal(flipped.badWinnerPairs, 1);
});

test("abstentions and invalid answers stay abstentions and never become a winner", () => {
  const s = summarizeFamily([
    { pair: "actual|generic", family: "News", expected: "actual", order: ["actual", "generic"], answer: ok("abstain", 0.3) },
    { pair: "actual|generic", family: "News", expected: "actual", order: ["generic", "actual"], answer: { ok: false, error: "invalid JSON" } },
  ]);
  assert.equal(s.abstained, 2);
  assert.equal(s.answered, 0);
  assert.equal(s.pairs[0].consistent, null);
  assert.equal(s.positionBias, null);
});

test("the recorded 4B evidence agrees with its own calls and keeps its reversal failure", () => {
  assert.equal(qwen4b.model, "qwen3-vl:4b-instruct");
  const recomputed = summarizeFamily(qwen4b.calls);
  assert.deepEqual(recomputed, qwen4b.summary);
  assert.equal(qwen4b.calls.length, 16);
  assert.equal(qwen4b.summary.consistentPairs, 6);
  assert.equal(qwen4b.summary.actualCorrectPairs, 6);
  const broken = qwen4b.summary.pairs.filter(p => p.consistent === false);
  assert.equal(broken.length, 1);
  assert.equal(broken[0].pair, "Legislature|actual|l-lookalike");
  assert.equal(broken[0].identity, null);
});

test("the recorded 8B evidence agrees with its own calls and survives every reversal", () => {
  assert.equal(qwen8b.model, "qwen3-vl:8b-instruct");
  assert.deepEqual(summarizeFamily(qwen8b.calls), qwen8b.summary);
  assert.equal(qwen8b.calls.length, 16);
  assert.equal(qwen8b.summary.consistentPairs, 8);
  assert.equal(qwen8b.summary.badWinnerPairs, 0);
  const control = qwen8b.summary.pairs.find(p => p.pair === "identical-control");
  assert.equal(control.identity, "tie");
});
