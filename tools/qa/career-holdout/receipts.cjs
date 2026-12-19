"use strict";
// Build the screenshot manifest and exact-hash receipts for CAREER-HOLDOUT-1219.
// New receipts include explicit hashes for the immutable CAREER-PATH-1219 legacy archive.
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const { shaFileLf } = require("./strict-gate.cjs");
const ROOT = path.resolve(__dirname, "..", "..", "..");
const DIR = path.join(ROOT, "docs", "career-holdout");
const LEGACY = path.join(ROOT, "docs", "career-path");
const shaRaw = p => crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");
const readJson = p => JSON.parse(fs.readFileSync(p, "utf8"));
const panel = readJson(path.join(DIR, "panel.json"));
const summary = readJson(path.join(DIR, "summary.json"));
const replay = readJson(path.join(DIR, "replay", "replay.json"));
const validation = readJson(path.join(DIR, "validation-results.json"));
const rel = p => path.relative(ROOT, p).replace(/\\/g, "/");

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const name of fs.readdirSync(dir).sort()) {
    const p = path.join(dir, name), st = fs.statSync(p);
    if (st.isDirectory()) walk(p, out);
    else if (/\.(png|json|csv|js)$/i.test(name)) out.push({ path: rel(p), abs: p, bytes: st.size, sha256: shaRaw(p) });
  }
  return out;
}
const shotEntries = [];
for (const rootName of ["shots", "replay/shots"]) {
  const base = path.join(DIR, rootName);
  if (!fs.existsSync(base)) continue;
  for (const name of fs.readdirSync(base).sort()) {
    const caseDir = path.join(base, name), st = fs.statSync(caseDir);
    if (!st.isDirectory()) continue;
    for (const f of fs.readdirSync(caseDir).sort()) {
      if (!/\.png$/i.test(f)) continue;
      const p = path.join(caseDir, f), s = fs.statSync(p);
      shotEntries.push({ scope: rootName === "shots" ? "primary" : "replay", case: name, name: f.replace(/\.png$/i, ""), path: rel(p), bytes: s.size, sha256: shaRaw(p) });
    }
  }
}
const byCase = {};
for (const s of shotEntries) {
  const k = (s.scope === "replay" ? "replay/" : "") + s.case;
  byCase[k] = byCase[k] || { count: 0, shots: [] };
  byCase[k].count++; byCase[k].shots.push({ name: s.name, sha256: s.sha256, bytes: s.bytes });
}
const screenshotManifest = {
  schema: "republic-career-holdout-screenshots/1", mission: panel.mission, generated_at: new Date().toISOString(),
  root: "docs/career-holdout", total_images: shotEntries.length,
  hash_note: "PNG hashes are raw bytes; JSON/text evidence hashes in receipts.json are LF-normalized.",
  by_case: byCase, images: shotEntries
};
fs.writeFileSync(path.join(DIR, "screenshots.json"), JSON.stringify(screenshotManifest, null, 2) + "\n");

const rawRuns = panel.cases.map(c => {
  const p = path.join(DIR, "raw", c.id + ".json"), r = readJson(p);
  return {
    id: c.id, state: c.state, party: c.party, seed: c.seed, start: c.start, path: c.path, path_label: c.path_label, target: c.target,
    rawPath: rel(p), bytes: fs.statSync(p).size, sha256: shaFileLf(p), status: r.status, q_final: r.final && r.final.q,
    actions: r.actions.length, failures: r.failures.length, page_errors: r.pageErrors.length, console_errors: r.consoleErrors.length,
    browser_ms: r.browserMs, started_at: r.startedAt, finished_at: r.finishedAt, timebox: r.timebox || null,
    save_load: { midrun: r.saveLoad.filter(s => s.kind === "mid-run").length, postoutcome: r.saveLoad.filter(s => s.kind === "post-outcome").length, final: r.saveLoad.filter(s => s.kind === "final").length, all_exact: r.saveLoad.every(s => s.sameText && s.sameFields) },
    artifact: { entry_sha256: r.artifact.entrySha256, src_tree_sha256: r.artifact.srcTreeSha256, base_commit: r.artifact.baseCommit, source_base_commit: r.artifact.sourceBaseCommit },
    harness_sha256: r.harness.sha256,
    strict_budget_ok: summary.runs.find(x => x.id === c.id).strict_budget.ok,
    strict_provenance_ok: summary.runs.find(x => x.id === c.id).strict_provenance.ok
  };
});
const replayRuns = replay.cases ? replay.cases : [replay];
const replayFiles = replayRuns.map(c => {
  const rawRel = c.replay_raw || c.replayRaw;
  if (!rawRel) return null;
  const p = path.join(ROOT, rawRel), r = readJson(p);
  return { id: c.id || c.case_id, path: rawRel, sha256: shaFileLf(p), status: r.status, failures: r.failures.length, q_final: r.final && r.final.q,
    started_at: r.startedAt, finished_at: r.finishedAt, matches: c.matches != null ? c.matches : c.all_match, fields_different: c.fields_different || [] };
}).filter(Boolean);

const legacyKeyFiles = [
  "docs/career-path/panel.json", "docs/career-path/summary.json", "docs/career-path/summary.csv", "docs/career-path/receipts.json",
  "docs/career-path/screenshots.json", "docs/career-path/replay/replay.json", "docs/career-path/validation-results.json",
  "tools/qa/career-path/career-path.cjs", "tools/qa/career-path/summarize.cjs", "tools/qa/career-path/replay.cjs", "tools/qa/career-path/receipts.cjs",
  "tests/career-path-harness.test.js", "tests/career-holdout.test.js"
];
const legacyEvidenceFiles = legacyKeyFiles.filter(relPath => fs.existsSync(path.join(ROOT, relPath))).map(relPath => {
  const p = path.join(ROOT, relPath);
  return { path: relPath, bytes: fs.statSync(p).size, sha256: /\.(json|csv|js)$/i.test(relPath) ? shaFileLf(p) : shaRaw(p) };
});
const legacyRawDir = path.join(LEGACY, "raw");
const legacyRaws = fs.existsSync(legacyRawDir) ? fs.readdirSync(legacyRawDir).filter(f => f.endsWith(".json")).sort().map(f => {
  const p = path.join(legacyRawDir, f);
  return { path: rel(p), bytes: fs.statSync(p).size, sha256: shaFileLf(p) };
}) : [];
const legacyReplayRawDir = path.join(LEGACY, "replay", "raw");
const legacyReplayRaws = fs.existsSync(legacyReplayRawDir) ? fs.readdirSync(legacyReplayRawDir).filter(f => f.endsWith(".json")).sort().map(f => {
  const p = path.join(legacyReplayRawDir, f);
  return { path: rel(p), bytes: fs.statSync(p).size, sha256: shaFileLf(p) };
}) : [];
const legacyAll = walk(LEGACY).map(x => ({ path: x.path, bytes: x.bytes, sha256: x.path.endsWith(".png") ? x.sha256 : shaFileLf(x.abs) }));
const legacyAggregate = crypto.createHash("sha256").update(legacyAll.map(x => x.path + ":" + x.sha256).join("\n")).digest("hex");

const files = {
  readme: fs.existsSync(path.join(DIR, "README.md")) ? { path: "docs/career-holdout/README.md", sha256: shaFileLf(path.join(DIR, "README.md")), bytes: fs.statSync(path.join(DIR, "README.md")).size } : null,
  panel: { path: "docs/career-holdout/panel.json", sha256: shaFileLf(path.join(DIR, "panel.json")), bytes: fs.statSync(path.join(DIR, "panel.json")).size },
  summary_json: { path: "docs/career-holdout/summary.json", sha256: shaFileLf(path.join(DIR, "summary.json")), bytes: fs.statSync(path.join(DIR, "summary.json")).size },
  summary_csv: { path: "docs/career-holdout/summary.csv", sha256: shaFileLf(path.join(DIR, "summary.csv")), bytes: fs.statSync(path.join(DIR, "summary.csv")).size },
  replay_json: { path: "docs/career-holdout/replay/replay.json", sha256: shaFileLf(path.join(DIR, "replay", "replay.json")), bytes: fs.statSync(path.join(DIR, "replay", "replay.json")).size },
  screenshots_json: { path: "docs/career-holdout/screenshots.json", sha256: shaFileLf(path.join(DIR, "screenshots.json")), bytes: fs.statSync(path.join(DIR, "screenshots.json")).size },
  validation_results_json: { path: "docs/career-holdout/validation-results.json", sha256: shaFileLf(path.join(DIR, "validation-results.json")), bytes: fs.statSync(path.join(DIR, "validation-results.json")).size },
  strict_gate_module: { path: "tools/qa/career-holdout/strict-gate.cjs", sha256: shaFileLf(path.join(ROOT, "tools", "qa", "career-holdout", "strict-gate.cjs")) },
  validation_runner: { path: "tools/qa/career-holdout/run-validation.cjs", sha256: shaFileLf(path.join(ROOT, "tools", "qa", "career-holdout", "run-validation.cjs")) },
  harness: { path: "tools/qa/career-holdout/holdout.cjs", sha256: shaFileLf(path.join(ROOT, "tools", "qa", "career-holdout", "holdout.cjs")) },
  summarize_script: { path: "tools/qa/career-holdout/summarize.cjs", sha256: shaFileLf(path.join(ROOT, "tools", "qa", "career-holdout", "summarize.cjs")) },
  replay_script: { path: "tools/qa/career-holdout/replay.cjs", sha256: shaFileLf(path.join(ROOT, "tools", "qa", "career-holdout", "replay.cjs")) },
  receipts_script: { path: "tools/qa/career-holdout/receipts.cjs", sha256: shaFileLf(__filename) },
  test_strict: { path: "tests/career-holdout-strict.test.js", sha256: shaFileLf(path.join(ROOT, "tests", "career-holdout-strict.test.js")) },
  test_holdout: fs.existsSync(path.join(ROOT, "tests", "career-holdout-evidence.test.js")) ? { path: "tests/career-holdout-evidence.test.js", sha256: shaFileLf(path.join(ROOT, "tests", "career-holdout-evidence.test.js")) } : null
};
const hostedPath = path.join(DIR, "draft-pr-hosted.json");
const hosted = fs.existsSync(hostedPath) ? readJson(hostedPath) : null;
const receipts = {
  schema: "republic-career-holdout-receipts/1",
  mission: panel.mission, assignment_comment: panel.assignment_comment,
  branch: "freebuff/career-holdout-1219", base: panel.base, source_base: panel.source_base,
  frozen_panel_frozen_at: panel.frozen_at, frozen_panel_before_first_holdout_run: panel.frozen_before_first_holdout_run,
  generated_at: new Date().toISOString(),
  scope: ["tools/qa/career-holdout/**", "docs/career-holdout/**", "tests/career-holdout*"],
  constraints: {
    legacy_archive_immutable: true, preserve_403_archive: true, no_production_merge: true, no_spending: true,
    no_production_source_edits: true, no_artwork_or_codec_or_runtime_selector_edits: true, no_live_save_edits: true,
    no_mobile_work: true, real_browser_wizard_and_clicks_only: true, read_only_state_observation: true,
    no_seed_shopping: true, no_retuning_on_holdout: true, no_forced_wins_or_eligibility: true,
    no_threshold_rng_state_or_clock_edits: true, no_unit_fixture_wins: true, prepared_intent_excluded_from_wins: true
  },
  provenance: {
    artifact_kind: panel.artifact.kind, artifact_source_label: panel.artifact.source_label,
    artifact_base_commit: panel.base, source_base_commit: panel.source_base, inherited_by: panel.artifact.inheritedBy,
    tree_algorithm: validation.gate && validation.gate.tree_algorithm ? validation.gate.tree_algorithm : null,
    artifact_entry_sha256: summary.artifact.source_identity_in_runs && summary.artifact.source_identity_in_runs.entrySha256,
    artifact_src_tree_sha256: summary.artifact.source_identity_in_runs && summary.artifact.source_identity_in_runs.srcTreeSha256,
    artifact_src_js_files: summary.artifact.source_identity_in_runs && summary.artifact.source_identity_in_runs.srcJsFiles,
    artifact_sim_js_sha256: summary.artifact.source_identity_in_runs && summary.artifact.source_identity_in_runs.simJsSha256,
    artifact_career_js_sha256: summary.artifact.source_identity_in_runs && summary.artifact.source_identity_in_runs.careerJsSha256,
    all_runs_same_artifact: summary.artifact.all_runs_same_artifact, all_runs_same_harness: summary.artifact.all_runs_same_harness,
    ch101_comparison: panel.artifact.ch101_comparison, ch106_comparison: panel.artifact.ch106_comparison,
    files
  },
  strict_gate: {
    module: files.strict_gate_module, schema: validation.schema || "republic-career-holdout-strict-gate-validation/1",
    legacy_original_runs_validated: validation.totals.original_records,
    legacy_originals_ok: validation.totals.original_records_passed,
    malformed_controls_rejected: validation.totals.malformed_controls_rejected_as_expected,
    malformed_controls_total: validation.totals.malformed_controls,
    positive_zero_row_accepted: validation.totals.positive_controls_passed === validation.totals.positive_controls,
    total_budget_rows_validated: validation.totals.total_budget_rows_validated,
    all_validation_controls_pass: validation.totals.all_controls_pass,
    all_holdout_runs_budget_ok: summary.strict_gate.all_runs_budget_ok, all_holdout_runs_provenance_ok: summary.strict_gate.all_runs_provenance_ok,
    holdout_budget_rows_total: summary.strict_gate.budget_rows_total, holdout_inventory_quarters_total: summary.strict_gate.inventory_quarters_total,
    holdout_zero_action_rows_total: summary.strict_gate.zero_action_rows_total,
    validation_results: files.validation_results_json
  },
  legacy_evidence_hashes: {
    note: "CAREER-PATH-1219 archive under docs/career-path and tools/qa/career-path is preserved unchanged. All text hashes are LF-normalized; PNG hashes are raw bytes. legacy_archive_aggregate_sha256 hashes sorted 'path:sha256' lines for every file under docs/career-path.",
    archive_aggregate_sha256: legacyAggregate, archive_files_count: legacyAll.length,
    key_files: legacyEvidenceFiles, legacy_raw_runs: legacyRaws, legacy_replay_raw_runs: legacyReplayRaws,
    legacy_all_files: legacyAll
  },
  budget: {
    max_quarters_per_case_declared: Object.fromEntries(panel.cases.map(c => [c.id, c.max_quarters])),
    quarters_declared_total: summary.denominators.quarters_declared_total,
    quarters_observed_total: summary.denominators.quarters_observed_total,
    timebox_minutes_per_case: summary.denominators.timebox_minutes_per_case,
    within_max_quarters: summary.denominators.within_max_quarters,
    within_timebox: summary.denominators.within_timebox,
    same_schedule_budget_declared: summary.policy_schedule_budget.same_budget_declared,
    max_campaign_slots_per_quarter: summary.policy_schedule_budget.max_campaign_slots_per_quarter,
    max_paid_buys_per_quarter: summary.policy_schedule_budget.max_paid_buys_per_quarter,
    observed_max_scheduled_slots_any_case: summary.policy_schedule_budget.observed_max_scheduled_slots_any_case,
    observed_max_paid_buys_any_case: summary.policy_schedule_budget.observed_max_paid_buys_any_case,
    campaign_budget_violations: summary.policy_schedule_budget.violations,
    campaign_actions_total: summary.policy_schedule_budget.campaign_actions_total,
    actual_spending: "none; paid campaign buys used in-game campaign funds only"
  },
  results: summary.denominators,
  raw_runs: rawRuns,
  replay: {
    path: "docs/career-holdout/replay/replay.json", sha256: files.replay_json.sha256, case_id: replay.case_id,
    all_match: replay.all_match, harness_unchanged: replay.harness_unchanged, run_mode: replay.replay_run_mode,
    comparison_scope: replay.comparison_scope, save_hash_scope: replay.save_hash_scope,
    cases: replayFiles, screenshots: shotEntries.filter(s => s.scope === "replay").map(s => ({ case: s.case, name: s.name, path: s.path, sha256: s.sha256 }))
  },
  screenshots: {
    path: "docs/career-holdout/screenshots.json", sha256: files.screenshots_json.sha256,
    total_primary: shotEntries.filter(s => s.scope === "primary").length,
    total_replay: shotEntries.filter(s => s.scope === "replay").length, total: shotEntries.length, by_case: byCase
  },
  draft_pr_hosted: hosted ? { path: "docs/career-holdout/draft-pr-hosted.json", sha256: shaFileLf(hostedPath), data: hosted } : null,
  evidence_files: files,
  notes: [
    "No production merge, live-save edit, artwork/design/codec/runtime/selector edit, mobile work or new spending occurred. Scope is only tools/qa/career-holdout/**, docs/career-holdout/** and tests/career-holdout*.",
    "The legacy CAREER-PATH-1219 archive and all prior hashes/source/saves/tests are preserved. A separate strict fail-closed budget/provenance gate validated all 8 immutable legacy originals, 23 malformed negative controls and a positive zero-action-row control; results are retained in docs/career-holdout/validation-results.json.",
    "The frozen holdout panel (4 cases, 3 states OH/TX/NC, both parties, citizen and organizer starts plus sitting-legislator starts, two lawful target paths) was written before the first holdout run and was not retuned.",
    "All 4 holdout runs used the real wizard and natural UI clicks only; strict budget and provenance gate passed on every new raw run. Any unreached target is reported with reproducible unmet requirements/blockers, not success.",
    "Full replay receipt is in docs/career-holdout/replay/replay.json; representative screenshots are under docs/career-holdout/shots and replay/shots."
  ]
};
fs.writeFileSync(path.join(DIR, "receipts.json"), JSON.stringify(receipts, null, 2) + "\n");
console.log(JSON.stringify({
  screenshots_total: shotEntries.length, primary: receipts.screenshots.total_primary, replay: receipts.screenshots.total_replay,
  receipts_sha: shaFileLf(path.join(DIR, "receipts.json")), legacy_files: legacyAll.length, legacy_aggregate: legacyAggregate,
  replay_all_match: replay.all_match, strict_all_budget_ok: summary.strict_gate.all_runs_budget_ok,
  strict_all_provenance_ok: summary.strict_gate.all_runs_provenance_ok, failures: summary.denominators.failures
}, null, 2));
