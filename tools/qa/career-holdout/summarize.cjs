"use strict";
// Summarize frozen CAREER-HOLDOUT-1219 real-browser runs. Counts only actions/outcomes actually observed in raw evidence.
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const { validateBudget, validateProvenance, shaFileLf } = require("./strict-gate.cjs");
const ROOT = path.resolve(__dirname, "..", "..", "..");
const DIR = path.join(ROOT, "docs", "career-holdout");
const PANEL = JSON.parse(fs.readFileSync(path.join(DIR, "panel.json"), "utf8"));
const read = p => fs.readFileSync(p);
const rawFile = id => path.join(DIR, "raw", id + ".json");
const CASE_IDS = PANEL.cases.map(c => c.id);
for (const id of CASE_IDS) if (!fs.existsSync(rawFile(id))) { console.error("Missing raw run: " + id); process.exit(1); }
const raws = CASE_IDS.map(id => JSON.parse(read(rawFile(id)).toString("utf8")));
const KINDS = ["fundraise-campaign", "mobilize-field", "ads-record", "town-hall", "debate-prep", "endorsement-ask", "appearance"];
const MEANINGFUL = ["mobilize-field", "ads-record", "town-hall", "debate-prep", "endorsement-ask", "appearance"];
const OFFICE_BY_KEY = { seat: "State Representative", ss: "State Senator", ush: "U.S. Representative", uss: "U.S. Senator", gov: "Governor" };

function perRun(raw, panelCase) {
  const kinds = Object.fromEntries(KINDS.map(k => [k, 0]));
  for (const c of raw.campaignActions || []) for (const d of c.did || []) kinds[d] = (kinds[d] || 0) + 1;
  const meaningful = MEANINGFUL.reduce((a, k) => a + (kinds[k] || 0), 0);
  const paid = (kinds["mobilize-field"] || 0) + (kinds["ads-record"] || 0);
  const mine = (raw.electionResults || []).filter(e => e.mine);
  const generalWins = mine.filter(e => e.playerWon);
  const generalLosses = mine.filter(e => e.onBallot && !e.playerWon);
  const eliminated = mine.filter(e => !e.onBallot);
  const primaryWins = (raw.primaryResults || []).filter(p => p.won);
  const primaryLosses = (raw.primaryResults || []).filter(p => p.lost);
  const transitions = raw.transitions || [];
  const registrations = raw.registrations || [];
  const filings = raw.filings || [];
  const targetChecks = raw.targetChecks || [];
  const saveLoad = raw.saveLoad || [];
  const saveLoadMid = saveLoad.filter(s => s.kind === "mid-run");
  const saveLoadPost = saveLoad.filter(s => s.kind === "post-outcome");
  const saveLoadFinal = saveLoad.filter(s => s.kind === "final");
  const exact = xs => xs.every(s => s.sameText && s.sameFields);
  const initial = raw.initial, final = raw.final;
  const expectedOff = panelCase.start === "office" ? 0 : -1;
  const expectedOffice = panelCase.start === "office" ? "State Representative" : (panelCase.start === "organizer" ? "Community organizer" : "Private citizen");
  const expectedCit = panelCase.start === "citizen" ? 1 : panelCase.start === "organizer" ? 2 : null;
  const cit = initial && initial.citizen;
  const wizardOk = !!(initial && initial.state === panelCase.state && initial.party === panelCase.party && initial.name === panelCase.name &&
    initial.age === panelCase.age && initial.off === expectedOff && initial.office === expectedOffice &&
    (expectedCit == null || (cit && cit.cit === expectedCit && cit.held === 0)));
  const budget = validateBudget(raw, {});
  const provenance = validateProvenance(raw, { expectedBase: PANEL.base });
  const finalTargetKey = panelCase.path[panelCase.path.length - 1];
  const finalTargetOffice = OFFICE_BY_KEY[finalTargetKey];
  const naturalOfficesHeld = Array.from(new Set([
    ...(initial && initial.off >= 0 ? [initial.office] : []),
    ...transitions.filter(t => t.offAfter >= 0).map(t => t.to)
  ].filter(Boolean)));
  const firstOfficeWin = transitions.filter(t => t.kind === "won-office" && t.offBefore < 0 && t.offAfter >= 0);
  const targetWin = transitions.filter(t => t.kind === "office-transition" && t.to === finalTargetOffice);
  const higherTransitions = transitions.filter(t => t.offAfter > t.offBefore || (t.kind === "office-transition" && t.to !== "State Representative"));
  const firstOfficeFiling = filings.find(f => f.kind === "first-office") || null;
  const targetFiling = filings.find(f => f.kind === "target") || null;
  const reentryFiling = filings.find(f => f.kind === "reentry") || null;
  const reentryTargetFiling = filings.find(f => f.kind === "reentry-target") || null;
  const regKinds = k => registrations.filter(r => r.kind === k && r.passed).length;
  const lastTargetCheck = targetChecks.length ? targetChecks[targetChecks.length - 1] : null;
  const readyMissingEver = Array.from(new Set(targetChecks.flatMap(t => (t.readyMissing || []).map(m => `${m.t} ${m.have}/${m.need}`))));
  const execAuthority = (raw.authorityChecks || []).filter(a => a.executive).map(a => ({ q: a.q, trigger: a.trigger, checks: a.checks, passed: a.passed, executive: a.executive }));
  return {
    id: raw.case.id, state: panelCase.state, party: panelCase.party, seed: panelCase.seed,
    name: panelCase.name, age: panelCase.age, start: panelCase.start, background: panelCase.background, priorities: panelCase.priorities,
    path: panelCase.path, path_label: panelCase.path_label, path_class: panelCase.path_class, target: panelCase.target,
    policy: raw.policy, max_quarters: panelCase.max_quarters || PANEL.common.max_quarters,
    status: raw.status, q_start: initial ? initial.q : null, q_final: final ? final.q : null,
    quarters_recorded: (raw.quarters || []).length,
    within_max_quarters: !!(final && initial && final.q - initial.q === (panelCase.max_quarters || PANEL.common.max_quarters)),
    within_timebox: raw.browserMs <= PANEL.common.timebox_minutes_per_case * 60 * 1000 && !!raw.timebox && !raw.timebox.hit,
    timebox: raw.timebox || null, ceiling: raw.ceiling || null, browser_ms: raw.browserMs,
    wizard_ok: wizardOk, initial_citizen: cit || null,
    office_initial: initial ? initial.office : null, off_initial: initial ? initial.off : null,
    office_final: final ? final.office : null, off_final: final ? final.off : null,
    standards: { law_count: final ? final.laws : null, cash_final: final ? final.cash : null, standing: final ? final.standing : null, citizen_final: final ? final.citizen : null },
    strict_budget: { ok: budget.ok, errors: budget.errors, summary: budget.summary },
    strict_provenance: { ok: provenance.ok, errors: provenance.errors, summary: provenance.summary },
    campaign_kinds: kinds, meaningful_campaign_actions: meaningful, paid_buys: paid,
    fundraise_actions: kinds["fundraise-campaign"] || 0,
    campaign_quarters_with_actions: (raw.campaignActions || []).length,
    budget_rows: (raw.campaignBudgetByQuarter || []).length,
    max_scheduled_slots_in_a_quarter: Math.max(0, ...(raw.campaignBudgetByQuarter || []).map(x => x.scheduledUsed || 0)),
    max_paid_buys_in_a_quarter: Math.max(0, ...(raw.campaignBudgetByQuarter || []).map(x => x.paidBuysUsed || 0)),
    campaign_budget_violations: (raw.campaignBudgetByQuarter || []).filter(x => x.scheduledUsed > x.maxScheduled || x.paidBuysUsed > x.maxPaidBuys).length,
    filings: filings.map(f => ({ q: f.q, kind: f.kind, k: f.k, target: f.target, yr: f.yr, via: f.via, passed: f.passed, prepActions: f.prepActions || [] })),
    registrations_passed: registrations.filter(r => r.passed).length,
    registrations_failed: registrations.filter(r => !r.passed).length,
    first_office_filing: firstOfficeFiling ? { q: firstOfficeFiling.q, k: firstOfficeFiling.k, yr: firstOfficeFiling.yr, via: firstOfficeFiling.via, passed: firstOfficeFiling.passed } : null,
    first_office_registration_passed: regKinds("first-office"),
    target_filing: targetFiling ? { q: targetFiling.q, k: targetFiling.k, yr: targetFiling.yr, via: targetFiling.via, passed: targetFiling.passed, target: targetFiling.target } : null,
    target_registrations: regKinds("target"),
    reentry_filing: reentryFiling ? { q: reentryFiling.q, k: reentryFiling.k, yr: reentryFiling.yr, via: reentryFiling.via, passed: reentryFiling.passed } : null,
    reentry_registrations: regKinds("reentry"),
    reentry_target_filing: reentryTargetFiling ? { q: reentryTargetFiling.q, k: reentryTargetFiling.k, yr: reentryTargetFiling.yr, via: reentryTargetFiling.via, passed: reentryTargetFiling.passed } : null,
    reentry_target_registrations: regKinds("reentry-target"),
    target_checks: {
      total: targetChecks.length,
      targets: Array.from(new Set(targetChecks.map(t => t.target))),
      avail_true: targetChecks.filter(t => t.avail).length,
      ready_true: targetChecks.filter(t => t.ready).length,
      legal_true: targetChecks.filter(t => t.legal).length,
      filing_open_true: targetChecks.filter(t => t.filingOpen).length,
      ready_missing_ever: readyMissingEver,
      first: targetChecks[0] || null,
      last: lastTargetCheck,
      target_avail_true: targetChecks.filter(t => t.target === finalTargetKey && t.avail).length,
      target_ready_true: targetChecks.filter(t => t.target === finalTargetKey && t.ready).length
    },
    ballot_prep_actions: (raw.ballotPrep || []).length,
    primary_contests: (raw.primaryResults || []).length,
    primary_wins: primaryWins.length, primary_losses: primaryLosses.length,
    primary_results: (raw.primaryResults || []).map(p => ({ yr: p.yr, k: p.k, won: p.won, lost: p.lost })),
    general_contests: mine.length,
    general_wins: generalWins.length, general_losses: generalLosses.length, eliminated_before_november: eliminated.length,
    general_results: mine.map(e => ({ q: e.q, yr: e.yr, k: e.k, campaignCh: e.campaignCh, campaignKey: e.campaignKey, w: e.w, wp: e.wp, playerWon: e.playerWon, onBallot: e.onBallot, myShare: e.myShare, offBefore: e.offBefore, offAfter: e.offAfter, officeAfter: e.officeAfter, cons: e.cons })),
    first_office_wins: firstOfficeWin.length,
    first_office_win: firstOfficeWin[0] || null,
    target_wins: targetWin.length,
    target_win: targetWin[0] || null,
    higher_or_new_office_wins: higherTransitions.length,
    reentry_wins: transitions.filter(t => t.kind === "won-office" && t.offBefore < 0).length,
    transitions: transitions.map(t => ({ q: t.q, kind: t.kind, from: t.from, to: t.to, offBefore: t.offBefore, offAfter: t.offAfter, campaignCh: t.campaignCh, campaignK: t.campaignK, car: t.car })),
    natural_offices_held: naturalOfficesHeld,
    target_reached: naturalOfficesHeld.includes(finalTargetOffice),
    final_office_matches_target: !!(final && final.office === finalTargetOffice),
    consequence_checks: (raw.consequenceChecks || []).length,
    consequence_passed: (raw.consequenceChecks || []).filter(c => c.passed).length,
    authority_checks: (raw.authorityChecks || []).length,
    authority_passed: (raw.authorityChecks || []).filter(a => a.passed).length,
    executive_authority: execAuthority,
    save_load: {
      total: saveLoad.length,
      midrun: saveLoadMid.length, midrun_exact: saveLoadMid.filter(s => s.sameText && s.sameFields).length,
      postoutcome: saveLoadPost.length, postoutcome_exact: saveLoadPost.filter(s => s.sameText && s.sameFields).length,
      final: saveLoadFinal.length, final_exact: saveLoadFinal.filter(s => s.sameText && s.sameFields).length,
      all_exact: exact(saveLoad), records: saveLoad.map(s => ({ kind: s.kind, q: s.q, loadedQ: s.loadedQ, slot: s.slot, sameText: s.sameText, sameFields: s.sameFields, beforeHash: s.beforeHash, afterHash: s.afterHash }))
    },
    blockers: raw.blockers || [],
    blocked_case: (raw.blockers || []).length > 0,
    failures: raw.failures || [], page_errors: raw.pageErrors || [], console_errors: raw.consoleErrors || [],
    initial, final
  };
}
const runs = raws.map((r, i) => perRun(r, PANEL.cases[i]));
const sum = fn => runs.reduce((a, r) => a + fn(r), 0);
const blockersByLabel = {};
for (const r of runs) for (const b of r.blockers) blockersByLabel[b.label] = (blockersByLabel[b.label] || 0) + 1;
const campaignKinds = Object.fromEntries(KINDS.map(k => [k, sum(r => r.campaign_kinds[k] || 0)]));
const replayPath = path.join(DIR, "replay", "replay.json");
const replay = fs.existsSync(replayPath) ? JSON.parse(fs.readFileSync(replayPath, "utf8")) : null;
const summary = {
  schema: "republic-career-holdout-summary/1",
  mission: PANEL.mission,
  assignment_comment: PANEL.assignment_comment,
  generated_at: new Date().toISOString(),
  branch: "freebuff/career-holdout-1219",
  base: PANEL.base,
  source_base: PANEL.source_base,
  frozen_panel: { path: "docs/career-holdout/panel.json", sha256: shaFileLf(path.join(DIR, "panel.json")), frozen_at: PANEL.frozen_at, frozen_before_first_holdout_run: PANEL.frozen_before_first_holdout_run },
  artifact: {
    source_label: PANEL.artifact.source_label,
    kind: PANEL.artifact.kind,
    head: PANEL.base, source_base: PANEL.source_base,
    inherited_by: PANEL.artifact.inheritedBy,
    ch101_comparison: PANEL.artifact.ch101_comparison,
    ch106_comparison: PANEL.artifact.ch106_comparison,
    source_identity_in_runs: raws[0].artifact ? {
      entrySha256: raws[0].artifact.entrySha256, srcTreeSha256: raws[0].artifact.srcTreeSha256,
      srcJsFiles: raws[0].artifact.srcJsFiles, simJsSha256: raws[0].artifact.simJsSha256, careerJsSha256: raws[0].artifact.careerJsSha256,
      sourceBaseCommit: raws[0].artifact.sourceBaseCommit, baseCommit: raws[0].artifact.baseCommit
    } : null,
    all_runs_same_artifact: new Set(raws.map(r => JSON.stringify({ entry: r.artifact.entrySha256, src: r.artifact.srcTreeSha256, base: r.artifact.baseCommit, sourceBase: r.artifact.sourceBaseCommit }))).size === 1,
    all_runs_same_harness: new Set(raws.map(r => JSON.stringify(r.harness))).size === 1
  },
  harness: raws[0].harness,
  strict_gate: {
    module: "tools/qa/career-holdout/strict-gate.cjs",
    all_runs_budget_ok: runs.every(r => r.strict_budget.ok),
    all_runs_provenance_ok: runs.every(r => r.strict_provenance.ok),
    budget_rows_total: sum(r => r.budget_rows),
    inventory_quarters_total: sum(r => r.strict_budget.summary ? r.strict_budget.summary.inventory_quarters : 0),
    zero_action_rows_total: sum(r => r.strict_budget.summary ? r.strict_budget.summary.zero_action_rows.length : 0),
    budgets: runs.map(r => ({ id: r.id, ok: r.strict_budget.ok, errors: r.strict_budget.errors, summary: r.strict_budget.summary })),
    provenance: runs.map(r => ({ id: r.id, ok: r.strict_provenance.ok, errors: r.strict_provenance.errors, summary: r.strict_provenance.summary }))
  },
  policies: PANEL.policies,
  policy_schedule_budget: {
    same_budget_declared: PANEL.policies.common.same_schedule_budget,
    max_campaign_slots_per_quarter: PANEL.policies.common.max_campaign_slots_per_quarter,
    max_paid_buys_per_quarter: PANEL.policies.common.max_paid_buys_per_quarter,
    observed_max_scheduled_slots_any_case: Math.max(0, ...runs.map(r => r.max_scheduled_slots_in_a_quarter)),
    observed_max_paid_buys_any_case: Math.max(0, ...runs.map(r => r.max_paid_buys_in_a_quarter)),
    violations: sum(r => r.campaign_budget_violations),
    campaign_actions_total: campaignKinds
  },
  denominators: {
    panel_cases: runs.length, completed_runs: runs.filter(r => r.status === "completed").length,
    states: Array.from(new Set(runs.map(r => r.state))), parties: Array.from(new Set(runs.map(r => r.party))),
    starts: Array.from(new Set(runs.map(r => r.start))),
    path_classes: Array.from(new Set(runs.map(r => r.path_class))),
    quarters_declared_total: sum(r => r.max_quarters),
    quarters_observed_total: sum(r => r.quarters_recorded),
    timebox_minutes_per_case: PANEL.common.timebox_minutes_per_case,
    wizard_starts_attempted: runs.length, wizard_starts_achieved: runs.filter(r => r.wizard_ok).length,
    within_max_quarters: runs.filter(r => r.within_max_quarters).length,
    within_timebox: runs.filter(r => r.within_timebox).length,
    citizen_start_cases: runs.filter(r => r.start === "citizen").length,
    organizer_start_cases: runs.filter(r => r.start === "organizer").length,
    office_start_cases: runs.filter(r => r.start === "office").length,
    first_office_filings_passed: sum(r => r.first_office_registration_passed),
    first_office_wins: sum(r => r.first_office_wins),
    actual_target_registrations: sum(r => r.target_registrations),
    actual_target_wins: sum(r => r.target_wins),
    target_reached_cases: runs.filter(r => r.target_reached).map(r => r.id),
    target_not_reached_cases: runs.filter(r => !r.target_reached).map(r => r.id),
    actual_reentry_registrations: sum(r => r.reentry_registrations),
    actual_reentry_target_registrations: sum(r => r.reentry_target_registrations),
    actual_registrations_total: sum(r => r.registrations_passed),
    failed_registrations: sum(r => r.registrations_failed),
    natural_primary_contests: sum(r => r.primary_contests), natural_primary_wins: sum(r => r.primary_wins), natural_primary_losses: sum(r => r.primary_losses),
    natural_general_contests: sum(r => r.general_contests), natural_general_wins: sum(r => r.general_wins), natural_general_losses: sum(r => r.general_losses),
    eliminated_before_november: sum(r => r.eliminated_before_november),
    natural_offices_held: Array.from(new Set(runs.flatMap(r => r.natural_offices_held))),
    meaningful_campaign_actions_total: sum(r => r.meaningful_campaign_actions),
    paid_buys_total: sum(r => r.paid_buys),
    fundraise_actions_total: sum(r => r.fundraise_actions),
    blockers_recorded: sum(r => r.blockers.length), blockers_by_label: blockersByLabel, blocked_cases: runs.filter(r => r.blocked_case).map(r => r.id),
    authority_checks_attempted: sum(r => r.authority_checks), authority_checks_passed: sum(r => r.authority_passed),
    executive_authority_checks: sum(r => r.executive_authority.length),
    consequence_checks: sum(r => r.consequence_checks), consequence_checks_passed: sum(r => r.consequence_passed),
    save_load_midrun_attempted: sum(r => r.save_load.midrun), save_load_midrun_exact: sum(r => r.save_load.midrun_exact),
    save_load_postoutcome_attempted: sum(r => r.save_load.postoutcome), save_load_postoutcome_exact: sum(r => r.save_load.postoutcome_exact),
    save_load_final_attempted: sum(r => r.save_load.final), save_load_final_exact: sum(r => r.save_load.final_exact),
    save_load_all_exact_runs: runs.filter(r => r.save_load.all_exact).length,
    failures: sum(r => r.failures.length), page_errors: sum(r => r.page_errors.length), console_errors: sum(r => r.console_errors.length),
    forced_wins: 0, prepared_intent_excluded_from_wins: true, natural_wins_only: true
  },
  replay: replay ? { path: "docs/career-holdout/replay/replay.json", case_id: replay.case_id, all_match: replay.all_match, harness_unchanged: replay.harness_unchanged } : null,
  runs: runs.map(r => ({ ...r, raw_file: "docs/career-holdout/raw/" + r.id + ".json", raw_sha256: shaFileLf(rawFile(r.id)) })),
  notes: [
    "Each holdout case was started through the real character wizard with the frozen name, age, state, party, background, priorities, district, start and seed. No G/R writes, fixtures or simulation edits were used.",
    "Cases 9601 (citizen) and 9602 (community organizer) begin with no office (off=-1) and must win a real State House first office before working toward the declared higher target. Cases 9603/9604 begin as sitting State House legislators and work directly toward Governor / U.S. Senate. No appointed start exists in the wizard; none is claimed.",
    "All campaign actions were real UI clicks within the declared 2 scheduled slots and 2 paid campaign-fund buys per quarter. Strict budgets include zero-action active quarters and fail closed on missing/duplicate/unknown/underreported/overbudget data.",
    "Validated campaign and ballot clicks are real registration/eligibility observations; prepared intent, petition work and Fundraise clicks are never counted as wins.",
    "Natural outcomes include primary and general wins/losses/eliminations, first-office wins, re-entry and declared-target wins where they occurred. Zero outcomes were forced; unmet higher-office requirements remain recorded as blockers/targetChecks, not success.",
    "Save/load used the real Save and Load UI: mid-run slot 2 once while in a live filed campaign, post-outcome slot 3 after every natural player general election or office transition, and a final slot 3 check. Exact means both saveText() SHA-256 equality and key-field equality after load.",
    "Authority checks after natural transitions inspect real DOM/state surfaces. Executive budget/order/appointment controls are recorded only where visible/lawfully available in the Executive tab and are not exercised by this holdout.",
    "The artifact is the exact corrected #392 source inherited unchanged by #403 head 829f83b3, with legacy archive base 0cddf1f3. It is labeled distinct from CH101 and not conflated with CH106; no production file was edited."
  ]
};
fs.writeFileSync(path.join(DIR, "summary.json"), JSON.stringify(summary, null, 2) + "\n");
const cols = ["id", "state", "party", "seed", "start", "path_label", "target", "max_quarters", "status", "q_final", "within_max_quarters", "within_timebox", "browser_ms", "strict_budget_ok", "strict_provenance_ok", "office_initial", "office_final", "off_final", "law_count", "meaningful_campaign_actions", "fundraise_actions", "paid_buys", "max_scheduled_slots_in_a_quarter", "max_paid_buys_in_a_quarter", "first_office_registrations_passed", "first_office_wins", "target_registrations", "target_wins", "target_reached", "reentry_registrations", "primary_wins", "primary_losses", "general_wins", "general_losses", "eliminated_before_november", "save_load_all_exact", "authority_passed", "authority_checks", "blockers", "failures"];
const csv = [cols.join(",")].concat(runs.map(r => cols.map(c => {
  const map = {
    id: r.id, state: r.state, party: r.party, seed: r.seed, start: r.start, path_label: r.path_label, target: r.target,
    max_quarters: r.max_quarters, status: r.status, q_final: r.q_final, within_max_quarters: r.within_max_quarters,
    within_timebox: r.within_timebox, browser_ms: r.browser_ms, strict_budget_ok: r.strict_budget.ok, strict_provenance_ok: r.strict_provenance.ok,
    office_initial: r.office_initial, office_final: r.office_final, off_final: r.off_final, law_count: r.standards.law_count,
    meaningful_campaign_actions: r.meaningful_campaign_actions, fundraise_actions: r.fundraise_actions, paid_buys: r.paid_buys,
    max_scheduled_slots_in_a_quarter: r.max_scheduled_slots_in_a_quarter, max_paid_buys_in_a_quarter: r.max_paid_buys_in_a_quarter,
    first_office_registrations_passed: r.first_office_registration_passed, first_office_wins: r.first_office_wins,
    target_registrations: r.target_registrations, target_wins: r.target_wins, target_reached: r.target_reached,
    reentry_registrations: r.reentry_registrations, primary_wins: r.primary_wins, primary_losses: r.primary_losses,
    general_wins: r.general_wins, general_losses: r.general_losses, eliminated_before_november: r.eliminated_before_november,
    save_load_all_exact: r.save_load.all_exact, authority_passed: r.authority_passed, authority_checks: r.authority_checks,
    blockers: r.blockers.length, failures: r.failures.length
  };
  return String(map[c] ?? "");
})).join(",")).join("\n") + "\n";
fs.writeFileSync(path.join(DIR, "summary.csv"), csv);
console.log(JSON.stringify({
  cases: runs.length, states: summary.denominators.states, parties: summary.denominators.parties,
  strict_budget_ok: summary.strict_gate.all_runs_budget_ok, strict_provenance_ok: summary.strict_gate.all_runs_provenance_ok,
  denominators: summary.denominators,
  runs: runs.map(r => ({ id: r.id, status: r.status, q_final: r.q_final, start: r.start, final: r.office_final, off: r.off_final,
    regs: { first: r.first_office_registration_passed, target: r.target_registrations, reentry: r.reentry_registrations },
    wins: { first: r.first_office_wins, target: r.target_wins, primary: r.primary_wins, general: r.general_wins, losses: r.general_losses },
    target_reached: r.target_reached, strictBudget: r.strict_budget.ok, strictProv: r.strict_provenance.ok,
    saveExact: r.save_load.all_exact, failures: r.failures.length, pageErrors: r.page_errors.length, consoleErrors: r.console_errors.length }))
}, null, 2));
