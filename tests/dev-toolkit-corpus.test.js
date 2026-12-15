"use strict";
// The real-defect corpus: each case names the revision that had the defect and its fix, reproduces a stable signature
// there (proven by historical-repro.js) and is clean on the current tree. This test checks provenance and the clean side
// on every run; the old-revision side is the bounded, separate corpus run.
const test = require("node:test"), assert = require("node:assert/strict"), path = require("node:path");
const { scenarios } = require("../tools/dev/replay/scenarios");
const { runSequence } = require("../tools/dev/replay");

const ROOT = path.resolve(__dirname, "..");
const real = scenarios.filter(s => s.class === "historical" && s.history && s.history.defect);

test("the corpus has at least five real defects, each naming its defect and fix revision", () => {
  assert.ok(real.length >= 5, `real cases: ${real.length}`);
  for (const s of real) {
    assert.ok(s.history.defect, `${s.id} names the defect revision`);
    assert.ok(s.history.fixed, `${s.id} names the fix revision`);
    assert.ok(s.steps.length >= 1 && s.expect, `${s.id} has a sequence and an oracle`);
    assert.match(s.expect, /SIG:|null/, `${s.id} returns a signature or null`);
  }
  const ids = scenarios.map(s => s.id);
  assert.equal(new Set(ids).size, ids.length, "scenario ids are unique");
});

test("every scenario is clean on the current tree, including the twelve-quarter case", () => {
  // On the phase-2 lineage the twelve-quarter fix lived on another lane, so that case named a control commit instead of
  // HEAD. This integrated checkout carries the fix (#246), so every case must now run clean here; a control field would
  // mean a case is being skipped on this tree, so it is an error rather than a tolerated exception.
  const elsewhere = scenarios.filter(x => x.history && x.history.control);
  assert.deepEqual(elsewhere.map(x => x.id), [], "no case needs another checkout: every fix is in this tree");
  for (const s of scenarios.filter(x => x.class !== "synthetic")) {
    const r = runSequence(s, { root: ROOT });
    assert.equal(r.signature, null, `${s.id}: ${r.signature}`);
    assert.equal(r.missing.length, 0, `${s.id} boots from a complete index.html`);
  }
});

test("the synthetic crash stays separate from the real-defect rate", () => {
  const synthetic = scenarios.filter(s => s.class === "synthetic");
  assert.equal(synthetic.length, 1);
  assert.equal(synthetic[0].history.defect, null, "a fault injection is not counted as a real defect");
  const r = runSequence(synthetic[0], { root: ROOT });
  assert.match(r.signature, /^ERR:Error:injected budget failure/, "the crash path still produces a stable error signature");
});
