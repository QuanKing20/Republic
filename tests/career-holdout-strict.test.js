"use strict";
// CAREER-HOLDOUT-1219 strict gate controls: all eight legacy records pass; malformed copies fail closed.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path");
const { run } = require("../tools/qa/career-holdout/run-validation.cjs");

test("strict budget and provenance gate passes all eight original records and rejects every malformed control", () => {
  const out = run();
  assert.equal(out.totals.original_records, 8);
  assert.equal(out.totals.original_records_passed, 8);
  for (const r of out.original_records) {
    assert.equal(r.budget.ok, true, r.id + " budget " + JSON.stringify(r.budget.errors));
    assert.equal(r.provenance.ok, true, r.id + " provenance " + JSON.stringify(r.provenance.errors));
    assert.ok(r.budget.inventory_quarters > 0, r.id + " inventory");
    assert.equal(r.budget.summary.rows, r.budget.inventory_quarters, r.id + " row inventory parity");
  }
  const byName = Object.fromEntries(out.malformed_controls.map(c => [c.name, c]));
  for (const name of ["null_usage", "negative_usage", "fractional_usage", "nan_usage", "string_usage", "null_paid_usage", "duplicate_budget_row", "duplicate_campaign_action_row", "missing_active_row", "missing_campaign_action_row", "empty_inventory", "unknown_action", "underreported_usage", "overreported_usage", "overbudget_scheduled", "overbudget_paid", "action_trace_mismatch", "zero_row_with_campaign_action", "entry_mismatch", "source_tree_mismatch", "source_file_mismatch", "harness_mismatch", "base_mismatch"]) {
    assert.ok(byName[name], "control present " + name);
    assert.equal(byName[name].rejected, true, name + " rejected");
    assert.equal(byName[name].passed, true, name + " observed expected code " + JSON.stringify(byName[name].observed_codes));
  }
  assert.equal(out.positive_controls[0].passed, true, "genuine zero-action row accepted");
  assert.equal(out.positive_controls[0].row.q, 15);
  assert.deepEqual(out.positive_controls[0].row.did, []);
  assert.equal(out.totals.malformed_controls_rejected_as_expected, out.totals.malformed_controls);
  assert.equal(out.totals.all_controls_pass, true);
  assert.ok(out.old_evidence["raw_nc-d-9404-reasonable"].sha256_lf.length === 64);
  assert.equal(out.gate.tree_algorithm.includes("basename"), true);
  // The persisted result must match this recomputation on all pass/fail outcomes.
  const persisted = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "docs", "career-holdout", "validation-results.json"), "utf8"));
  assert.equal(persisted.totals.all_original_pass, out.totals.all_original_pass);
  assert.equal(persisted.totals.all_controls_pass, out.totals.all_controls_pass);
  assert.equal(persisted.totals.malformed_controls, out.totals.malformed_controls);
  assert.equal(persisted.old_evidence.panel.sha256_lf, out.old_evidence.panel.sha256_lf);
});
