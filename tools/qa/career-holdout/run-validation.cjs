"use strict";
// Run the strict gate against all eight immutable CAREER-PATH-1219 raw records and malformed copies.
// Writes docs/career-holdout/validation-results.json with explicit old-evidence hashes and results.
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const gate = require("./strict-gate.cjs");
const ROOT = path.resolve(__dirname, "..", "..", "..");
const OLD = path.join(ROOT, "docs", "career-path");
const NEW = path.join(ROOT, "docs", "career-holdout");
const PANEL = JSON.parse(fs.readFileSync(path.join(OLD, "panel.json"), "utf8"));
const OLD_TEST = path.join(ROOT, "tests", "career-path-harness.test.js");
const OLD_HARNESS = "tools/qa/career-path/career-path.cjs";
const shaText = s => crypto.createHash("sha256").update(s).digest("hex");
const lfShaFile = p => gate.shaFileLf(p);
const readJson = p => JSON.parse(fs.readFileSync(p, "utf8"));
const clone = o => JSON.parse(JSON.stringify(o));

function oldEvidenceSnapshot() {
  const files = {};
  const add = (key, rel) => {
    const abs = path.join(ROOT, rel);
    if (fs.existsSync(abs)) files[key] = { path: rel.replace(/\\/g, "/"), bytes: fs.statSync(abs).size, sha256_lf: lfShaFile(abs) };
  };
  add("panel", "docs/career-path/panel.json");
  add("summary_json", "docs/career-path/summary.json");
  add("summary_csv", "docs/career-path/summary.csv");
  add("receipts_json", "docs/career-path/receipts.json");
  add("screenshots_json", "docs/career-path/screenshots.json");
  add("replay_json", "docs/career-path/replay/replay.json");
  add("career_fix_hosted_json", "docs/career-path/career-fix-hosted.json");
  add("old_test", "tests/career-path-harness.test.js");
  add("old_harness", OLD_HARNESS);
  add("old_summarize", "tools/qa/career-path/summarize.cjs");
  add("old_replay", "tools/qa/career-path/replay.cjs");
  add("old_receipts", "tools/qa/career-path/receipts.cjs");
  for (const c of PANEL.cases) add("raw_" + c.id, "docs/career-path/raw/" + c.id + ".json");
  for (const f of fs.readdirSync(path.join(OLD, "raw")).filter(x => x.endsWith(".json")).sort()) {
    const rel = "docs/career-path/raw/" + f;
    if (!files["raw_" + f.replace(/\.json$/, "")]) add("raw_" + f.replace(/\.json$/, ""), rel);
  }
  return files;
}

function malformedControls(base) {
  const controls = [];
  const add = (name, kind, expected, mutate, opts) => {
    const raw = clone(base);
    mutate(raw);
    controls.push({ name, kind, expected, opts: opts || {}, raw });
  };
  add("null_usage", "budget", "invalid_usage", r => { r.campaignBudgetByQuarter[0].scheduledUsed = null; });
  add("negative_usage", "budget", "invalid_usage", r => { r.campaignBudgetByQuarter[0].scheduledUsed = -1; });
  add("fractional_usage", "budget", "invalid_usage", r => { r.campaignBudgetByQuarter[0].scheduledUsed = 1.5; });
  add("nan_usage", "budget", "invalid_usage", r => { r.campaignBudgetByQuarter[0].scheduledUsed = NaN; });
  add("string_usage", "budget", "invalid_usage", r => { r.campaignBudgetByQuarter[0].scheduledUsed = "1"; });
  add("null_paid_usage", "budget", "invalid_usage", r => { r.campaignBudgetByQuarter[0].paidBuysUsed = null; });
  add("duplicate_budget_row", "budget", "duplicate_quarter_key", r => { r.campaignBudgetByQuarter.push(clone(r.campaignBudgetByQuarter[0])); });
  add("duplicate_campaign_action_row", "budget", "duplicate_campaign_action_row", r => {
    const c = r.campaignActions.find(x => x.did && x.did.length);
    r.campaignActions.push(clone(c));
  });
  add("missing_active_row", "budget", "missing_active_row", r => {
    const i = r.campaignBudgetByQuarter.findIndex(x => x.did && x.did.length);
    r.campaignBudgetByQuarter.splice(i, 1);
  });
  add("missing_campaign_action_row", "budget", "missing_campaign_action_row", r => {
    const i = r.campaignActions.findIndex(x => x.did && x.did.length);
    r.campaignActions.splice(i, 1);
  });
  add("empty_inventory", "budget", "empty_inventory", r => {
    const q0 = r.initial.q;
    r.final = { ...r.final, q: q0 };
    r.quarters = [];
    r.actions = (r.actions || []).filter(a => !a.campaignKind);
    r.registrations = [];
    r.campaignBudgetByQuarter = [];
    r.campaignActions = [];
  });
  add("unknown_action", "budget", "unknown_action", r => {
    const row = r.campaignBudgetByQuarter.find(x => x.did && x.did.length);
    row.did = row.did.concat("mystery-action");
  });
  add("underreported_usage", "budget", "usage_count_mismatch", r => {
    const row = r.campaignBudgetByQuarter.find(x => x.scheduledUsed > 0);
    row.scheduledUsed -= 1;
  });
  add("overreported_usage", "budget", "usage_count_mismatch", r => {
    const row = r.campaignBudgetByQuarter.find(x => x.scheduledUsed > 0);
    row.scheduledUsed += 1;
  });
  add("overbudget_scheduled", "budget", "overbudget_scheduled", r => {
    const row = r.campaignBudgetByQuarter.find(x => x.scheduledUsed === 2);
    row.did = ["fundraise-campaign", "fundraise-campaign", "fundraise-campaign"];
    row.scheduledUsed = 3; row.paidBuysUsed = 0;
    const c = r.campaignActions.find(x => x.q === row.q);
    c.did = row.did.slice(); c.scheduledUsed = 3; c.paidBuysUsed = 0;
    r.actions.push({ q: row.q, label: "campaign: raise money", campaignKind: "fundraise-campaign", synthetic_control: true });
  });
  add("overbudget_paid", "budget", "overbudget_paid", r => {
    const row = r.campaignBudgetByQuarter.find(x => x.q === 1);
    row.did = ["mobilize-field", "mobilize-field", "mobilize-field"];
    row.scheduledUsed = 0; row.paidBuysUsed = 3;
    const c = r.campaignActions.find(x => x.q === row.q);
    c.did = row.did.slice(); c.scheduledUsed = 0; c.paidBuysUsed = 3;
    r.actions.push({ q: row.q, label: "campaign: mobilize field", campaignKind: "mobilize-field", synthetic_control: true });
  });
  add("action_trace_mismatch", "budget", "action_trace_mismatch", r => {
    const row = r.campaignBudgetByQuarter.find(x => x.did && x.did.length && x.did.includes("fundraise-campaign"));
    const i = r.actions.findIndex(a => a.q === row.q && a.campaignKind === "fundraise-campaign");
    r.actions.splice(i, 1);
  });
  add("zero_row_with_campaign_action", "budget", "unexpected_campaign_action_row", r => {
    const row = r.campaignBudgetByQuarter.find(x => x.did && x.did.length === 0);
    r.campaignActions.push({ q: row.q, camp: "seat", yr: 2028, scheduledUsed: 0, paidBuysUsed: 0, did: [] });
  });
  add("entry_mismatch", "provenance", "entry_mismatch", r => { r.artifact.entrySha256 = "0".repeat(64); });
  add("source_tree_mismatch", "provenance", "source_tree_mismatch", r => { r.artifact.srcTreeSha256 = "0".repeat(64); });
  add("source_file_mismatch", "provenance", "source_file_mismatch", r => { r.artifact.srcFiles[0].lfSha256 = "0".repeat(64); });
  add("harness_mismatch", "provenance", "harness_mismatch", r => { r.harness.sha256 = "0".repeat(64); });
  add("base_mismatch", "provenance", "base_mismatch", r => { r.artifact.baseCommit = "0".repeat(40); });
  return controls;
}

function run() {
  const baseId = "nc-d-9404-reasonable";
  const base = readJson(path.join(OLD, "raw", baseId + ".json"));
  const records = [];
  for (const c of PANEL.cases) {
    const rel = "docs/career-path/raw/" + c.id + ".json";
    const raw = readJson(path.join(ROOT, rel));
    const budget = gate.validateBudget(raw, { maxScheduled: PANEL.policies.common.max_campaign_slots_per_quarter, maxPaidBuys: PANEL.policies.common.max_paid_buys_per_quarter });
    const prov = gate.validateProvenance(raw, { root: ROOT, expectedBase: PANEL.base, harnessPath: OLD_HARNESS });
    records.push({
      id: c.id, path: rel, sha256_lf: lfShaFile(path.join(ROOT, rel)),
      expected: { budget: true, provenance: true },
      budget: { ok: budget.ok, errors: budget.errors, summary: budget.summary, inventory_quarters: budget.inventory ? budget.inventory.length : 0 },
      provenance: { ok: prov.ok, errors: prov.errors, summary: prov.summary }
    });
  }
  const controls = malformedControls(base).map(ctl => {
    const out = ctl.kind === "budget"
      ? gate.validateBudget(ctl.raw, { maxScheduled: PANEL.policies.common.max_campaign_slots_per_quarter, maxPaidBuys: PANEL.policies.common.max_paid_buys_per_quarter })
      : gate.validateProvenance(ctl.raw, { root: ROOT, expectedBase: PANEL.base, harnessPath: OLD_HARNESS });
    const codes = out.errors.map(e => e.code);
    return { name: ctl.name, kind: ctl.kind, expected_code: ctl.expected, rejected: !out.ok, observed_codes: codes, passed: out.ok === false && codes.includes(ctl.expected) };
  });
  const zeroRowPositive = (() => {
    const b = records.find(r => r.id === baseId);
    const raw = readJson(path.join(ROOT, "docs/career-path/raw", baseId + ".json"));
    const zeroRow = raw.campaignBudgetByQuarter.find(x => x.q === 15);
    const ok = !!(zeroRow && zeroRow.did.length === 0 && b.budget.ok && b.budget.summary.zero_action_rows.includes(15));
    return { name: "legitimate_zero_action_row_q15", row: zeroRow ? { q: zeroRow.q, did: zeroRow.did, scheduledUsed: zeroRow.scheduledUsed, paidBuysUsed: zeroRow.paidBuysUsed } : null, passed: ok };
  })();
  const allOriginalPass = records.every(r => r.budget.ok && r.provenance.ok);
  const allControlsPass = controls.every(c => c.passed) && zeroRowPositive.passed;
  const out = {
    schema: "republic-career-holdout-validation-results/1",
    mission: "CAREER-HOLDOUT-1219",
    assignment_comment: 7875124057,
    gate: { path: "tools/qa/career-holdout/strict-gate.cjs", sha256_lf: lfShaFile(path.join(ROOT, "tools/qa/career-holdout/strict-gate.cjs")), schema: gate.GATE_SCHEMA, tree_algorithm: gate.TREE_ALGORITHM },
    runner: { path: "tools/qa/career-holdout/run-validation.cjs", sha256_lf: lfShaFile(__filename) },
    legacy_panel: { path: "docs/career-path/panel.json", base: PANEL.base, sha256_lf: lfShaFile(path.join(OLD, "panel.json")) },
    old_evidence: oldEvidenceSnapshot(),
    original_records: records,
    malformed_controls: controls,
    positive_controls: [zeroRowPositive],
    totals: {
      original_records: records.length, original_records_passed: records.filter(r => r.budget.ok && r.provenance.ok).length,
      malformed_controls: controls.length, malformed_controls_rejected_as_expected: controls.filter(c => c.passed).length,
      positive_controls: 1, positive_controls_passed: zeroRowPositive.passed ? 1 : 0,
      all_original_pass: allOriginalPass, all_controls_pass: allControlsPass,
      total_budget_rows_validated: records.reduce((a, r) => a + (r.budget.summary ? r.budget.summary.rows : 0), 0)
    },
    expected_outcomes_note: "Original records are positive controls and must pass; every malformed copy must fail closed with its expected error code; the genuine zero-action row q15 must pass. No legacy file is changed."
  };
  return out;
}

function main() {
  const out = run();
  fs.mkdirSync(NEW, { recursive: true });
  const p = path.join(NEW, "validation-results.json");
  fs.writeFileSync(p, JSON.stringify(out, null, 2) + "\n");
  const ok = out.totals.all_original_pass && out.totals.all_controls_pass;
  console.log(JSON.stringify({ ok, path: "docs/career-holdout/validation-results.json", sha256_lf: lfShaFile(p), totals: out.totals, failures: out.original_records.filter(r => !(r.budget.ok && r.provenance.ok)).map(r => r.id).concat(out.malformed_controls.filter(c => !c.passed).map(c => c.name)) }, null, 2));
  if (!ok) process.exitCode = 1;
}
if (require.main === module) main();
module.exports = { run, oldEvidenceSnapshot, malformedControls, ROOT, OLD, NEW };
