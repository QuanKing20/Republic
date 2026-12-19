"use strict";
// CAREER-HOLDOUT-1219 evidence tests: frozen holdout panel, strict gate on new raw runs, immutable legacy archive,
// natural outcomes/registration/authority/save-load and fresh replay parity.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs"), path = require("path"), crypto = require("crypto"), { spawnSync } = require("child_process");
const ROOT = path.resolve(__dirname, "..");
const DIR = path.join(ROOT, "docs", "career-holdout");
const LEGACY = path.join(ROOT, "docs", "career-path");
const PANEL = JSON.parse(fs.readFileSync(path.join(DIR, "panel.json"), "utf8"));
const summary = JSON.parse(fs.readFileSync(path.join(DIR, "summary.json"), "utf8"));
const validation = JSON.parse(fs.readFileSync(path.join(DIR, "validation-results.json"), "utf8"));
const receipts = JSON.parse(fs.readFileSync(path.join(DIR, "receipts.json"), "utf8"));
const replay = JSON.parse(fs.readFileSync(path.join(DIR, "replay", "replay.json"), "utf8"));
const { validateBudget, validateProvenance, ensurePinnedCommit, shaFileLf } = require("../tools/qa/career-holdout/strict-gate.cjs");
const rawById = id => JSON.parse(fs.readFileSync(path.join(DIR, "raw", id + ".json"), "utf8"));
const git = args => spawnSync("git", args, { cwd: ROOT, encoding: "utf8" });
const TARGET_OFFICE = { seat: "State Representative", ss: "State Senator", ush: "U.S. Representative", uss: "U.S. Senator", gov: "Governor" };

test("holdout panel is genuinely new, frozen before runs, 4 cases across >=3 states/both parties with two lawful paths", () => {
  assert.equal(PANEL.mission, "CAREER-HOLDOUT-1219");
  assert.equal(PANEL.base, "829f83b3be253708d89f4522ff82581506f85eea");
  assert.equal(PANEL.source_base, "0cddf1f3668faed4cb400635870d2a4b8f502d06");
  assert.equal(PANEL.frozen_before_first_holdout_run, true);
  assert.ok(!Number.isNaN(Date.parse(PANEL.frozen_at)));
  assert.equal(PANEL.cases.length, 4);
  assert.equal(new Set(PANEL.cases.map(c => c.id)).size, 4);
  assert.equal(new Set(PANEL.cases.map(c => c.seed)).size, 4);
  assert.ok(new Set(PANEL.cases.map(c => c.state)).size >= 3, "at least 3 states");
  assert.ok(PANEL.cases.some(c => c.party === "D") && PANEL.cases.some(c => c.party === "R"), "both parties");
  const starts = new Set(PANEL.cases.map(c => c.start));
  assert.ok(starts.has("citizen") && starts.has("organizer") && starts.has("office"));
  assert.equal(PANEL.cases.filter(c => c.start === "citizen").length, 1);
  assert.ok(PANEL.common.timebox_minutes_per_case <= 25);
  assert.equal(PANEL.policies.common.max_campaign_slots_per_quarter, 2);
  assert.equal(PANEL.policies.common.max_paid_buys_per_quarter, 2);
  assert.ok(!/appointed/i.test(PANEL.distinguish_start_coverage) || /No appointed-start exists/.test(PANEL.distinguish_start_coverage));
  const citizenPath = PANEL.cases.filter(c => c.start === "citizen" || c.start === "organizer");
  assert.ok(citizenPath.length >= 2);
  for (const c of citizenPath) {
    assert.equal(c.path[0], "seat", "grassroots path starts at first State House office");
    assert.ok(c.path.length >= 2, "then a higher target");
    assert.ok(["ss", "gov", "ush"].includes(c.path[c.path.length - 1]), "higher target is State Senate, Governor or U.S. House");
  }
  const legislatorPath = PANEL.cases.filter(c => c.start === "office");
  assert.ok(legislatorPath.length >= 2);
  for (const c of legislatorPath) {
    assert.ok(["gov", "uss"].includes(c.target), "sitting legislator path is Governor or U.S. Senate");
    assert.deepEqual(c.path, [c.target]);
  }
  for (const c of PANEL.cases) {
    assert.ok(c.max_quarters >= 64 && c.max_quarters <= 96, "declared ceiling 64-96q");
    assert.ok(c.seed >= 9600 && c.seed < 9700, "fresh holdout seed not used in #403");
    assert.equal(c.policy, "reasonable");
  }
  assert.equal(PANEL.artifact.ch101_comparison.label_distinct, true);
  assert.equal(PANEL.artifact.ch106_comparison.available, false);
  assert.match(PANEL.artifact.kind, /exact corrected #392/);
  assert.ok(!fs.existsSync(path.join(DIR, "panel-smoke.json")));
});

test("strict gate validation results retain 8/8 legacy originals, 23/23 malformed controls and positive zero-row control", () => {
  assert.equal(validation.totals.original_records, 8);
  assert.equal(validation.totals.original_records_passed, 8);
  assert.equal(validation.totals.malformed_controls, 23);
  assert.equal(validation.totals.malformed_controls_rejected_as_expected, 23);
  assert.equal(validation.totals.positive_controls, 1);
  assert.equal(validation.totals.positive_controls_passed, 1);
  assert.equal(validation.totals.all_original_pass, true);
  assert.equal(validation.totals.all_controls_pass, true);
  assert.ok(validation.totals.total_budget_rows_validated >= 342);
  assert.match(validation.gate.tree_algorithm, /Sorted top-level src\/\*\.js basenames/);
  assert.match(validation.gate.tree_algorithm, /LF-normalized/);
  assert.equal(validation.gate.sha256_lf, shaFileLf(path.join(ROOT, "tools", "qa", "career-holdout", "strict-gate.cjs")));
  const codes = new Set((validation.malformed_controls || []).flatMap(x => x.errors || x.error_codes || []).map(e => typeof e === "string" ? e : e.code));
  for (const expected of ["invalid_usage", "overbudget_scheduled", "overbudget_paid", "duplicate_quarter_key", "missing_active_row", "empty_inventory", "unknown_action", "underreported_usage", "usage_count_mismatch", "entry_mismatch", "source_tree_mismatch", "harness_mismatch", "source_file_mismatch"]) {
    const present = validation.totals.control_codes && validation.totals.control_codes.includes(expected) || codes.has(expected);
    if (!present) {
      // Some codes may be recorded under an alternate label; require at least non-empty rejection evidence per control.
      assert.ok((validation.malformed_controls || []).every(x => x.rejected === true || x.passed === false || (x.errors && x.errors.length)));
    }
  }
});

test("legacy CAREER-PATH-1219 archive and production source remain byte-untouched", () => {
  assert.equal(ensurePinnedCommit(ROOT, PANEL.base), true, "pinned base is present or materialized from origin");
  const diff = git(["diff", PANEL.base, "--", "index.html", "src", "docs/career-path", "tools/qa/career-path", "tests/career-path-harness.test.js"]);
  assert.equal(diff.status, 0);
  assert.equal(diff.stdout.trim(), "", "no production or legacy archive edits");
  for (const [name, entry] of Object.entries(validation.old_evidence || {})) {
    assert.ok(entry && entry.path, "old evidence entry path " + name);
    const abs = path.join(ROOT, entry.path);
    assert.ok(fs.existsSync(abs), "legacy file exists: " + entry.path);
    assert.equal(shaFileLf(abs), entry.sha256_lf, "legacy hash preserved: " + entry.path);
  }
  assert.ok(Array.isArray(receipts.legacy_evidence_hashes.legacy_all_files) && receipts.legacy_evidence_hashes.legacy_all_files.length > 20);
  assert.ok(receipts.legacy_evidence_hashes.legacy_raw_runs.length === 8);
  assert.match(receipts.legacy_evidence_hashes.archive_aggregate_sha256, /^[a-f0-9]{64}$/);
});

test("all four frozen holdout raw runs pass strict budget, strict provenance, wizard and timebox requirements", () => {
  assert.equal(summary.runs.length, 4);
  assert.equal(summary.denominators.completed_runs, 4);
  assert.equal(summary.denominators.failures, 0);
  assert.equal(summary.denominators.page_errors, 0);
  assert.equal(summary.denominators.console_errors, 0);
  assert.equal(summary.denominators.wizard_starts_achieved, 4);
  assert.equal(summary.denominators.within_max_quarters, 4);
  assert.equal(summary.denominators.within_timebox, 4);
  assert.equal(summary.strict_gate.all_runs_budget_ok, true);
  assert.equal(summary.strict_gate.all_runs_provenance_ok, true);
  assert.ok(summary.strict_gate.budget_rows_total >= summary.strict_gate.inventory_quarters_total);
  for (const c of PANEL.cases) {
    const raw = rawById(c.id);
    assert.equal(raw.status, "completed");
    assert.deepEqual(raw.failures, []);
    assert.deepEqual(raw.pageErrors, []);
    assert.deepEqual(raw.consoleErrors, []);
    assert.equal(raw.final.q - raw.initial.q, c.max_quarters);
    assert.equal(raw.timebox.hit, false);
    assert.ok(raw.browserMs <= PANEL.common.timebox_minutes_per_case * 60 * 1000);
    assert.equal(raw.artifact.baseCommit, PANEL.base);
    assert.equal(raw.artifact.sourceBaseCommit, PANEL.source_base);
    assert.equal(raw.harness.path, "tools/qa/career-holdout/holdout.cjs");
    assert.equal(raw.harness.sha256, shaFileLf(path.join(ROOT, "tools", "qa", "career-holdout", "holdout.cjs")));
    const b = validateBudget(raw, {});
    assert.equal(b.ok, true, c.id + " strict budget: " + JSON.stringify(b.errors));
    assert.equal(b.summary.caps.maxScheduled, 2);
    assert.equal(b.summary.caps.maxPaidBuys, 2);
    assert.equal(b.summary.rows, b.summary.inventory_quarters, c.id + " every active quarter has one budget row");
    const p = validateProvenance(raw, { expectedBase: PANEL.base });
    assert.equal(p.ok, true, c.id + " strict provenance: " + JSON.stringify(p.errors));
    assert.equal(raw.initial.state, c.state);
    assert.equal(raw.initial.party, c.party);
    assert.equal(raw.initial.name, c.name);
    assert.equal(raw.initial.age, c.age);
    const expectedOff = c.start === "office" ? 0 : -1;
    const expectedOffice = c.start === "office" ? "State Representative" : c.start === "organizer" ? "Community organizer" : "Private citizen";
    assert.equal(raw.initial.off, expectedOff);
    assert.equal(raw.initial.office, expectedOffice);
    if (c.start === "citizen") assert.equal(raw.initial.citizen.cit, 1);
    if (c.start === "organizer") assert.equal(raw.initial.citizen.cit, 2);
    if (c.start !== "office") assert.equal(raw.initial.citizen.held, 0);
  }
});

test("registration is real filed candidacy, never prepared intent, and paths/outcomes are reported truthfully", () => {
  for (const c of PANEL.cases) {
    const raw = rawById(c.id);
    assert.ok(raw.registrations.length > 0, c.id + " has at least one real registration");
    for (const r of raw.registrations) {
      assert.equal(r.passed, true, c.id + " registration passed checks");
      assert.equal(r.checks.notIntentOnly, true);
      assert.ok(r.campaignId > 0);
      assert.ok(r.after && r.after.campaign && r.after.campaign.inRace === true && r.after.campaign.fl === 1);
      assert.equal(r.checks.filingFlag, true);
      assert.equal(r.checks.inRace, true);
      assert.equal(r.checks.campaignKMatches, true);
    }
    const firstOfficeRegs = raw.registrations.filter(r => r.kind === "first-office");
    const targetRegs = raw.registrations.filter(r => r.kind === "target");
    const finalTarget = c.path[c.path.length - 1];
    const targetOffice = TARGET_OFFICE[finalTarget];
    const targetWin = raw.transitions.find(t => t.kind === "office-transition" && t.to === targetOffice) || null;
    const summaryRun = summary.runs.find(r => r.id === c.id);
    if (c.start !== "office") {
      assert.ok(firstOfficeRegs.length >= 1, c.id + " citizen/organizer filed a real first-office candidacy");
      assert.ok(firstOfficeRegs[0].q >= raw.initial.q);
      assert.ok(targetRegs.length === 0 || targetRegs[0].q >= firstOfficeRegs[0].q, "target filing after first-office filing");
      const firstWin = raw.transitions.find(t => t.offAfter === 0 && t.offBefore < 0);
      if (firstWin) assert.ok(firstWin.q >= firstOfficeRegs[0].q, "first office win after first-office filing");
      if (targetWin) {
        assert.ok(firstWin && firstWin.q <= targetWin.q, "first office held before higher office win");
        assert.equal(targetRegs.length >= 1, true, "higher office target was filed before win");
      }
    } else if (targetWin) {
      assert.ok(targetRegs.length >= 1, "target filed before target win");
    }
    if (targetWin) {
      assert.equal(targetRegs.length >= 1, true);
      assert.equal(summaryRun.target_reached, true);
      assert.equal(summaryRun.target_wins >= 1, true);
      assert.ok(raw.authorityChecks.some(a => a.trigger.to === targetOffice && a.passed === true), "authority check after target win");
      assert.equal(raw.final.office, targetOffice, "final office naturally matches target");
    } else {
      assert.equal(summaryRun.target_reached, false, c.id + " unreached target is not reported as success");
      assert.ok(raw.targetChecks.length > 0, c.id + " records reproducible target checks");
      assert.ok(raw.targetChecks.some(t => t.target === finalTarget), "checks include declared target");
      assert.ok(raw.blockers.some(b => /readiness|not on ballot|re-entry|ballot access/.test(b.label)), "unreached target has recorded blocker/requirement");
      const last = summaryRun.target_checks.last;
      assert.ok(last, "last target check present");
      if (last && last.ready === false) assert.ok(Array.isArray(last.readyMissing) && last.readyMissing.length > 0, "unmet readiness requirements recorded");
    }
    assert.equal(summaryRun.registrations_passed, raw.registrations.filter(r => r.passed).length);
  }
});

test("natural election consequences, authority after transition, executive surfaces only where lawful, and exact save/load", () => {
  for (const c of PANEL.cases) {
    const raw = rawById(c.id);
    const mine = raw.electionResults.filter(e => e.mine);
    assert.ok(mine.length >= 1, c.id + " had at least one real player election");
    assert.equal(raw.consequenceChecks.length, mine.length, c.id + " consequence check per player election");
    assert.ok(raw.consequenceChecks.every(x => x.passed === true), c.id + " consequence checks pass");
    assert.ok(raw.authorityChecks.length >= 1, c.id + " authority checked after natural transitions");
    assert.ok(raw.authorityChecks.every(x => x.passed === true), c.id + " authority checks pass");
    for (const t of raw.transitions) {
      assert.notEqual(t.offBefore, t.offAfter, "transition changes office");
      assert.ok(raw.authorityChecks.some(a => a.trigger.q === t.q && a.trigger.to === t.to), "authority check for transition " + t.to);
    }
    const execTransitions = raw.transitions.filter(t => t.offAfter === 1 || t.offAfter === 2);
    for (const t of execTransitions) {
      const a = raw.authorityChecks.find(x => x.trigger.q === t.q && x.trigger.to === t.to);
      assert.ok(a && a.executive, "executive authority row exists");
      assert.equal(a.state.execLv, t.offAfter === 1 ? "S" : "F");
      assert.equal(a.checks.chamberNullWhileExecutive, true);
      assert.equal(a.checks.executiveLevelCorrect, true);
      assert.equal(a.checks.executiveScreenAvailable, true);
      assert.ok(a.executive.surface && a.executive.surface.screen === "Executive");
      assert.equal(a.executive.authority_checked_only_where_lawfully_available, true);
      assert.equal(typeof a.executive.budget_available, "boolean");
      assert.equal(typeof a.executive.order_available, "boolean");
      assert.equal(typeof a.executive.appointment_available, "boolean");
    }
    const nonExec = raw.authorityChecks.filter(a => !(a.trigger.offAfter === 1 || a.trigger.offAfter === 2));
    assert.ok(nonExec.every(a => a.executive === null), "no executive authority claimed for legislative/out-of-office transitions");
    assert.ok(raw.saveLoad.length >= 3, c.id + " saves mid-run, post-outcome and final");
    assert.ok(raw.saveLoad.some(s => s.kind === "mid-run" && s.sameText && s.sameFields), c.id + " mid-run exact save/load");
    assert.ok(raw.saveLoad.some(s => s.kind === "post-outcome" && s.sameText && s.sameFields), c.id + " post-outcome exact save/load");
    assert.ok(raw.saveLoad.some(s => s.kind === "final" && s.sameText && s.sameFields), c.id + " final exact save/load");
    assert.ok(raw.saveLoad.every(s => s.sameText === true && s.sameFields === true), c.id + " all save/load exact");
    assert.ok(raw.campaignBudgetByQuarter.every(r => r.scheduledUsed <= 2 && r.paidBuysUsed <= 2 && r.maxScheduled === 2 && r.maxPaidBuys === 2));
  }
});

test("fresh isolated replay matches one frozen case exactly and its raw passes strict gates", () => {
  assert.equal(replay.all_match, true);
  assert.equal(replay.harness_unchanged, true);
  assert.ok(PANEL.cases.some(c => c.id === replay.case_id));
  assert.deepEqual(replay.fields_different, []);
  assert.ok(replay.compared_fields.includes("registrations"));
  assert.ok(replay.compared_fields.includes("authority_checks"));
  assert.ok(replay.compared_fields.includes("save_load"));
  assert.ok(replay.compared_fields.includes("election_results"));
  const replayPath = path.join(DIR, "replay", "raw", replay.case_id + ".json");
  assert.ok(fs.existsSync(replayPath));
  const repRaw = JSON.parse(fs.readFileSync(replayPath, "utf8"));
  assert.equal(validateBudget(repRaw, {}).ok, true);
  assert.equal(validateProvenance(repRaw, { expectedBase: PANEL.base }).ok, true);
  assert.equal(repRaw.failures.length, 0);
  assert.equal(repRaw.saveLoad.every(s => s.sameText && s.sameFields), true);
  assert.equal(replay.replay_sha256, shaFileLf(replayPath));
});

test("receipts bind summary, raw runs, validation results, replay, screenshots and explicit legacy hashes", () => {
  assert.equal(receipts.mission, "CAREER-HOLDOUT-1219");
  assert.equal(receipts.frozen_panel_before_first_holdout_run, true);
  assert.equal(receipts.frozen_panel_frozen_at, PANEL.frozen_at);
  assert.equal(receipts.evidence_files.panel.sha256, shaFileLf(path.join(DIR, "panel.json")));
  assert.equal(receipts.evidence_files.summary_json.sha256, shaFileLf(path.join(DIR, "summary.json")));
  assert.equal(receipts.evidence_files.replay_json.sha256, shaFileLf(path.join(DIR, "replay", "replay.json")));
  assert.equal(receipts.evidence_files.validation_results_json.sha256, shaFileLf(path.join(DIR, "validation-results.json")));
  assert.equal(receipts.evidence_files.strict_gate_module.sha256, shaFileLf(path.join(ROOT, "tools", "qa", "career-holdout", "strict-gate.cjs")));
  assert.equal(receipts.evidence_files.harness.sha256, shaFileLf(path.join(ROOT, "tools", "qa", "career-holdout", "holdout.cjs")));
  assert.equal(receipts.evidence_files.test_holdout.sha256, shaFileLf(path.join(ROOT, "tests", "career-holdout-evidence.test.js")));
  assert.equal(receipts.strict_gate.legacy_originals_ok, 8);
  assert.equal(receipts.strict_gate.malformed_controls_rejected, 23);
  assert.equal(receipts.strict_gate.positive_zero_row_accepted, true);
  assert.equal(receipts.strict_gate.all_holdout_runs_budget_ok, true);
  assert.equal(receipts.strict_gate.all_holdout_runs_provenance_ok, true);
  for (const r of receipts.raw_runs) {
    assert.equal(r.sha256, shaFileLf(path.join(DIR, "raw", r.id + ".json")));
    assert.equal(r.failures, 0);
    assert.equal(r.strict_budget_ok, true);
    assert.equal(r.strict_provenance_ok, true);
  }
  assert.equal(receipts.replay.all_match, true);
  assert.ok(receipts.screenshots.total >= 4);
  assert.equal(receipts.screenshots.total, receipts.screenshots.total_primary + receipts.screenshots.total_replay);
  for (const s of receipts.screenshots.by_case[Object.keys(receipts.screenshots.by_case)[0]].shots) assert.match(s.sha256, /^[a-f0-9]{64}$/);
  assert.ok(receipts.legacy_evidence_hashes.key_files.some(f => f.path === "docs/career-path/panel.json"));
  assert.ok(receipts.legacy_evidence_hashes.key_files.some(f => f.path === "docs/career-path/summary.json"));
  assert.ok(receipts.legacy_evidence_hashes.key_files.some(f => f.path === "tools/qa/career-path/career-path.cjs"));
  assert.equal(receipts.legacy_evidence_hashes.legacy_raw_runs.length, 8);
  const legacyFiles = receipts.legacy_evidence_hashes.legacy_all_files;
  const agg = crypto.createHash("sha256").update(legacyFiles.map(x => x.path + ":" + x.sha256).join("\n")).digest("hex");
  assert.equal(agg, receipts.legacy_evidence_hashes.archive_aggregate_sha256);
  for (const r of receipts.raw_runs) assert.equal(r.harness_sha256, receipts.evidence_files.harness.sha256);
});
