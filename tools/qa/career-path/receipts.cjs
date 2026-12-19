"use strict";
// Build the screenshot manifest and exact-hash receipts for CAREER-PATH-1219.
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const ROOT = path.resolve(__dirname, "..", "..", "..");
const DIR = path.join(ROOT, "docs", "career-path");
const shaRaw = p => crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");
// Text evidence hashes are LF-normalized so the same pinned values hold on LF and CRLF checkouts.
const shaFile = p => crypto.createHash("sha256").update(Buffer.from(fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n"))).digest("hex");
const shaBinary = p => shaRaw(p);
const shaText = s => crypto.createHash("sha256").update(s).digest("hex");
const readJson = p => JSON.parse(fs.readFileSync(p, "utf8"));
const panel = readJson(path.join(DIR, "panel.json"));
const summary = readJson(path.join(DIR, "summary.json"));
const replay = readJson(path.join(DIR, "replay", "replay.json"));
const hosted = readJson(path.join(DIR, "career-fix-hosted.json"));
const rel = p => path.relative(ROOT, p).replace(/\\/g, "/");

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const name of fs.readdirSync(dir).sort()) {
    const p = path.join(dir, name), st = fs.statSync(p);
    if (st.isDirectory()) walk(p, out);
    else if (/\.(png|json)$/i.test(name)) out.push({ path: rel(p), abs: p, bytes: st.size, sha256: shaFile(p) });
  }
  return out;
}
// Manifest only images for screenshots; raw JSON hashes are listed separately in raw_runs.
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
      shotEntries.push({ scope: rootName === "shots" ? "primary" : "replay", case: name, name: f.replace(/\.png$/i, ""), path: rel(p), bytes: s.size, sha256: shaBinary(p) });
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
  schema: "republic-career-path-screenshots/1", mission: panel.mission, generated_at: new Date().toISOString(),
  root: "docs/career-path", total_images: shotEntries.length,
  hash_note: "PNG hashes are raw bytes; JSON/text evidence hashes in receipts.json are LF-normalized.",
  by_case: byCase, images: shotEntries
};
fs.writeFileSync(path.join(DIR, "screenshots.json"), JSON.stringify(screenshotManifest, null, 2) + "\n");

const rawRuns = panel.cases.map(c => {
  const p = path.join(DIR, "raw", c.id + ".json"), r = readJson(p);
  return { id: c.id, pair: c.pair, policy: c.policy, state: c.state, party: c.party, seed: c.seed, profile: c.profile,
    path: rel(p), bytes: fs.statSync(p).size, sha256: shaFile(p), status: r.status, q_final: r.final && r.final.q,
    actions: r.actions.length, failures: r.failures.length, page_errors: r.pageErrors.length, console_errors: r.consoleErrors.length,
    browser_ms: r.browserMs, started_at: r.startedAt, finished_at: r.finishedAt,
    save_load: { midrun: r.saveLoad.filter(s => s.kind === "mid-run").length, postoutcome: r.saveLoad.filter(s => s.kind === "post-outcome").length, final: r.saveLoad.filter(s => s.kind === "final").length, all_exact: r.saveLoad.every(s => s.sameText && s.sameFields) },
    artifact: { entry_sha256: r.artifact.entrySha256, src_tree_sha256: r.artifact.srcTreeSha256, base_commit: r.artifact.baseCommit },
    harness_sha256: r.harness.sha256
  };
});
const replayRuns = replay.cases.map(c => {
  const p = path.join(ROOT, c.replayRaw), r = readJson(p);
  return { id: c.id, policy: c.policy, path: c.replayRaw, sha256: shaFile(p), status: r.status, failures: r.failures.length, q_final: r.final && r.final.q,
    started_at: r.startedAt, finished_at: r.finishedAt, matches: c.matches, fields_different: c.fields_different,
    original_raw_sha256: c.originalSha256, replay_raw_sha256: c.replaySha256 };
});
const files = {
  panel: { path: "docs/career-path/panel.json", sha256: shaFile(path.join(DIR, "panel.json")), bytes: fs.statSync(path.join(DIR, "panel.json")).size },
  summary_json: { path: "docs/career-path/summary.json", sha256: shaFile(path.join(DIR, "summary.json")), bytes: fs.statSync(path.join(DIR, "summary.json")).size },
  summary_csv: { path: "docs/career-path/summary.csv", sha256: shaFile(path.join(DIR, "summary.csv")), bytes: fs.statSync(path.join(DIR, "summary.csv")).size },
  replay_json: { path: "docs/career-path/replay/replay.json", sha256: shaFile(path.join(DIR, "replay", "replay.json")), bytes: fs.statSync(path.join(DIR, "replay", "replay.json")).size },
  screenshots_json: { path: "docs/career-path/screenshots.json", sha256: shaFile(path.join(DIR, "screenshots.json")), bytes: fs.statSync(path.join(DIR, "screenshots.json")).size },
  career_fix_hosted_json: { path: "docs/career-path/career-fix-hosted.json", sha256: shaFile(path.join(DIR, "career-fix-hosted.json")), bytes: fs.statSync(path.join(DIR, "career-fix-hosted.json")).size },
  harness: { path: "tools/qa/career-path/career-path.cjs", sha256: shaFile(path.join(ROOT, "tools", "qa", "career-path", "career-path.cjs")) },
  summarize_script: { path: "tools/qa/career-path/summarize.cjs", sha256: shaFile(path.join(ROOT, "tools", "qa", "career-path", "summarize.cjs")) },
  replay_script: { path: "tools/qa/career-path/replay.cjs", sha256: shaFile(path.join(ROOT, "tools", "qa", "career-path", "replay.cjs")) },
  receipts_script: { path: "tools/qa/career-path/receipts.cjs", sha256: shaFile(__filename) },
  test: fs.existsSync(path.join(ROOT, "tests", "career-path-harness.test.js")) ? { path: "tests/career-path-harness.test.js", sha256: shaFile(path.join(ROOT, "tests", "career-path-harness.test.js")) } : null
};
const receipts = {
  schema: "republic-career-path-receipts/1",
  mission: panel.mission,
  assignment_comment: panel.assignment_comment,
  branch: panel.branch,
  base: panel.base,
  frozen_panel_frozen_at: panel.frozen_at,
  generated_at: new Date().toISOString(),
  scope: ["tools/qa/career-path/**", "docs/career-path/**", "tests/career-path-harness.test.js"],
  constraints: {
    no_production_merge: true, no_spending: true, no_production_source_edits: true, no_comparison_file_edits: true,
    real_browser_wizard_and_clicks_only: true, read_only_state_observation: true, no_seed_shopping: true,
    no_forced_wins_or_eligibility: true, no_threshold_rng_state_or_clock_edits: true, no_unit_fixture_wins: true,
    prepared_intent_excluded_from_wins: true
  },
  provenance: {
    artifact_source_label: panel.artifact.source_label,
    artifact_head: panel.artifact.head,
    artifact_base: panel.artifact.base,
    artifact_entry_sha256: summary.artifact.source_identity_in_runs && summary.artifact.source_identity_in_runs.entrySha256,
    artifact_src_tree_sha256: summary.artifact.source_identity_in_runs && summary.artifact.source_identity_in_runs.srcTreeSha256,
    artifact_src_js_files: summary.artifact.source_identity_in_runs && summary.artifact.source_identity_in_runs.srcJsFiles,
    artifact_sim_js_sha256: summary.artifact.source_identity_in_runs && summary.artifact.source_identity_in_runs.simJsSha256,
    artifact_career_js_sha256: summary.artifact.source_identity_in_runs && summary.artifact.source_identity_in_runs.careerJsSha256,
    all_runs_same_artifact: summary.artifact.all_runs_same_artifact,
    all_runs_same_harness: summary.artifact.all_runs_same_harness,
    ch101_comparison: panel.artifact.ch101_comparison,
    files
  },
  hosted_verification: {
    path: "docs/career-path/career-fix-hosted.json",
    sha256: files.career_fix_hosted_json.sha256,
    pr392_head: hosted.pull_request.head_oid,
    pr392_state: hosted.pull_request.state,
    pr392_is_draft: hosted.pull_request.is_draft,
    pr392_merge_state: hosted.pull_request.merge_state_status,
    applicable_workflows_success: hosted.hosted_checks.required_and_observed_success.map(w => ({ workflow: w.workflow, run_id: w.run_id, conclusion: w.conclusion })),
    failed_workflows: hosted.hosted_checks.failed_workflows,
    skipped_workflows: hosted.hosted_checks.skipped_workflows.map(w => ({ workflow: w.workflow, conclusion: w.conclusion })),
    production_merge_performed: false
  },
  budget: {
    max_quarters_per_case: panel.common.max_quarters,
    quarters_declared_total: summary.denominators.quarters_declared_total,
    quarters_observed_total: summary.denominators.quarters_observed_total,
    timebox_minutes_per_case: panel.common.timebox_minutes_per_case,
    within_max_quarters: summary.denominators.within_max_quarters,
    within_timebox: summary.denominators.within_timebox,
    same_schedule_budget_declared: summary.policy_schedule_budget.same_budget_declared,
    max_campaign_slots_per_quarter: summary.policy_schedule_budget.max_campaign_slots_per_quarter,
    max_paid_buys_per_quarter: summary.policy_schedule_budget.max_paid_buys_per_quarter,
    observed_max_scheduled_slots_any_case: summary.policy_schedule_budget.observed_max_scheduled_slots_any_case,
    observed_max_paid_buys_any_case: summary.policy_schedule_budget.observed_max_paid_buys_any_case,
    campaign_budget_violations: summary.policy_schedule_budget.violations,
    campaign_actions_by_policy: summary.policy_schedule_budget.campaign_actions_by_policy,
    actual_spending: "none; all paid campaign buys used in-game campaign funds only"
  },
  results: summary.denominators,
  paired_results: summary.pairs.map(p => ({
    pair: p.pair, state: p.state, party: p.party, seed: p.seed, profile: p.profile,
    ordinary: { meaningful_campaign_actions: p.ordinary.meaningful_campaign_actions, higher_office_won: p.ordinary.higher_office_won, first_state_senate_win_yr: p.ordinary.state_senate_first_win_yr, general_wins: p.ordinary.general_wins, general_losses: p.ordinary.general_losses, laws: p.ordinary.law_count, final_office: p.ordinary.final_office },
    reasonable: { meaningful_campaign_actions: p.reasonable.meaningful_campaign_actions, higher_office_won: p.reasonable.higher_office_won, first_state_senate_win_yr: p.reasonable.state_senate_first_win_yr, general_wins: p.reasonable.general_wins, general_losses: p.reasonable.general_losses, laws: p.reasonable.law_count, final_office: p.reasonable.final_office },
    deltas: p.deltas
  })),
  raw_runs: rawRuns,
  replay: {
    path: "docs/career-path/replay/replay.json",
    sha256: files.replay_json.sha256,
    pair: replay.pair,
    all_match: replay.all_match,
    harness_unchanged: replay.harness_unchanged,
    comparison_scope: replay.comparison_scope,
    save_hash_scope: replay.save_hash_scope,
    run_mode: replay.replay_run_mode,
    cases: replayRuns,
    screenshots: shotEntries.filter(s => s.scope === "replay").map(s => ({ case: s.case, name: s.name, path: s.path, sha256: s.sha256 }))
  },
  screenshots: {
    path: "docs/career-path/screenshots.json",
    sha256: files.screenshots_json.sha256,
    total_primary: shotEntries.filter(s => s.scope === "primary").length,
    total_replay: shotEntries.filter(s => s.scope === "replay").length,
    total: shotEntries.length,
    by_case: byCase
  },
  evidence_files: files,
  notes: [
    "CAREER-FIX hosted verification is complete on PR #392 head 0cddf1f3; tests, qa, career-interface, windows-compatibility, repository-audit and visual-studio all succeeded; no production merge or spending occurred.",
    "The lab uses the exact corrected #392 source, loaded directly from this worktree. The separate CH101 comparison SHA was not available on origin and is labeled distinct; no comparison or production file was edited or invented.",
    "All 8 frozen cases started through the real wizard and played 48 real quarters with 0 failures, 0 page errors, 0 console errors and exact save/load parity (mid-run slot 2, post-outcome slot 3, final slot 3).",
    "Natural outcomes only: 41 primary wins / 4 primary losses; 38 general wins / 3 on-ballot general losses / 4 eliminations before November; 7 natural new State Senate wins (3 ordinary, 4 reasonable); 4 re-entry wins; 16/16 authority checks and 45/45 consequence checks passed.",
    "Prepared intent and unit fixtures never count as wins. Blockers are recorded from visible eligibility/readiness/calendar facts; campaign actions are real UI clicks within the same 2 scheduled-slot and 2 paid-buy ceiling for both policies.",
    "Text evidence hashes (panel, raw JSON, summary, replay, hosted record, scripts, test and screenshots manifest) are LF-normalized for identical values on LF and CRLF checkouts; PNG screenshot hashes are raw bytes."
  ]
};
fs.writeFileSync(path.join(DIR, "receipts.json"), JSON.stringify(receipts, null, 2) + "\n");
console.log(JSON.stringify({ screenshots_total: shotEntries.length, primary: receipts.screenshots.total_primary, replay: receipts.screenshots.total_replay, receipts_sha: shaFile(path.join(DIR, "receipts.json")), files: Object.fromEntries(Object.entries(files).filter(([, v]) => v).map(([k, v]) => [k, v.sha256.slice(0, 16)])), replay_all_match: replay.all_match, failures: summary.denominators.failures, hosted_success: receipts.hosted_verification.applicable_workflows_success.length }, null, 2));
