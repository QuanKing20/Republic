"use strict";
// CAREER-PATH-1219 evidence validation: exact hashes, frozen panel, browser runs, paired policies, save/load, authority, replay and receipts.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path"), crypto = require("crypto");
const ROOT = path.resolve(__dirname, ".."), DIR = path.join(ROOT, "docs", "career-path");
const shaFile = p => crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");
const lfShaFile = p => crypto.createHash("sha256").update(Buffer.from(fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n"))).digest("hex");
const readJson = p => JSON.parse(fs.readFileSync(p, "utf8"));
const panel = readJson(path.join(DIR, "panel.json"));
const summary = readJson(path.join(DIR, "summary.json"));
const replay = readJson(path.join(DIR, "replay", "replay.json"));
const receipts = readJson(path.join(DIR, "receipts.json"));
const hosted = readJson(path.join(DIR, "career-fix-hosted.json"));
const screenshots = readJson(path.join(DIR, "screenshots.json"));
const raw = id => readJson(path.join(DIR, "raw", id + ".json"));
const raws = panel.cases.map(c => raw(c.id));
const ranks = { "fundraise-campaign": 0, "mobilize-field": 1, "ads-record": 1, "town-hall": 1, "debate-prep": 1, "endorsement-ask": 1, "appearance": 1 };
const meaningfulKinds = Object.keys(ranks).filter(k => ranks[k]);
const add = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; };
const counts = raw => {
  const k = Object.fromEntries(Object.keys(ranks).map(x => [x, 0]));
  for (const c of raw.campaignActions || []) for (const d of c.did || []) k[d] = (k[d] || 0) + 1;
  return k;
};
const meaningful = raw => meaningfulKinds.reduce((a, k) => a + counts(raw)[k], 0);

test("frozen panel is valid, paired, multi-state, multi-party and predeclared", () => {
  assert.equal(panel.schema, "republic-career-path-panel/1");
  assert.equal(panel.mission, "CAREER-PATH-1219");
  assert.equal(panel.assignment_comment, 7873751269);
  assert.equal(panel.branch, "freebuff/career-path-lab-1219");
  assert.equal(panel.base, "0cddf1f3668faed4cb400635870d2a4b8f502d06");
  assert.equal(panel.cases.length, 8);
  assert.equal(new Set(panel.cases.map(c => c.pair)).size, 4);
  assert.ok(new Set(panel.cases.map(c => c.state)).size >= 4);
  assert.deepEqual(Array.from(new Set(panel.cases.map(c => c.party))).sort(), ["D", "R"]);
  assert.ok(new Set(panel.cases.map(c => c.profile)).size >= 4);
  assert.ok(new Set(panel.cases.map(c => c.name)).size >= 4);
  assert.equal(panel.common.max_quarters, 48);
  assert.ok(panel.common.max_quarters >= 40 && panel.common.max_quarters <= 60);
  assert.ok(panel.common.timebox_minutes_per_case > 0 && panel.common.timebox_minutes_per_case <= 30);
  assert.equal(panel.common.max_campaign_slots_per_quarter, panel.policies.common.max_campaign_slots_per_quarter);
  assert.equal(panel.common.max_paid_buys_per_quarter, panel.policies.common.max_paid_buys_per_quarter);
  assert.equal(panel.policies.common.same_schedule_budget, true);
  assert.ok(panel.policies.ordinary && panel.policies.reasonable);
  for (const pair of new Set(panel.cases.map(c => c.pair))) {
    const xs = panel.cases.filter(c => c.pair === pair);
    assert.equal(xs.length, 2);
    assert.deepEqual(xs.map(x => x.policy).sort(), ["ordinary", "reasonable"]);
    const o = xs.find(x => x.policy === "ordinary"), r = xs.find(x => x.policy === "reasonable");
    for (const k of ["pair", "state", "party", "seed", "name", "age", "background", "priorities", "district", "start", "target", "max_quarters", "profile"]) assert.deepEqual(o[k], r[k], "pair mismatch " + pair + " " + k);
  }
  assert.equal(new Set(panel.cases.map(c => c.id)).size, panel.cases.length);
  assert.equal(panel.artifact.head, panel.base);
  assert.equal(panel.artifact.ch101_comparison.available, false);
  assert.equal(panel.artifact.ch101_comparison.label_distinct, true);
  assert.equal(panel.artifact.ch101_comparison.expected_sha, "c0db3b221d2ae8f4ca5bcbf9212dae0289f29099ddb1735aefa274edd9ae7a39");
  for (const c of panel.cases) {
    assert.equal(c.start, "office");
    assert.equal(c.district, "safe");
    assert.equal(c.target, "ss");
    assert.equal(c.max_quarters, 48);
    assert.ok(["D", "R"].includes(c.party));
    assert.ok(["CA", "TX", "OH", "NC"].includes(c.state));
  }
});

test("every raw run has exact provenance, clean browser execution and a completed 48-quarter wizard start", () => {
  assert.equal(raws.length, 8);
  const entryHashes = new Set(raws.map(r => r.artifact.entrySha256)), treeHashes = new Set(raws.map(r => r.artifact.srcTreeSha256)), harnessHashes = new Set(raws.map(r => r.harness.sha256));
  assert.equal(entryHashes.size, 1, "all runs must use the same entry artifact");
  assert.equal(treeHashes.size, 1, "all runs must use the same source tree artifact");
  assert.equal(harnessHashes.size, 1, "all runs must use the same harness");
  const currentHarnessSha = lfShaFile(path.join(ROOT, "tools/qa/career-path/career-path.cjs"));
  assert.equal([...harnessHashes][0], currentHarnessSha);
  assert.equal([...harnessHashes][0], receipts.provenance.files.harness.sha256);
  const currentPanelSha = lfShaFile(path.join(DIR, "panel.json"));
  assert.equal(currentPanelSha, summary.frozen_panel.sha256);
  assert.equal(currentPanelSha, receipts.provenance.files.panel.sha256);
  assert.ok(panel.frozen_at < raws[0].startedAt, "panel freeze must precede final runs");
  for (let i = 0; i < raws.length; i++) {
    const r = raws[i], c = panel.cases[i];
    assert.equal(r.case.id, c.id); assert.equal(r.policy, c.policy); assert.equal(r.pair, c.pair);
    assert.equal(r.status, "completed", c.id);
    assert.equal(r.failures.length, 0, c.id + " failures");
    assert.equal(r.pageErrors.length, 0, c.id + " page errors");
    assert.equal(r.consoleErrors.length, 0, c.id + " console errors");
    assert.equal(r.frozenPanelSha256, currentPanelSha);
    assert.equal(r.artifact.baseCommit, panel.base);
    assert.equal(r.artifact.ch101Comparison.available, false);
    assert.equal(r.artifact.ch101Comparison.label_distinct, true);
    assert.equal(r.initial.state, c.state); assert.equal(r.initial.party, c.party); assert.equal(r.initial.name, c.name); assert.equal(r.initial.age, c.age);
    assert.equal(r.initial.off, 0); assert.equal(r.initial.office, "State Representative");
    const start = r.milestones.wizardStart;
    assert.equal(start.state, c.state); assert.equal(start.party, c.party); assert.equal(start.name, c.name); assert.equal(start.age, c.age);
    assert.equal(start.background, c.background); assert.deepEqual(start.priorities, c.priorities); assert.equal(start.seed, c.seed);
    assert.equal(start.office, "State Representative"); assert.equal(start.off, 0);
    assert.equal(r.quarters.length, 48, c.id + " quarter records");
    assert.equal(r.final.q - r.initial.q, 48); assert.equal(r.final.q, 48);
    assert.ok(r.browserMs > 0 && r.browserMs <= panel.common.timebox_minutes_per_case * 60 * 1000, c.id + " timebox");
    assert.ok(r.actions.length > 300, c.id + " real UI actions");
    assert.ok(r.milestones.firstTargetFiling && r.milestones.firstTargetFiling.passed, c.id + " natural target filing");
    assert.ok(r.targetChecks.length > 0 && r.blockers.length > 0, c.id + " evidence of checks/blockers");
  }
});

test("policy budgets are identical and real campaign actions differ honestly", () => {
  for (const r of raws) {
    for (const b of r.campaignBudgetByQuarter) {
      assert.ok(b.scheduledUsed <= 2, r.case.id + " scheduled slots q" + b.q);
      assert.ok(b.paidBuysUsed <= 2, r.case.id + " paid buys q" + b.q);
      assert.equal(b.maxScheduled, 2); assert.equal(b.maxPaidBuys, 2);
    }
    const k = counts(r);
    const m = meaningful(r);
    if (r.policy === "ordinary") {
      assert.equal(m, 0, r.case.id + " ordinary policy must not use meaningful campaign actions");
      assert.ok(k["fundraise-campaign"] > 0, r.case.id + " ordinary must use real campaign fundraise");
      for (const kk of meaningfulKinds) assert.equal(k[kk], 0);
      assert.ok(r.campaignBudgetByQuarter.every(b => b.paidBuysUsed === 0), r.case.id + " ordinary paid buys");
    } else {
      assert.ok(m > 0, r.case.id + " reasonable policy must use meaningful real actions");
      assert.ok(k["mobilize-field"] > 0 || k["ads-record"] > 0, r.case.id + " reasonable paid mobilization/ads");
      assert.ok(k["endorsement-ask"] + k["debate-prep"] + k["town-hall"] + k["appearance"] > 0, r.case.id + " reasonable scheduled actions");
    }
  }
  const ordinaryMeaningful = raws.filter(r => r.policy === "ordinary").reduce((a, r) => a + meaningful(r), 0);
  const reasonableMeaningful = raws.filter(r => r.policy === "reasonable").reduce((a, r) => a + meaningful(r), 0);
  assert.equal(ordinaryMeaningful, 0);
  assert.ok(reasonableMeaningful > 0);
  assert.equal(summary.denominators.meaningful_campaign_actions.ordinary, ordinaryMeaningful);
  assert.equal(summary.denominators.meaningful_campaign_actions.reasonable, reasonableMeaningful);
  assert.equal(summary.policy_schedule_budget.violations, 0);
  assert.ok(summary.policy_schedule_budget.observed_max_scheduled_slots_any_case <= 2);
  assert.ok(summary.policy_schedule_budget.observed_max_paid_buys_any_case <= 2);
  assert.equal(receipts.budget.max_campaign_slots_per_quarter, 2);
  assert.equal(receipts.budget.max_paid_buys_per_quarter, 2);
  assert.equal(receipts.budget.observed_max_scheduled_slots_any_case, summary.policy_schedule_budget.observed_max_scheduled_slots_any_case);
  assert.equal(receipts.budget.observed_max_paid_buys_any_case, summary.policy_schedule_budget.observed_max_paid_buys_any_case);
});

test("ballot access, registrations and blockers are real, lawful and never prepared-intent wins", () => {
  for (const r of raws) {
    assert.ok(r.filings.filter(f => f.kind === "target").length >= 1, r.case.id + " target filing");
    assert.ok(r.registrations.filter(x => x.kind === "target" && x.passed).length >= 1, r.case.id + " target registration");
    for (const f of r.filings) {
      assert.equal(f.passed, true, r.case.id + " filing passed");
      assert.ok(f.registration && f.registration.passed, r.case.id + " registration linked");
      assert.ok(f.yr > 0 && f.q >= 0);
      if (r.policy === "ordinary" || r.policy === "reasonable") assert.ok(["party", "petition", "fee"].includes(f.via) || f.via === null);
    }
    for (const reg of r.registrations) {
      assert.equal(reg.passed, true);
      for (const [k, v] of Object.entries(reg.checks)) assert.equal(v, true, r.case.id + " registration check " + k);
      assert.ok(reg.after.campaign && reg.after.campaign.inRace && reg.after.campaign.fl === 1);
      assert.ok(reg.after.campaign.id > 0);
      assert.ok(reg.checks.notIntentOnly);
    }
    assert.ok(r.targetChecks.some(t => t.avail === true));
    assert.ok(r.targetChecks.some(t => t.ready === true));
    for (const t of r.targetChecks) {
      if (t.ready && !t.legal) assert.ok(t.bal && typeof t.bal.ok === "boolean");
    }
    for (const b of r.blockers) {
      assert.match(b.label, /ss|target|re-entry/);
      assert.ok(b.why && b.why.length > 0);
    }
    assert.ok(r.ballotPrep.length >= 0);
    assert.equal(r.registrations.filter(x => x.kind === "reentry" && x.passed).length, r.filings.filter(f => f.kind === "reentry" && f.passed).length);
    assert.equal(summary.runs.find(x => x.id === r.case.id).target_registrations, r.registrations.filter(x => x.kind === "target" && x.passed).length);
  }
  const totalTarget = raws.reduce((a, r) => a + r.registrations.filter(x => x.kind === "target" && x.passed).length, 0);
  const totalReentry = raws.reduce((a, r) => a + r.registrations.filter(x => x.kind === "reentry" && x.passed).length, 0);
  assert.equal(summary.denominators.actual_target_registrations, totalTarget);
  assert.equal(summary.denominators.actual_reentry_registrations, totalReentry);
  assert.equal(receipts.results.actual_target_registrations, totalTarget);
  assert.equal(receipts.results.actual_reentry_registrations, totalReentry);
});

test("elections and consequences are natural, honest and consistent with offices and re-entry", () => {
  let primaryWins = 0, primaryLosses = 0, genWins = 0, genLosses = 0, elim = 0, higher = 0, reentry = 0;
  for (const r of raws) {
    const mine = r.electionResults.filter(e => e.mine);
    assert.equal(r.consequenceChecks.length, mine.length, r.case.id + " consequence count");
    for (const c of r.consequenceChecks) assert.equal(c.passed, true, r.case.id + " consequence passed");
    for (const e of mine) {
      assert.ok(e.uiText && e.uiText.length > 20, r.case.id + " rendered night text");
      assert.ok(e.uiTextHash && e.uiTextHash.length === 64);
      assert.equal(e.onBallot, e.myShare != null);
      if (e.playerWon) assert.equal(e.onBallot, true, "a winner must be on the ballot");
      if (!e.onBallot) { assert.equal(r.primaryResults.some(p => p.yr === e.yr && p.k === e.k && p.lost), true, "eliminated candidate must have lost the primary"); }
      if (e.playerWon) assert.match(e.cons, /sworn in|President of the United States/);
      if (e.offBefore >= 0 && !e.playerWon && e.offAfter < 0) {
        assert.doesNotMatch(e.cons, /You keep your current office\./);
        assert.doesNotMatch(e.uiText, /You keep your current office\./);
        assert.match(e.cons, /Your current office was also on the ballot/);
        assert.match(e.uiText, /Your current office was also on the ballot/);
      }
    }
    for (const p of r.primaryResults) { if (p.won) primaryWins++; if (p.lost) primaryLosses++; }
    for (const e of mine) { if (e.playerWon) genWins++; else if (e.onBallot) genLosses++; else elim++; }
    const ho = r.transitions.filter(t => t.kind === "office-transition" && t.to === "State Senator");
    const re = r.transitions.filter(t => t.kind === "won-office");
    higher += ho.length; reentry += re.length;
    if (r.transitions.some(t => t.offAfter === 3)) assert.ok(r.electionResults.some(e => e.mine && e.playerWon && e.offAfter === 3));
    if (re.length) assert.ok(re.every(t => t.to === "State Representative" && t.offBefore < 0 && t.offAfter >= 0));
    assert.ok(mine.some(e => e.yr === 2028 || e.yr === 2029 || e.yr >= 2028), "natural election history exists");
  }
  assert.ok(primaryLosses > 0, "natural primary loss required");
  assert.ok(genLosses > 0, "natural on-ballot general loss required");
  assert.ok(elim > 0, "natural elimination before November observed");
  assert.ok(higher > 0, "natural higher-office wins required");
  assert.ok(reentry > 0, "natural re-entry wins required");
  assert.equal(summary.denominators.natural_primary_wins, primaryWins);
  assert.equal(summary.denominators.natural_primary_losses, primaryLosses);
  assert.equal(summary.denominators.natural_general_wins, genWins);
  assert.equal(summary.denominators.natural_general_losses, genLosses);
  assert.equal(summary.denominators.eliminated_before_november, elim);
  assert.equal(summary.denominators.natural_higher_office_wins, higher);
  assert.equal(summary.denominators.natural_reentry_wins, reentry);
  assert.equal(summary.denominators.natural_general_contests, genWins + genLosses + elim);
  assert.equal(summary.denominators.natural_primary_contests, primaryWins + primaryLosses);
  assert.equal(summary.denominators.forced_wins, 0);
  assert.equal(summary.denominators.prepared_intent_excluded_from_wins, true);
  assert.equal(receipts.results.natural_higher_office_wins, higher);
  assert.equal(receipts.results.natural_reentry_wins, reentry);
});

test("save/load is exact through real UI at mid-run, post-outcome and final", () => {
  for (const r of raws) {
    const sl = r.saveLoad;
    const mid = sl.filter(s => s.kind === "mid-run"), post = sl.filter(s => s.kind === "post-outcome"), fin = sl.filter(s => s.kind === "final");
    assert.equal(mid.length, 1, r.case.id + " one mid-run save/load");
    assert.ok(post.length >= r.electionResults.filter(e => e.mine).length, r.case.id + " post-outcome save/load at least each natural general contest");
    assert.equal(fin.length, 1, r.case.id + " final save/load");
    for (const s of sl) {
      assert.ok(s.slot === 2 || s.slot === 3);
      if (s.kind === "mid-run") assert.equal(s.slot, 2); else assert.equal(s.slot, 3);
      assert.equal(s.sameText, true, r.case.id + " saveText exact " + s.kind + " q" + s.q);
      assert.equal(s.sameFields, true, r.case.id + " key fields exact " + s.kind + " q" + s.q);
      assert.equal(s.beforeHash, s.afterHash);
      assert.equal(s.loadedQ, s.q);
      assert.ok(s.advancedQ > s.q, "a real quarter was advanced before Load");
      assert.equal(s.before.q, s.q); assert.equal(s.after.q, s.q);
      assert.deepEqual(s.before.campaign, s.after.campaign);
      assert.equal(s.before.office, s.after.office); assert.equal(s.before.off, s.after.off);
      assert.equal(s.beforeHash.length, 64);
    }
    assert.ok(mid[0].q > 0 && mid[0].q < 48 && mid[0].campaign, "mid-run while in a live campaign");
    assert.equal(summary.runs.find(x => x.id === r.case.id).save_load.all_exact, true);
    assert.equal(receipts.raw_runs.find(x => x.id === r.case.id).save_load.all_exact, true);
  }
  assert.equal(summary.denominators.save_load_midrun_attempted, 8);
  assert.equal(summary.denominators.save_load_midrun_exact, 8);
  assert.equal(summary.denominators.save_load_postoutcome_attempted, summary.denominators.save_load_postoutcome_exact);
  assert.ok(summary.denominators.save_load_postoutcome_attempted >= 45);
  assert.equal(summary.denominators.save_load_final_attempted, 8);
  assert.equal(summary.denominators.save_load_final_exact, 8);
  assert.equal(summary.denominators.save_load_all_exact_runs, 8);
  assert.equal(summary.denominators.save_load_postoutcome_attempted, receipts.results.save_load_postoutcome_attempted);
});

test("new office, leaving office and re-entry authority checks all pass in state and DOM", () => {
  let total = 0, passed = 0;
  for (const r of raws) {
    assert.ok(r.authorityChecks.length >= 1, r.case.id + " authority checked");
    for (const a of r.authorityChecks) {
      total++; if (a.passed) passed++;
      assert.equal(a.passed, true, r.case.id + " authority " + a.trigger.kind + " -> " + a.trigger.to);
      for (const [k, v] of Object.entries(a.checks)) assert.equal(v, true, r.case.id + " authority check " + k);
      if (a.trigger.offAfter >= 0) {
        assert.equal(a.checks.memberInChamber, true);
        assert.equal(a.checks.introOptsHasChamber, true);
        assert.equal(a.checks.draftingSelectHasChamber, true);
        assert.equal(a.checks.chamberTabHasChamber, true);
        if (a.trigger.to === "State Senator") assert.equal(a.checks.committeesAssigned, true);
        assert.ok(a.state.chamber === "SS" || a.state.chamber === "SH");
        assert.ok(a.dom.chamberTabs.includes(a.targetChamber));
        assert.ok(a.dom.draftingChambers.some(x => x.value === a.targetChamber));
      } else {
        assert.equal(a.state.memberInChamber, false);
        assert.equal(a.state.chamber, null);
        assert.equal(a.checks.noChamberWhileOut, true);
      }
    }
    if (r.transitions.some(t => t.kind === "office-transition" && t.to === "State Senator")) {
      const a = r.authorityChecks.find(x => x.trigger.to === "State Senator");
      assert.ok(a && a.passed && a.trigger.offAfter === 3);
      assert.ok(a.dom.chamberTabs.includes("SS"));
      assert.ok(a.dom.draftingChambers.some(x => x.value === "SS"));
      assert.ok(a.state.introOpts.includes("SS"));
    }
    if (r.transitions.some(t => t.kind === "won-office")) {
      const a = r.authorityChecks.find(x => x.trigger.kind === "won-office");
      assert.ok(a && a.passed && a.trigger.to === "State Representative" && a.state.chamber === "SH");
    }
    if (r.transitions.some(t => t.kind === "left-office")) {
      const a = r.authorityChecks.find(x => x.trigger.kind === "left-office");
      assert.ok(a && a.passed && a.state.chamber === null && !a.state.memberInChamber);
    }
  }
  assert.equal(total, summary.denominators.authority_checks_attempted);
  assert.equal(passed, summary.denominators.authority_checks_passed);
  assert.equal(passed, total);
  assert.equal(total, receipts.results.authority_checks_passed);
  assert.ok(raws.filter(r => r.transitions.some(t => t.to === "State Senator")).length >= 6);
  assert.ok(raws.filter(r => r.transitions.some(t => t.kind === "won-office")).length >= 3);
});

test("summary and receipts recompute from raw evidence and pair comparisons are honest", () => {
  assert.equal(summary.runs.length, 8);
  assert.equal(summary.pairs.length, 4);
  assert.equal(summary.denominators.panel_runs, 8);
  assert.equal(summary.denominators.completed_runs, 8);
  assert.equal(summary.denominators.wizard_starts_attempted, 8);
  assert.equal(summary.denominators.wizard_starts_achieved, 8);
  assert.equal(summary.denominators.within_max_quarters, 8);
  assert.equal(summary.denominators.within_timebox, 8);
  assert.equal(summary.denominators.quarters_observed_total, 8 * 48);
  assert.equal(summary.denominators.failures, 0);
  assert.equal(summary.denominators.page_errors, 0);
  assert.equal(summary.denominators.console_errors, 0);
  assert.equal(summary.denominators.blocked_cases, 8);
  assert.ok(summary.denominators.blockers_recorded >= 8);
  assert.equal(summary.denominators.authority_checks_attempted, raws.reduce((a, r) => a + r.authorityChecks.length, 0));
  assert.equal(summary.denominators.consequence_checks, raws.reduce((a, r) => a + r.consequenceChecks.length, 0));
  assert.equal(summary.denominators.consequence_checks_passed, summary.denominators.consequence_checks);
  for (const p of summary.pairs) {
    assert.ok(p.reasonable.meaningful_campaign_actions > p.ordinary.meaningful_campaign_actions);
    assert.equal(p.ordinary.meaningful_campaign_actions, 0);
    assert.equal(p.deltas.meaningful_campaign_actions, p.reasonable.meaningful_campaign_actions);
    const o = raws.find(r => r.pair === p.pair && r.policy === "ordinary"), q = raws.find(r => r.pair === p.pair && r.policy === "reasonable");
    assert.equal(meaningful(o), p.ordinary.meaningful_campaign_actions);
    assert.equal(meaningful(q), p.reasonable.meaningful_campaign_actions);
    assert.equal(q.electionResults.filter(e => e.mine && e.playerWon).length, p.reasonable.general_wins);
    assert.equal(o.electionResults.filter(e => e.mine && e.playerWon).length, p.ordinary.general_wins);
  }
  assert.equal(summary.artifact.all_runs_same_artifact, true);
  assert.equal(summary.artifact.all_runs_same_harness, true);
  assert.equal(receipts.results.failures, 0);
  assert.equal(receipts.provenance.artifact_head, panel.base);
  assert.equal(receipts.provenance.artifact_entry_sha256, raws[0].artifact.entrySha256);
  assert.equal(receipts.provenance.artifact_src_tree_sha256, raws[0].artifact.srcTreeSha256);
  assert.equal(receipts.provenance.artifact_sim_js_sha256, raws[0].artifact.simJsSha256);
  assert.equal(receipts.provenance.all_runs_same_artifact, true);
  for (const rr of receipts.raw_runs) {
    const p = path.join(ROOT, rr.path);
    assert.equal(lfShaFile(p), rr.sha256, "raw receipt hash " + rr.id);
    assert.equal(rr.failures, 0); assert.equal(rr.page_errors, 0); assert.equal(rr.console_errors, 0);
    assert.equal(rr.save_load.all_exact, true);
    assert.equal(rr.harness_sha256, lfShaFile(path.join(ROOT, "tools/qa/career-path/career-path.cjs")));
  }
  for (const [k, f] of Object.entries(receipts.provenance.files)) {
    if (!f) continue;
    assert.equal(lfShaFile(path.join(ROOT, f.path)), f.sha256, "receipt file hash " + k);
  }
  assert.equal(lfShaFile(path.join(DIR, "panel.json")), receipts.evidence_files.panel.sha256);
  assert.equal(lfShaFile(path.join(DIR, "summary.json")), receipts.evidence_files.summary_json.sha256);
  assert.equal(lfShaFile(path.join(DIR, "summary.csv")), receipts.evidence_files.summary_csv.sha256);
  assert.equal(lfShaFile(path.join(DIR, "replay", "replay.json")), receipts.evidence_files.replay_json.sha256);
  assert.equal(lfShaFile(path.join(DIR, "career-fix-hosted.json")), receipts.evidence_files.career_fix_hosted_json.sha256);
  assert.equal(lfShaFile(path.join(ROOT, "tools/qa/career-path/summarize.cjs")), receipts.evidence_files.summarize_script.sha256);
  assert.equal(lfShaFile(path.join(ROOT, "tools/qa/career-path/replay.cjs")), receipts.evidence_files.replay_script.sha256);
  assert.equal(lfShaFile(path.join(ROOT, "tools/qa/career-path/receipts.cjs")), receipts.evidence_files.receipts_script.sha256);
  assert.equal(lfShaFile(path.join(ROOT, "tests/career-path-harness.test.js")), receipts.evidence_files.test.sha256);
});

test("fresh-browser replay matches deterministic fields and within-run exact save/load parity", () => {
  assert.equal(replay.schema, "republic-career-path-replay/1");
  assert.equal(replay.pair, "ca-d-9401");
  assert.equal(replay.all_match, true);
  assert.equal(replay.harness_unchanged, true);
  assert.equal(replay.harness_before_sha256, raws[0].harness.sha256);
  assert.equal(replay.harness_after_sha256, raws[0].harness.sha256);
  assert.equal(replay.cases.length, 2);
  assert.deepEqual(replay.cases.map(c => c.policy).sort(), ["ordinary", "reasonable"]);
  for (const c of replay.cases) {
    assert.equal(c.matches, true); assert.equal(c.runExit, 0); assert.equal(c.fields_different.length, 0); assert.equal(c.differences.length, 0);
    assert.ok(c.fields_equal.includes("election_results"));
    assert.ok(c.fields_equal.includes("filings"));
    assert.ok(c.fields_equal.includes("registrations"));
    assert.ok(c.fields_equal.includes("authority_checks"));
    assert.ok(c.fields_equal.includes("save_load"));
    assert.ok(c.fields_equal.includes("quarters_core"));
    assert.ok(c.fields_equal.includes("final_core"));
    const rp = path.join(ROOT, c.replayRaw), rr = readJson(rp);
    assert.equal(rr.status, "completed"); assert.equal(rr.failures.length, 0); assert.equal(rr.final.q, 48);
    assert.equal(lfShaFile(rp), c.replaySha256);
    assert.equal(lfShaFile(path.join(ROOT, c.originalRaw)), c.originalSha256);
    assert.equal(rr.saveLoad.every(s => s.sameText && s.sameFields), true);
    assert.equal(rr.authorityChecks.every(a => a.passed), true);
    assert.equal(c.replay_summary.failures, 0);
    assert.equal(rr.initial.state, panel.cases.find(p => p.id === c.id).state);
  }
  assert.equal(lfShaFile(path.join(DIR, "replay", "replay.json")), receipts.evidence_files.replay_json.sha256);
  assert.equal(replay.replay_run_mode.includes("fresh replay browser processes"), true);
  assert.match(replay.save_hash_scope, /within each run/i);
});

test("screenshots manifest has exact hashes for primary and replay shots", () => {
  assert.equal(screenshots.schema, "republic-career-path-screenshots/1");
  assert.ok(screenshots.total_images > 0);
  assert.equal(screenshots.total_images, screenshots.images.length);
  assert.equal(screenshots.total_images, receipts.screenshots.total);
  assert.equal(lfShaFile(path.join(DIR, "screenshots.json")), receipts.screenshots.sha256);
  const primary = screenshots.images.filter(s => s.scope === "primary"), rep = screenshots.images.filter(s => s.scope === "replay");
  assert.ok(primary.length >= 8, "primary screenshots");
  assert.ok(rep.length >= 2, "replay screenshots");
  assert.equal(primary.length, receipts.screenshots.total_primary);
  assert.equal(rep.length, receipts.screenshots.total_replay);
  for (const c of panel.cases) assert.ok(primary.some(s => s.case === c.id), "screenshots for " + c.id);
  for (const c of replay.cases) assert.ok(rep.some(s => s.case === c.id), "replay screenshots for " + c.id);
  for (const s of screenshots.images) {
    const p = path.join(ROOT, s.path);
    assert.ok(fs.existsSync(p), s.path);
    assert.equal(fs.statSync(p).size, s.bytes);
    assert.equal(shaFile(p), s.sha256, s.path);
  }
  for (const s of receipts.replay.screenshots) assert.ok(fs.existsSync(path.join(ROOT, s.path)) && shaFile(path.join(ROOT, s.path)) === s.sha256);
});

test("CAREER-FIX hosted verification is complete on the exact base and no merge happened", () => {
  assert.equal(hosted.schema, "republic-career-fix-hosted-verification/1");
  assert.equal(hosted.pull_request.number, 392);
  assert.equal(hosted.pull_request.head_oid, panel.base);
  assert.equal(hosted.pull_request.head_oid, "0cddf1f3668faed4cb400635870d2a4b8f502d06");
  assert.equal(hosted.pull_request.state, "OPEN");
  assert.equal(hosted.pull_request.is_draft, true);
  assert.equal(hosted.pull_request.merge_state_status, "CLEAN");
  assert.equal(hosted.pull_request.production_merge_performed, false);
  assert.equal(hosted.correction.repair_commit, panel.base);
  assert.equal(hosted.correction.local_check_before_push.result, "10/10 pass");
  assert.equal(hosted.hosted_checks.commit, panel.base);
  assert.equal(hosted.hosted_checks.all_completed, true);
  assert.equal(hosted.hosted_checks.failed_workflows.length, 0);
  const got = Object.fromEntries(hosted.hosted_checks.required_and_observed_success.map(w => [w.workflow, w]));
  for (const wf of ["tests", "qa", "career-interface", "windows-compatibility", "repository-audit", "visual-studio"]) {
    assert.ok(got[wf], "hosted workflow listed " + wf);
    assert.equal(got[wf].status, "completed"); assert.equal(got[wf].conclusion, "success");
    assert.ok(got[wf].run_id > 50500000000);
  }
  assert.deepEqual(got["windows-compatibility"].jobs.sort(), ["desktop-package", "windows"]);
  assert.equal(got["windows-compatibility"].jobs_conclusion, "success");
  assert.ok(hosted.hosted_checks.skipped_workflows.every(w => w.conclusion === "skipped"));
  assert.equal(hosted.correction.failure.includes("5a4b6b5120e18764b0dc39128f96d7d2d00ec98f"), true);
  assert.equal(hosted.correction.failure.includes("98a01c0f9a1fcc58b129bf90a2d8288e0adacbcd"), true);
  assert.equal(hosted.conclusion.includes("CH101"), true);
  assert.equal(receipts.hosted_verification.pr392_head, panel.base);
  assert.equal(receipts.hosted_verification.applicable_workflows_success.length, 6);
  assert.equal(receipts.hosted_verification.failed_workflows.length, 0);
  assert.equal(receipts.hosted_verification.production_merge_performed, false);
  assert.equal(lfShaFile(path.join(DIR, "career-fix-hosted.json")), receipts.hosted_verification.sha256);
});
