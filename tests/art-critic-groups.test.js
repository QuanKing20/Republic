"use strict";
// Comparison-group benchmark integrity: relation taxonomy, group outcomes, leakage and reversal bookkeeping.
const test = require("node:test"), assert = require("node:assert/strict");
const g = require("../tools/qa/art-critic/comparison-group");

const REV = "6416e5377d484c7004c107e5ffe548ed245706b7";
const hash = n => require("node:crypto").createHash("sha256").update(String(n)).digest("hex");
const view = (id, o = {}) => ({ id, screen: "Economy", variant: "clean", width: 1440, imageHash: hash(id),
  decision: "accept", expect: "accept", revision: REV, partition: "holdout", ...o });

test("relation taxonomy names the comparison", () => {
  assert.equal(g.relationOf({ screen: "Courts", variant: "focal", width: 1440 }, { screen: "Courts", variant: "focal", width: 1440 }), "identical");
  assert.equal(g.relationOf({ screen: "Courts", variant: "focal", width: 1440 }, { screen: "Courts", variant: "focal", width: 1920 }), "same-design-other-width");
  assert.equal(g.relationOf({ screen: "Courts", variant: "focal" }, { screen: "Courts", variant: "focal-repaired" }), "same-institution-other-state");
  assert.equal(g.relationOf({ screen: "Courts" }, { screen: "Economy" }), "other-institution");
  assert.equal(g.relationOf({}, { screen: "Economy" }), "unknown");
});

test("two institutions have no winner to choose", () => {
  assert.deepEqual(g.relationPolicy("other-institution").allowed, ["abstain"]);
  assert.deepEqual(g.relationPolicy("identical").allowed, ["tie", "abstain"]);
  assert.equal(g.relationPolicy("same-institution-other-state").winnerMeaningful, true);
});

test("not-accept is a range, not one decision", () => {
  assert.equal(g.meetsExpectation("revise", "not-accept", null), true);
  assert.equal(g.meetsExpectation("accept", "not-accept", null), false);
  assert.equal(g.meetsExpectation("accept", "equal", "accept"), true);
  assert.equal(g.meetsExpectation("accept", "equal", "revise"), false);
});

test("every view must meet its expectation", () => {
  const r = g.reviewGroups(REV, [{ id: "g1", family: "defect", partition: "holdout", relation: "same-institution-other-state",
    views: [view("a", { expect: "accept" }), view("b", { variant: "clip", decision: "revise", expect: "not-accept" })] }]);
  assert.equal(r.status, "measured");
  assert.equal(r.groups[0].outcome, "correct");
  assert.equal(r.summary.correct, 1);
});

test("one wrong related view fails the group", () => {
  const r = g.reviewGroups(REV, [{ id: "g1", family: "defect", partition: "holdout",
    views: [view("a"), view("b", { variant: "clip", decision: "accept", expect: "not-accept" })] }]);
  assert.equal(r.groups[0].outcome, "incorrect");
  assert.deepEqual(r.groups[0].violated, ["b"]);
  assert.equal(r.summary.zeroFailureUpper95, null);
});

test("an abstaining view is counted apart from a wrong one", () => {
  const r = g.reviewGroups(REV, [{ id: "g1", family: "defect", partition: "holdout",
    views: [view("a"), view("b", { variant: "clip", decision: "abstain", expect: "not-accept" })] }]);
  assert.equal(r.groups[0].outcome, "abstain");
  assert.equal(r.summary.abstain, 1);
  assert.equal(r.summary.incorrect, 0);
});

test("stale revision, duplicate id and partition leakage are invalid", () => {
  const stale = g.reviewGroups(REV, [{ id: "g1", family: "defect", partition: "holdout",
    views: [view("a"), view("b", { revision: "0".repeat(40) })] }]);
  assert.equal(stale.status, "invalid");
  const dup = g.reviewGroups(REV, [{ id: "g1", family: "defect", partition: "holdout", views: [view("a"), view("a")] }]);
  assert.equal(dup.status, "invalid");
  const leak = g.reviewGroups(REV, [
    { id: "g1", family: "defect", partition: "holdout", views: [view("a"), view("b", { imageHash: hash("aa") })] },
    { id: "g2", family: "defect", partition: "development",
      views: [view("c", { partition: "development", imageHash: hash("aa") }), view("d", { partition: "development", imageHash: hash("bb") })] },
  ]);
  assert.equal(leak.status, "invalid");
  assert.ok(leak.errors.some(e => /both partitions/.test(e)));
});

test("a mutation must show its own failure mode", () => {
  assert.equal(g.mutationCheck("clip", { clipped: [] }).ok, false);
  assert.equal(g.mutationCheck("clip", { clipped: [{}, {}] }).ok, true);
  assert.equal(g.mutationCheck("flat", { headingSize: 15, bodySize: 13 }).ok, true);
  assert.equal(g.mutationCheck("flat", { headingSize: 36, bodySize: 12.5 }).ok, false);
  assert.equal(g.mutationCheck("generic", { genericScore: 0.7 }).ok, true);
  assert.equal(g.mutationCheck("repeat", { maxRepeat: 1 }).ok, false);
  assert.equal(g.mutationCheck("clean", {}).applicable, false);
  const r = g.reviewGroups(REV, [{ id: "g1", family: "defect", partition: "holdout", views: [view("a"), view("b", { imageHash: hash("b") })] }],
    { evidenceErrors: [{ id: "b", message: "mutation not applied: b" }] });
  assert.equal(r.status, "invalid");
});

test("the same image counted in two groups is reported", () => {
  const same = hash("shared");
  const r = g.reviewGroups(REV, [
    { id: "g1", family: "defect", partition: "holdout", views: [view("a", { imageHash: same }), view("b")] },
    { id: "g2", family: "comparison", partition: "holdout", views: [view("c", { imageHash: same }), view("d", { imageHash: hash("d") })] },
  ]);
  assert.ok(r.warnings.some(w => /same image used by several groups/.test(w)));
});

test("every batch spec is internally consistent", () => {
  const { BATCHES } = require("../tools/qa/art-critic/heldout-specs");
  for (const [n, spec] of Object.entries(BATCHES)) {
    const ids = new Set();
    for (const g of spec.groups) {
      assert.ok(!ids.has(g.id), "duplicate group id in batch " + n + ": " + g.id);
      ids.add(g.id);
      assert.equal(g.views.length, 2, "two views per group: " + g.id);
      for (const v of g.views) assert.ok(spec.captures[v.c], "missing capture " + v.c + " in batch " + n);
    }
    for (const c of Object.keys(spec.captures))
      assert.ok(spec.groups.some(g => g.views.some(v => v.c === c)), "unused capture " + c + " in batch " + n);
  }
});

test("a design in two partitions is reported, not hidden", () => {
  const r = g.reviewGroups(REV, [
    { id: "g1", family: "defect", partition: "holdout", views: [view("a"), view("b", { imageHash: hash("x") })] },
    { id: "g2", family: "defect", partition: "development",
      views: [view("c", { partition: "development", imageHash: hash("y") }), view("d", { partition: "development", imageHash: hash("z") })] },
  ]);
  assert.ok(r.warnings.some(w => /design in two partitions/.test(w)));
});

test("eight clean holdout groups do not imply certainty", () => {
  const groups = Array.from({ length: 8 }, (_, i) => ({ id: "g" + i, family: "defect", partition: "holdout",
    views: [view("a" + i, { imageHash: hash("a" + i) }), view("b" + i, { imageHash: hash("b" + i) })] }));
  const r = g.reviewGroups(REV, groups);
  assert.ok(r.summary.zeroFailureUpper95 > 0.31 && r.summary.zeroFailureUpper95 < 0.32);
});

test("a claimed variant that changed nothing is a defect in the evidence", () => {
  const same = hash("n");
  const r = g.reviewGroups(REV, [{ id: "g1", family: "defect", partition: "development", relation: "same-institution-other-state",
    views: [view("a", { imageHash: same }), view("b", { variant: "repeat", imageHash: same, decision: "accept", expect: "not-accept" })] }]);
  assert.equal(r.status, "invalid");
  assert.ok(r.errors.some(e => /no visible change/.test(e)));
  const identical = g.reviewGroups(REV, [{ id: "g2", family: "identity", partition: "holdout", relation: "identical",
    views: [view("c", { imageHash: same }), view("d", { imageHash: same, expect: "equal" })] }]);
  assert.equal(identical.status, "measured");
});

test("a threshold margin is normalised", () => {
  assert.equal(g.marginOf(9, ">= 4.5:1"), 1);
  assert.equal(Math.round(g.marginOf(0.96, "0.35-8 chars / 1000px2") * 100) / 100, 0.88);
  assert.equal(g.marginOf(3, ">= 3 component types"), 0);
  assert.equal(g.marginOf(0, "0 clipped regions"), 1);
  assert.equal(g.marginOf(null, ">= 1"), null);
});

test("a relation answer must declare a real relation when asked", () => {
  const text = '{"relation":"other-institution","winner":"A","confidence":0.8,"reasons":["both look fine"]}';
  const plain = g.parseRelationAnswer(text);
  assert.equal(plain.ok, true);
  const asked = g.parseRelationAnswer(text, { requireRelation: true });
  assert.equal(asked.ok, true);
  assert.equal(asked.policyViolation, true);
  assert.equal(g.parseRelationAnswer('{"winner":"A","confidence":0.8,"reasons":[]}', { requireRelation: true }).ok, false);
  assert.equal(g.parseRelationAnswer('{"relation":"identical","winner":"tie","confidence":0.9,"reasons":[]}', { requireRelation: true }).policyViolation, false);
});

test("a comparison must survive the reversal", () => {
  const runs = [{ order: ["econ", "energy"], answer: { ok: true, winner: "a" } },
    { order: ["energy", "econ"], answer: { ok: true, winner: "a" } }];
  const r = g.reviewComparisons(REV, [{ id: "p1", family: "comparison", relation: "other-institution", expected: "abstain", runs }]);
  assert.equal(r.pairs[0].consistent, false);
  assert.equal(r.pairs[0].met, false);
  assert.equal(r.pairs[0].policyViolations, 2);
  const ok = g.reviewComparisons(REV, [{ id: "p2", family: "defect", relation: "same-institution-other-state", expected: "clean",
    runs: [{ order: ["clean", "clip"], answer: { ok: true, winner: "a" } }, { order: ["clip", "clean"], answer: { ok: true, winner: "b" } }] }]);
  assert.equal(ok.pairs[0].consistent, true);
  assert.equal(ok.pairs[0].met, true);
});
