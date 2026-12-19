"use strict";
// Summarize frozen CAREER-PATH-1219 browser runs. Counts only actions/outcomes actually observed in raw evidence.
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const ROOT = path.resolve(__dirname, "..", "..", "..");
const DIR = path.join(ROOT, "docs", "career-path");
const PANEL = JSON.parse(fs.readFileSync(path.join(DIR, "panel.json"), "utf8"));
const sha = s => crypto.createHash("sha256").update(s).digest("hex");
const read = p => fs.readFileSync(p);
const shaFileLf = p => sha(lfBuf(read(p)));
const lfBuf = b => Buffer.from(b.toString("utf8").replace(/\r\n/g, "\n"));
const rawFile = id => path.join(DIR, "raw", id + ".json");
const CASE_IDS = PANEL.cases.map(c => c.id);
for (const id of CASE_IDS) if (!fs.existsSync(rawFile(id))) { console.error("Missing raw run: " + id); process.exit(1); }
const raws = CASE_IDS.map(id => JSON.parse(read(rawFile(id)).toString("utf8")));
const KINDS = ["fundraise-campaign", "mobilize-field", "ads-record", "town-hall", "debate-prep", "endorsement-ask", "appearance"];
const MEANINGFUL = ["mobilize-field", "ads-record", "town-hall", "debate-prep", "endorsement-ask", "appearance"];

function perRun(raw, panelCase) {
  const kinds = Object.fromEntries(KINDS.map(k => [k, 0]));
  for (const c of raw.campaignActions || []) for (const d of c.did || []) kinds[d] = (kinds[d] || 0) + 1;
  const meaningful = MEANINGFUL.reduce((a, k) => a + (kinds[k] || 0), 0);
  const paid = (kinds["mobilize-field"] || 0) + (kinds["ads-record"] || 0);
  const mine = (raw.electionResults || []).filter(e => e.mine);
  const generalWins = mine.filter(e => e.playerWon);
  const generalLosses = mine.filter(e => e.onBallot && !e.playerWon);
  const eliminated = mine.filter(e => !e.onBallot);
  const transitions = raw.transitions || [];
  const higherOfficeWins = transitions.filter(t => t.kind === "office-transition" && t.to === "State Senator");
  const reentryWins = transitions.filter(t => t.kind === "won-office");
  const stateSenateFirstWin = generalWins.filter(e => e.offAfter === 3 && e.offBefore !== 3)[0] || null;
  const primaryWins = (raw.primaryResults || []).filter(p => p.won), primaryLosses = (raw.primaryResults || []).filter(p => p.lost);
  const targetChecks = raw.targetChecks || [];
  const budgetMaxScheduled = Math.max(0, ...(raw.campaignBudgetByQuarter || []).map(x => x.scheduledUsed || 0));
  const budgetMaxPaid = Math.max(0, ...(raw.campaignBudgetByQuarter || []).map(x => x.paidBuysUsed || 0));
  const budgetViolations = (raw.campaignBudgetByQuarter || []).filter(x => x.scheduledUsed > x.maxScheduled || x.paidBuysUsed > x.maxPaidBuys).length;
  const saveLoad = raw.saveLoad || [];
  const saveLoadMid = saveLoad.filter(s => s.kind === "mid-run");
  const saveLoadPost = saveLoad.filter(s => s.kind === "post-outcome");
  const saveLoadFinal = saveLoad.filter(s => s.kind === "final");
  const exact = xs => xs.every(s => s.sameText && s.sameFields);
  const initial = raw.initial, final = raw.final;
  const wizardOk = !!(initial && initial.state === panelCase.state && initial.party === panelCase.party && initial.name === panelCase.name && initial.off === 0 && initial.office === "State Representative" && initial.age === panelCase.age);
  return {
    id: raw.case.id, pair: raw.pair, policy: raw.policy, state: panelCase.state, party: panelCase.party, seed: panelCase.seed,
    profile: panelCase.profile, name: panelCase.name, age: panelCase.age, max_quarters: panelCase.max_quarters || PANEL.common.max_quarters,
    status: raw.status, q_start: initial ? initial.q : null, q_final: final ? final.q : null,
    quarters_recorded: (raw.quarters || []).length,
    within_max_quarters: !!(final && initial && final.q - initial.q === (panelCase.max_quarters || PANEL.common.max_quarters)),
    within_timebox: raw.browserMs <= PANEL.common.timebox_minutes_per_case * 60 * 1000,
    browser_ms: raw.browserMs,
    wizard_ok: wizardOk,
    office_initial: initial ? initial.office : null, off_initial: initial ? initial.off : null,
    office_final: final ? final.office : null, off_final: final ? final.off : null,
    standards: { law_count: final ? final.laws : null, cash_final: final ? final.cash : null, standing: final ? final.standing : null },
    campaign_kinds: kinds, meaningful_campaign_actions: meaningful, paid_buys: paid,
    fundraise_actions: kinds["fundraise-campaign"] || 0,
    campaign_quarters_with_actions: (raw.campaignActions || []).length,
    max_scheduled_slots_in_a_quarter: budgetMaxScheduled, max_paid_buys_in_a_quarter: budgetMaxPaid,
    campaign_budget_violations: budgetViolations,
    filings: (raw.filings || []).map(f => ({ q: f.q, kind: f.kind, k: f.k, yr: f.yr, via: f.via, passed: f.passed, prepActions: f.prepActions || [] })),
    target_registrations: (raw.registrations || []).filter(r => r.kind === "target" && r.passed).length,
    reentry_registrations: (raw.registrations || []).filter(r => r.kind === "reentry" && r.passed).length,
    registrations_passed: (raw.registrations || []).filter(r => r.passed).length,
    target_checks: {
      total: targetChecks.length,
      avail_true: targetChecks.filter(t => t.avail).length,
      ready_true: targetChecks.filter(t => t.ready).length,
      legal_true: targetChecks.filter(t => t.legal).length,
      first: targetChecks[0] ? { q: targetChecks[0].q, nextY: targetChecks[0].nextY, avail: targetChecks[0].avail, ready: targetChecks[0].ready, legal: targetChecks[0].legal, readyMissing: targetChecks[0].readyMissing, bal: targetChecks[0].bal } : null
    },
    ballot_prep_actions: (raw.ballotPrep || []).length,
    primary_contests: (raw.primaryResults || []).length,
    primary_wins: primaryWins.length, primary_losses: primaryLosses.length,
    primary_results: (raw.primaryResults || []).map(p => ({ yr: p.yr, k: p.k, won: p.won, lost: p.lost })),
    general_contests: mine.length,
    general_wins: generalWins.length, general_losses: generalLosses.length, eliminated_before_november: eliminated.length,
    general_results: mine.map(e => ({ q: e.q, yr: e.yr, k: e.k, campaignCh: e.campaignCh, campaignKey: e.campaignKey, w: e.w, wp: e.wp, playerWon: e.playerWon, onBallot: e.onBallot, myShare: e.myShare, offBefore: e.offBefore, offAfter: e.offAfter, officeAfter: e.officeAfter, cons: e.cons })),
    higher_office_wins: higherOfficeWins.length,
    state_senate_first_win_yr: stateSenateFirstWin ? stateSenateFirstWin.yr : null,
    reentry_wins: reentryWins.length,
    transitions: transitions.map(t => ({ q: t.q, kind: t.kind, from: t.from, to: t.to, offBefore: t.offBefore, offAfter: t.offAfter, campaignCh: t.campaignCh, campaignK: t.campaignK, car: t.car })),
    natural_offices_held: Array.from(new Set([initial && initial.office, ...transitions.filter(t => t.offAfter >= 0).map(t => t.to)].filter(Boolean))),
    consequence_checks: (raw.consequenceChecks || []).length,
    consequence_passed: (raw.consequenceChecks || []).filter(c => c.passed).length,
    authority_checks: (raw.authorityChecks || []).length,
    authority_passed: (raw.authorityChecks || []).filter(a => a.passed).length,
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
const pairs = [];
for (const pair of Array.from(new Set(PANEL.cases.map(c => c.pair)))) {
  const o = runs.find(r => r.pair === pair && r.policy === "ordinary"), r = runs.find(r => r.pair === pair && r.policy === "reasonable");
  const pick = x => ({ id: x.id, state: x.state, party: x.party, seed: x.seed, profile: x.profile, status: x.status,
    meaningful_campaign_actions: x.meaningful_campaign_actions, campaign_kinds: x.campaign_kinds, fundraise_actions: x.fundraise_actions,
    higher_office_won: x.higher_office_wins > 0, state_senate_first_win_yr: x.state_senate_first_win_yr,
    primary_wins: x.primary_wins, primary_losses: x.primary_losses, general_wins: x.general_wins, general_losses: x.general_losses, eliminated_before_november: x.eliminated_before_november,
    reentry_wins: x.reentry_wins, registrations_passed: x.registrations_passed, law_count: x.standards.law_count,
    final_office: x.office_final, final_off: x.off_final, save_load_all_exact: x.save_load.all_exact, authority_passed: x.authority_passed, authority_checks: x.authority_checks });
  const po = pick(o), pr = pick(r);
  pairs.push({ pair, state: o.state, party: o.party, seed: o.seed, profile: o.profile, ordinary: po, reasonable: pr,
    deltas: {
      meaningful_campaign_actions: pr.meaningful_campaign_actions - po.meaningful_campaign_actions,
      higher_office_won: (pr.higher_office_won ? 1 : 0) - (po.higher_office_won ? 1 : 0),
      state_senate_first_win_yr: pr.state_senate_first_win_yr == null ? null : (po.state_senate_first_win_yr == null ? pr.state_senate_first_win_yr - 0 : pr.state_senate_first_win_yr - po.state_senate_first_win_yr),
      general_wins: pr.general_wins - po.general_wins,
      law_count: (pr.law_count || 0) - (po.law_count || 0)
    }
  });
}
const sum = fn => runs.reduce((a, r) => a + fn(r), 0);
const blockersByLabel = {};
for (const r of runs) for (const b of r.blockers) blockersByLabel[b.label] = (blockersByLabel[b.label] || 0) + 1;
const campaignKindsByPolicy = {};
for (const p of ["ordinary", "reasonable"]) {
  campaignKindsByPolicy[p] = Object.fromEntries(KINDS.map(k => [k, runs.filter(r => r.policy === p).reduce((a, r) => a + (r.campaign_kinds[k] || 0), 0)]));
  campaignKindsByPolicy[p].meaningful_total = MEANINGFUL.reduce((a, k) => a + campaignKindsByPolicy[p][k], 0);
}
const summary = {
  schema: "republic-career-path-summary/1",
  mission: PANEL.mission,
  assignment_comment: PANEL.assignment_comment,
  generated_at: new Date().toISOString(),
  branch: PANEL.branch,
  base: PANEL.base,
  frozen_panel: { path: "docs/career-path/panel.json", sha256: shaFileLf(path.join(DIR, "panel.json")), frozen_at: PANEL.frozen_at },
  artifact: { source_label: PANEL.artifact.source_label, head: PANEL.artifact.head, base: PANEL.artifact.base, ch101_comparison: PANEL.artifact.ch101_comparison,
    source_identity_in_runs: runs[0].initial ? { entrySha256: raws[0].artifact.entrySha256, srcTreeSha256: raws[0].artifact.srcTreeSha256, srcJsFiles: raws[0].artifact.srcJsFiles, simJsSha256: raws[0].artifact.simJsSha256, careerJsSha256: raws[0].artifact.careerJsSha256 } : null,
    all_runs_same_artifact: new Set(raws.map(r => JSON.stringify({ entry: r.artifact.entrySha256, src: r.artifact.srcTreeSha256, base: r.artifact.baseCommit }))).size === 1,
    all_runs_same_harness: new Set(raws.map(r => JSON.stringify(r.harness))).size === 1 },
  harness: raws[0].harness,
  policies: PANEL.policies,
  policy_schedule_budget: {
    same_budget_declared: PANEL.policies.common.same_schedule_budget,
    max_campaign_slots_per_quarter: PANEL.policies.common.max_campaign_slots_per_quarter,
    max_paid_buys_per_quarter: PANEL.policies.common.max_paid_buys_per_quarter,
    observed_max_scheduled_slots_any_case: Math.max(0, ...runs.map(r => r.max_scheduled_slots_in_a_quarter)),
    observed_max_paid_buys_any_case: Math.max(0, ...runs.map(r => r.max_paid_buys_in_a_quarter)),
    violations: sum(r => r.campaign_budget_violations),
    campaign_actions_by_policy: campaignKindsByPolicy
  },
  denominators: {
    panel_pairs: pairs.length, panel_runs: runs.length,
    states: Array.from(new Set(runs.map(r => r.state))), parties: Array.from(new Set(runs.map(r => r.party))),
    profiles: Array.from(new Set(runs.map(r => r.profile))),
    quarters_declared_per_case: PANEL.common.max_quarters, quarters_declared_total: runs.length * PANEL.common.max_quarters,
    quarters_observed_total: sum(r => r.quarters_recorded),
    timebox_minutes_per_case: PANEL.common.timebox_minutes_per_case,
    wizard_starts_attempted: runs.length, wizard_starts_achieved: runs.filter(r => r.wizard_ok).length,
    completed_runs: runs.filter(r => r.status === "completed").length,
    within_max_quarters: runs.filter(r => r.within_max_quarters).length,
    within_timebox: runs.filter(r => r.within_timebox).length,
    target_state_senate_checks: sum(r => r.target_checks.total),
    target_checks_avail_true: sum(r => r.target_checks.avail_true),
    target_checks_ready_true: sum(r => r.target_checks.ready_true),
    actual_target_registrations: sum(r => r.target_registrations),
    actual_reentry_registrations: sum(r => r.reentry_registrations),
    actual_registrations_total: sum(r => r.registrations_passed),
    natural_primary_contests: sum(r => r.primary_contests),
    natural_primary_wins: sum(r => r.primary_wins),
    natural_primary_losses: sum(r => r.primary_losses),
    natural_general_contests: sum(r => r.general_contests),
    natural_general_wins: sum(r => r.general_wins),
    natural_general_losses: sum(r => r.general_losses),
    eliminated_before_november: sum(r => r.eliminated_before_november),
    natural_higher_office_wins: sum(r => r.higher_office_wins),
    natural_reentry_wins: sum(r => r.reentry_wins),
    natural_office_coverage: {
      offices: Array.from(new Set(runs.flatMap(r => r.natural_offices_held))).filter(o => o !== "Former official"),
      state_senate_reached_runs: runs.filter(r => r.higher_office_wins > 0).length,
      state_senate_reached_cases: runs.filter(r => r.higher_office_wins > 0).map(r => r.id),
      state_house_initial_or_reentry_runs: runs.filter(r => r.natural_offices_held.includes("State Representative")).length
    },
    state_senate_new_office_wins_by_policy: { ordinary: runs.filter(r => r.policy === "ordinary").reduce((a, r) => a + r.higher_office_wins, 0), reasonable: runs.filter(r => r.policy === "reasonable").reduce((a, r) => a + r.higher_office_wins, 0) },
    meaningful_campaign_actions: { ordinary: campaignKindsByPolicy.ordinary.meaningful_total, reasonable: campaignKindsByPolicy.reasonable.meaningful_total, total: sum(r => r.meaningful_campaign_actions) },
    blockers_recorded: sum(r => r.blockers.length),
    blockers_by_label: blockersByLabel,
    blocked_cases: runs.filter(r => r.blocked_case).length,
    blocked_case_ids: runs.filter(r => r.blocked_case).map(r => r.id),
    authority_checks_attempted: sum(r => r.authority_checks), authority_checks_passed: sum(r => r.authority_passed),
    consequence_checks: sum(r => r.consequence_checks), consequence_checks_passed: sum(r => r.consequence_passed),
    save_load_midrun_attempted: sum(r => r.save_load.midrun), save_load_midrun_exact: sum(r => r.save_load.midrun_exact),
    save_load_postoutcome_attempted: sum(r => r.save_load.postoutcome), save_load_postoutcome_exact: sum(r => r.save_load.postoutcome_exact),
    save_load_final_attempted: sum(r => r.save_load.final), save_load_final_exact: sum(r => r.save_load.final_exact),
    save_load_all_exact_runs: runs.filter(r => r.save_load.all_exact).length,
    failures: sum(r => r.failures.length), page_errors: sum(r => r.page_errors.length), console_errors: sum(r => r.console_errors.length),
    forced_wins: 0, prepared_intent_excluded_from_wins: true,
    natural_wins_only: true
  },
  pairs,
  runs: runs.map(r => ({ ...r, raw_file: "docs/career-path/raw/" + r.id + ".json", raw_sha256: shaFileLf(rawFile(r.id)) })),
  notes: [
    "Each case was started through the real character wizard with the frozen name, age, state, party, background, priorities, district and seed. No G/R writes or fixtures were used.",
    "All campaign actions were real UI clicks within the declared 2 scheduled slots and 2 paid buys per quarter. Ordinary only used real Fundraise clicks; reasonable-legal also used paid field/ads, visible-predicate endorsements, debate prep, positive town-hall previews and least-covered-bloc appearances.",
    "Validated campaign and ballot clicks are real registration/eligibility observations; prepared intent, petition work and Fundraise clicks are never counted as wins.",
    "Natural outcomes include primary and general wins/losses/eliminations, one natural special-election re-entry in NC ordinary, State House re-entry wins and State Senate new-office wins. Zero outcomes were forced.",
    "Save/load used the real Save and Load UI: mid-run slot 2 once while in a live filed campaign, post-outcome slot 3 after every natural player general election or office transition, and a final slot 3 check. Exact means both saveText() SHA-256 equality and key-field equality after load.",
    "Blocked cases are recorded from visible eligibility/readiness/budget/calendar limits (for example State Senate off-ballot years, readiness gaps or ballot access); no threshold, RNG, state, clock or simulation edit was made.",
    "The requested CH101 comparison SHA was not available on origin (GitHub API 422). These results use the exact corrected #392 source and are labeled distinct from CH101."
  ]
};
fs.writeFileSync(path.join(DIR, "summary.json"), JSON.stringify(summary, null, 2) + "\n");
const cols = ["id", "pair", "policy", "state", "party", "seed", "profile", "max_quarters", "status", "q_final", "within_max_quarters", "within_timebox", "browser_ms", "office_initial", "office_final", "off_final", "law_count", "meaningful_campaign_actions", "fundraise_actions", "paid_buys", "max_scheduled_slots_in_a_quarter", "max_paid_buys_in_a_quarter", "target_registrations", "reentry_registrations", "primary_wins", "primary_losses", "general_wins", "general_losses", "eliminated_before_november", "higher_office_wins", "reentry_wins", "state_senate_first_win_yr", "save_load_all_exact", "authority_passed", "authority_checks", "blockers", "failures"];
const csv = [cols.join(",")].concat(runs.map(r => cols.map(c => {
  const map = { id: r.id, pair: r.pair, policy: r.policy, state: r.state, party: r.party, seed: r.seed, profile: r.profile, max_quarters: r.max_quarters, status: r.status, q_final: r.q_final, within_max_quarters: r.within_max_quarters, within_timebox: r.within_timebox, browser_ms: r.browser_ms, office_initial: r.office_initial, office_final: r.office_final, off_final: r.off_final, law_count: r.standards.law_count, meaningful_campaign_actions: r.meaningful_campaign_actions, fundraise_actions: r.fundraise_actions, paid_buys: r.paid_buys, max_scheduled_slots_in_a_quarter: r.max_scheduled_slots_in_a_quarter, max_paid_buys_in_a_quarter: r.max_paid_buys_in_a_quarter, target_registrations: r.target_registrations, reentry_registrations: r.reentry_registrations, primary_wins: r.primary_wins, primary_losses: r.primary_losses, general_wins: r.general_wins, general_losses: r.general_losses, eliminated_before_november: r.eliminated_before_november, higher_office_wins: r.higher_office_wins, reentry_wins: r.reentry_wins, state_senate_first_win_yr: r.state_senate_first_win_yr, save_load_all_exact: r.save_load.all_exact, authority_passed: r.authority_passed, authority_checks: r.authority_checks, blockers: r.blockers.length, failures: r.failures.length };
  return String(map[c] ?? "");
})).join(",")).join("\n") + "\n";
fs.writeFileSync(path.join(DIR, "summary.csv"), csv);
console.log(JSON.stringify({ pairs: pairs.length, runs: runs.length, denominators: summary.denominators, campaign_actions_by_policy: campaignKindsByPolicy, pairs_summary: pairs.map(p => ({ pair: p.pair, ordinary: { meaningful: p.ordinary.meaningful_campaign_actions, higher: p.ordinary.higher_office_won, firstSS: p.ordinary.state_senate_first_win_yr, GenW: p.ordinary.general_wins, GenL: p.ordinary.general_losses, laws: p.ordinary.law_count, final: p.ordinary.final_office }, reasonable: { meaningful: p.reasonable.meaningful_campaign_actions, higher: p.reasonable.higher_office_won, firstSS: p.reasonable.state_senate_first_win_yr, GenW: p.reasonable.general_wins, GenL: p.reasonable.general_losses, laws: p.reasonable.law_count, final: p.reasonable.final_office } })) }, null, 2));
