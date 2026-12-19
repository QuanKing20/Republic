"use strict";
// Read-only summarizer for CH90 frozen real-browser higher-office runs.
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const ROOT = path.resolve(__dirname, "..", "..", "..");
const DIR = path.join(ROOT, "docs", "ch90");
const PANEL = JSON.parse(fs.readFileSync(path.join(DIR, "panel.json"), "utf8"));
const sha = s => crypto.createHash("sha256").update(s).digest("hex");
const runs = PANEL.cases.map(c => JSON.parse(fs.readFileSync(path.join(DIR, "raw", c.id + ".json"), "utf8")));
const RUNGS = ["ss", "gov", "uss", "pres"];
const won = e => /sworn in/i.test(e.cons || "");
const mineElections = r => (r.electionResults || []).filter(e => e.mine);
const rungStats = (checks, k) => {
  const st = { k, checks: 0, available: 0, ready: 0, notReady: 0, legalFail: 0, missing: {}, availWhy: {} };
  for (const c of checks) {
    const r = (c.rungs || []).find(x => x.k === k); if (!r) continue; st.checks++;
    if (r.avail) { st.available++; if (r.ready) { st.ready++; if (!r.legal) st.legalFail++; } else { st.notReady++; for (const m of (r.readyMissing || [])) st.missing[m.t] = (st.missing[m.t] || 0) + 1; } }
    else if (r.availWhy) st.availWhy[r.availWhy] = (st.availWhy[r.availWhy] || 0) + 1;
  }
  return st;
};
const per = runs.map(r => {
  const me = mineElections(r);
  const byK = k => me.filter(e => e.k === k);
  const filingsByK = k => (r.filings || []).filter(f => f.k === k);
  const execCounts = {};
  for (const a of (r.executiveActions || [])) execCounts[a.kind] = (execCounts[a.kind] || 0) + 1;
  return {
    id: r.case.id, target: r.case.target, route: r.case.route, status: r.status,
    entry: r.entry, panelBase: r.panelBase, panelFrozenAt: r.panelFrozenAt, startedAt: r.startedAt, finishedAt: r.finishedAt,
    initial: r.initial && { q: r.initial.q, state: r.initial.state, party: r.initial.party, office: r.initial.office, off: r.initial.off },
    final: r.final && { q: r.final.q, state: r.final.state, party: r.final.party, office: r.final.office, off: r.final.off, laws: r.final.laws, lawTitles: r.final.lawTitles, cash: r.final.cash, standing: r.final.standing, promises: r.final.promises, campaign: r.final.campaign && { k: r.final.campaign.k, yr: r.final.campaign.yr, inRace: r.final.campaign.inRace } },
    counts: {
      quarters: (r.quarters || []).length, actions: (r.actions || []).length, decisions: (r.decisions || []).length,
      campaignActions: (r.campaignActions || []).length, executiveActions: (r.executiveActions || []).length,
      filings: (r.filings || []).length, targetFilings: (r.filings || []).filter(f => f.kind === "target").length,
      seatDefenseFilings: (r.filings || []).filter(f => f.kind === "seat-defense").length,
      reentryFilings: (r.filings || []).filter(f => f.kind === "reentry").length,
      targetChecks: (r.targetChecks || []).length,
      laws: r.final && r.final.laws || 0,
      transitions: (r.transitions || []).length, pageErrors: (r.pageErrors || []).length, consoleErrors: (r.consoleErrors || []).length,
      blockers: (r.blockers || []).length, failures: (r.failures || []).length,
      labelMismatches: (r.labelMismatches || []).length,
      saveLoadRuns: (r.saveLoad || []).length,
      midcampaignSaveLoad: (r.saveLoad || []).filter(s => s.kind === "midcampaign").length,
      officeChangeSaveLoad: (r.saveLoad || []).filter(s => s.kind === "after-office-change").length
    },
    milestones: Object.keys(r.milestones || {}),
    filings: r.filings || [],
    targetChecks: r.targetChecks || [],
    rungElections: Object.fromEntries(RUNGS.map(k => [k, byK(k).map(e => ({ q: e.q, yr: e.yr, k: e.k, sharePct: e.myShare, won: won(e), cons: e.cons }))])),
    seatElections: byK("seat").map(e => ({ q: e.q, yr: e.yr, sharePct: e.myShare, won: won(e), cons: e.cons })),
    transitions: r.transitions || [],
    executiveActions: r.executiveActions || [],
    executiveCounts: execCounts,
    saveLoad: (r.saveLoad || []).map(s => ({ q: s.q, kind: s.kind, slot: s.slot, office: s.office, off: s.off, advancedQ: s.advancedQ, loadedQ: s.loadedQ, campaign: s.campaign, sameText: s.sameText, sameFields: s.sameFields, beforeHash: s.beforeHash, afterHash: s.afterHash })),
    promiseChecks: r.promiseChecks || [],
    blockers: r.blockers || [],
    failures: r.failures || [],
    blockerSummary: r.ladderChecks ? ["ss", "gov", "uss", "pres"].map(k => rungStats(r.ladderChecks, k)) : []
  };
});
const targetCases = k => per.filter(p => p.route.includes(k));
const sumFilings = (k, kind) => per.reduce((a, p) => a + (p.filings || []).filter(f => f.k === k && (!kind || f.kind === kind)).length, 0);
const sumBallotPrep = k => per.reduce((a, p) => a + (p.filings || []).filter(f => f.k === k).reduce((x, f) => x + ((f.prepActions || []).length), 0), 0);
const targetDen = k => {
  const cs = targetCases(k);
  const elections = per.flatMap(p => p.rungElections[k] || []);
  const officeWins = per.reduce((a, p) => a + (p.transitions || []).filter(t => (t.kind === "won-office" || t.kind === "office-transition") && ((k === "ss" && t.offAfter === 3) || (k === "gov" && t.offAfter === 1) || (k === "uss" && t.offAfter === 5) || (k === "pres" && t.offAfter === 2))).length, 0);
  const filings = sumFilings(k);
  const targetFilings = sumFilings(k, "target");
  const checks = per.flatMap(p => p.targetChecks || []).filter(c => c.target === k);
  const availChecks = checks.filter(c => c.avail).length;
  const readyChecks = checks.filter(c => c.avail && c.ready).length;
  const missing = {};
  for (const c of checks) if (c.avail && !c.ready) for (const m of (c.readyMissing || [])) missing[m.t] = (missing[m.t] || 0) + 1;
  return {
    target: k, cases: cs.map(p => p.id), casesAttempted: cs.length,
    targetChecks: checks.length, availableChecks: availChecks, availableAndReadyChecks: readyChecks,
    readinessMissing: missing,
    filingsAllKinds: filings, targetFilings, ballotPrepActions: sumBallotPrep(k),
    casesFiled: per.filter(p => p.filings.some(f => f.k === k)).length,
    electionEventsMine: elections.length, wins: elections.filter(e => e.won).length, losses: elections.filter(e => !e.won).length,
    caseWins: per.filter(p => (p.rungElections[k] || []).some(e => e.won)).length,
    officeTransitionsToRung: officeWins,
    note: `${filings} filing(s), ${elections.length} mine election event(s), ${elections.filter(e => e.won).length} win(s), ${officeWins} transition(s) to ${k}.`
  };
};
const targetCasesWithExec = per.filter(p => p.transitions.some(t => (t.kind === "won-office" || t.kind === "office-transition") && (t.offAfter === 1 || t.offAfter === 2)));
const execAgg = {};
for (const p of per) for (const [k, v] of Object.entries(p.executiveCounts || {})) execAgg[k] = (execAgg[k] || 0) + v;
const promiseAgg = { delivered: 0, tried: 0, nothing: 0 };
for (const p of per) for (const pr of (p.final && p.final.promises) || []) { if (pr.st === "delivered") promiseAgg.delivered++; else if (pr.st === "tried") promiseAgg.tried++; else promiseAgg.nothing++; }
const saveMid = per.filter(p => p.saveLoad.some(s => s.kind === "midcampaign" && s.sameText && s.sameFields)).length;
const officeSaveRuns = per.reduce((a, p) => a + p.saveLoad.filter(s => s.kind === "after-office-change").length, 0);
const officeSaveExact = per.reduce((a, p) => a + p.saveLoad.filter(s => s.kind === "after-office-change" && s.sameText && s.sameFields).length, 0);
const totalLosses = per.reduce((a, p) => a + Object.values(p.rungElections).flat().filter(e => !e.won).length + p.seatElections.filter(e => !e.won).length, 0);
const totalWins = per.reduce((a, p) => a + Object.values(p.rungElections).flat().filter(e => e.won).length + p.seatElections.filter(e => e.won).length, 0);
const hardDefects = per.reduce((a, p) => a + (p.failures || []).length, 0);
const summary = {
  schema: "republic-ch90-summary/1", mission: "CH90", dispatch: "CH82-1219-v3", assignmentComment: PANEL.assignment_comment,
  generatedAt: new Date().toISOString(), branch: PANEL.branch, base: PANEL.base,
  frozenPanel: { path: "docs/ch90/panel.json", sha256: sha(fs.readFileSync(path.join(DIR, "panel.json"))) },
  artifact: PANEL.artifact,
  runs: per,
  denominators: {
    wizard_start: { attempted: PANEL.cases.length, achieved: per.filter(p => p.milestones.includes("wizardStart") && p.status === "completed").length },
    sitting_legislator_start: { attempted: per.filter(p => p.initial && p.initial.off >= 0).length, achieved: per.filter(p => p.initial && p.initial.off >= 0).length },
    first_bill_filed: { attempted: per.length, achieved: per.filter(p => p.milestones.includes("firstFiledBill")).length },
    first_law_enacted: { attempted: per.length, achieved: per.filter(p => p.counts.laws > 0).length },
    laws_total: per.reduce((a, p) => a + p.counts.laws, 0),
    target_state_senate: targetDen("ss"),
    target_governor: targetDen("gov"),
    target_us_senate: targetDen("uss"),
    target_president: targetDen("pres"),
    own_seat_defense_filings: { attemptedCases: per.length, filingEvents: per.reduce((a, p) => a + p.counts.seatDefenseFilings, 0) },
    reentry_filings: { attemptedCases: per.length, filingEvents: per.reduce((a, p) => a + p.counts.reentryFilings, 0) },
    natural_election_wins: totalWins, natural_election_losses: totalLosses,
    post_office_loss_or_exit: { attemptedCases: per.length, achievedCases: per.filter(p => p.transitions.some(t => t.kind === "left-office")).length },
    executive_office_cases: { attempted: per.length, achievedCases: targetCasesWithExec.length },
    executive_actions: { total: Object.values(execAgg).reduce((a, b) => a + b, 0), byKind: execAgg },
    promise_evidence_final: promiseAgg,
    save_load_midcampaign_exact: { attemptedCases: per.length, achievedCases: saveMid },
    save_load_after_office_change_exact: { attempts: officeSaveRuns, exact: officeSaveExact, cases: per.filter(p => p.saveLoad.some(s => s.kind === "after-office-change" && s.sameText && s.sameFields)).length },
    page_errors: per.reduce((a, p) => a + p.counts.pageErrors, 0),
    console_errors: per.reduce((a, p) => a + p.counts.consoleErrors, 0),
    label_mismatches: per.reduce((a, p) => a + p.counts.labelMismatches, 0),
    hard_reproducible_defects: { attemptedCases: per.length, confirmed: hardDefects, note: hardDefects ? "See run failures/raw traces; isolate any confirmed defect before proposing a patch." : "No harness/control failure recorded as a confirmed defect in completed runs. Natural readiness, availability and ballot-access blockers are recorded separately." }
  },
  observations: [
    "Artifact fallback: qualified #368 package (PR #368 head 8ab5ce3e, index SHA-256 d4ddbc53...) used because CH88 #375 comparison archive (SHA-256 309c39e6...) was not locally available; revision/namespace difference is labeled. Disposable isolated browser contexts only.",
    "No frozen case won Governor or President, so observable executive-office authority actions were 0. U.S. Senate and President filings were 0: NC and FL did not win the State Senate rung, and VT did not win Governor. Gubernatorial contests were reached in MA (lost 2038 primary after winning State Senate 2034) and VT (lost 2036, 2038 and 2040 primaries after winning State Senate 2034).",
    "FL case artifact behavior: six target candidacy click sequences for State Senate 2034 (q23-28) produced G.run='ss' while the campaign card stayed on the 2034 State House primary (no ss 2034 contest), then a later valid ss 2040 filing/won contest at q47/q55. The repeated filings are retained verbatim in raw evidence and flagged as isolated artifact behavior; no production edit was made.",
    "Natural losses and re-entry retained: MA lost ss 2032 and gov 2038; NC lost ss 2032 and ss 2034-2040; VT lost ss 2032 and gov 2036/2038/2040. MA, NC and VT returned to office via special elections after leaving office; MA and NC also filed own-seat or re-entry races.",
    "Objective promise evidence at final quarter: CA edu delivered / hlt nothing; TX both nothing despite 4 laws; MA edu tried / hlt nothing; NC and VT and FL are recorded verbatim in raw final.promises."
  ],
  limits: [
    "Local headless Chromium desktop only; no mobile, Firefox, Safari or human screen-reader check.",
    "One fixed panel of six cases; no seed shopping, no forced wins, no threshold/seed/RNG changes and no clock manipulation.",
    "Qualified #368 CH76 archive used because the CH88 #375 comparison artifact was not locally available; revision/namespace difference labeled. Disposable isolated browser contexts only.",
    "Published results are developer self-test evidence; independent review and hosted exact-head checks remain separate."
  ]
};
fs.writeFileSync(path.join(DIR, "summary.json"), JSON.stringify(summary, null, 2) + "\n");
const header = "case,target,route,status,quarters,actions,decisions,filingEvents,targetFilings,ssElections,ssWins,govElections,govWins,ussElections,ussWins,presElections,presWins,laws,finalOffice,saveMidExact,saveOfficeExact,execActions,blockers,failures,pageErrors,consoleErrors,labelMismatches";
const rows = per.map(p => {
  const el = k => p.rungElections[k] || [];
  return [p.id, p.target, p.route.join(">"), p.status, p.counts.quarters, p.counts.actions, p.counts.decisions, p.counts.filings, p.counts.targetFilings,
    el("ss").length, el("ss").filter(e => e.won).length, el("gov").length, el("gov").filter(e => e.won).length, el("uss").length, el("uss").filter(e => e.won).length, el("pres").length, el("pres").filter(e => e.won).length,
    p.counts.laws, JSON.stringify(p.final && p.final.office), p.saveLoad.filter(s => s.kind === "midcampaign").every(s => s.sameText && s.sameFields) && p.saveLoad.some(s => s.kind === "midcampaign"),
    p.saveLoad.filter(s => s.kind === "after-office-change").map(s => s.sameText && s.sameFields).join("|"), p.counts.executiveActions, p.counts.blockers, p.counts.failures, p.counts.pageErrors, p.counts.consoleErrors, p.counts.labelMismatches].join(",");
});
fs.writeFileSync(path.join(DIR, "summary.csv"), header + "\n" + rows.join("\n") + "\n");
console.log(JSON.stringify({ runs: per.length, completed: per.filter(p => p.status === "completed").length, targets: { ss: summary.denominators.target_state_senate.note, gov: summary.denominators.target_governor.note, uss: summary.denominators.target_us_senate.note, pres: summary.denominators.target_president.note }, saveMid, officeSave: `${officeSaveExact}/${officeSaveRuns}`, executiveActions: execAgg, blockers: per.reduce((a, p) => a + p.counts.blockers, 0), failures: hardDefects, summarySha256: sha(fs.readFileSync(path.join(DIR, "summary.json"))) }, null, 2));
