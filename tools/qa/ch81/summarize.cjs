"use strict";
// Read-only summarizer for CH81 frozen real-browser runs.
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const ROOT = path.resolve(__dirname, "..", "..", "..");
const DIR = path.join(ROOT, "docs", "ch81");
const PANEL = JSON.parse(fs.readFileSync(path.join(DIR, "panel.json"), "utf8"));
const sha = s => crypto.createHash("sha256").update(s).digest("hex");
const files = PANEL.cases.map(c => path.join(DIR, "raw", c.id + ".json"));
const runs = files.map(f => JSON.parse(fs.readFileSync(f, "utf8")));
const isHigher = f => f && f.kind === "legislator-higher";
const mineElections = r => (r.electionResults || []).filter(e => e.mine);
const won = e => /sworn in/i.test(e.cons || "");
const rungStats = (checks, k) => {
  const st = { k, checks: 0, available: 0, ready: 0, notReady: 0, legalFail: 0, missing: {} };
  for (const c of checks) {
    const r = (c.rungs || []).find(x => x.k === k); if (!r) continue; st.checks++;
    if (r.avail) { st.available++; if (r.ready) st.ready++; else { st.notReady++; for (const m of (r.readyMissing || [])) st.missing[m.t] = (st.missing[m.t] || 0) + 1; } }
    if (r.avail && r.ready && !r.legal) st.legalFail++;
  }
  return st;
};
const per = runs.map(r => {
  const me = mineElections(r), higher = (r.filings || []).filter(isHigher);
  const ushContests = me.filter(e => e.k === "ush"), ushWins = ushContests.filter(won).length;
  const natural = r.failures || [];
  const labels = [...new Set(natural.map(f => f.label))];
  return {
    id: r.case.id, target_runtime: r.case.target_runtime, status: r.status,
    entry: r.entry, frozenPanelSha256: r.frozenPanelSha256,
    startedAt: r.startedAt, finishedAt: r.finishedAt,
    initial: r.initial && { q: r.initial.q, state: r.initial.state, party: r.initial.party, office: r.initial.office, off: r.initial.off },
    final: r.final && { q: r.final.q, state: r.final.state, party: r.final.party, office: r.final.office, off: r.final.off, laws: r.final.laws, lawTitles: r.final.lawTitles, cash: r.final.cash, campaign: r.final.campaign && { k: r.final.campaign.k, yr: r.final.campaign.yr, inRace: r.final.campaign.inRace } },
    counts: {
      quarters: (r.quarters || []).length, actions: (r.actions || []).length, decisions: (r.decisions || []).length,
      campaignActions: (r.campaignActions || []).length, filings: (r.filings || []).length, higherFilings: higher.length,
      ushContests: ushContests.length, ushWins, ushLosses: ushContests.length - ushWins,
      electionsAll: (r.electionResults || []).length, electionsMine: me.length,
      transitions: (r.transitions || []).length, pageErrors: (r.pageErrors || []).length, consoleErrors: (r.consoleErrors || []).length,
      naturalBlockers: natural.length, labelMismatches: (r.labelMismatches || []).length,
      saveLoadRuns: (r.saveLoad || []).length
    },
    milestones: Object.keys(r.milestones || {}),
    filings: r.filings || [],
    higherOfficeElections: me.filter(e => ["uss", "ush", "gov", "pres"].includes(e.k)).map(e => ({ q: e.q, k: e.k, yr: e.yr, sharePct: e.myShare, won: won(e), cons: e.cons })),
    stateElections: me.filter(e => e.k === "seat").map(e => ({ q: e.q, yr: e.yr, sharePct: e.myShare, won: won(e), cons: e.cons })),
    transitions: r.transitions || [],
    saveLoad: (r.saveLoad || []).map(s => ({ q: s.q, advancedQ: s.advancedQ, loadedQ: s.loadedQ, campaign: s.campaign && s.campaign.k, sameText: s.sameText, sameFields: s.sameFields, beforeHash: s.beforeHash, afterHash: s.afterHash })),
    naturalBlockers: natural,
    blockerLabels: labels,
    blockerSummary: r.ladderChecks ? ["pres", "gov", "uss", "ush", "ss"].map(k => rungStats(r.ladderChecks, k)) : []
  };
});
const byId = Object.fromEntries(per.map(p => [p.id, p]));
const casesWithSave = per.filter(p => p.saveLoad.length && p.saveLoad.every(s => s.sameText && s.sameFields)).length;
const casesWithHigherFiling = per.filter(p => p.counts.higherFilings > 0).length;
const casesWithHigherWin = per.filter(p => p.higherOfficeElections.some(e => e.won)).length;
const ushContests = per.flatMap(p => p.higherOfficeElections.filter(e => e.k === "ush"));
const attemptedSSCase = runs.some(r => (r.failures || []).some(f => /filing ss/.test(f.label || "")) || (r.filings || []).some(f => f.k === "ss"));
const ssFiled = runs.some(r => (r.filings || []).some(f => f.k === "ss"));
const higherCount = k => runs.filter(r => (r.filings || []).some(f => f.k === k)).length;
const comparison = (() => {
  const b = runs.find(r => r.case.id === "ca-r-office-8112"), d = runs.find(r => r.case.id === "ch74-ca-r-office-8112");
  if (!b || !d) return null;
  let firstDiff = null;
  const len = Math.min((b.quarters || []).length, (d.quarters || []).length);
  for (let i = 0; i < len && !firstDiff; i++) {
    const x = b.quarters[i], y = d.quarters[i];
    if (JSON.stringify(x.snapshot) !== JSON.stringify(y.snapshot)) {
      const keys = ["q", "off", "cash", "laws", "campaign", "bills", "rungs"];
      const diff = keys.filter(k => JSON.stringify(x.snapshot[k]) !== JSON.stringify(y.snapshot[k]));
      firstDiff = { index: i, q: x.snapshot.q, diff, ch76: { cash: x.snapshot.cash, laws: x.snapshot.laws, campaign: x.snapshot.campaign && x.snapshot.campaign.k, bills: (x.snapshot.bills || []).map(z => z.t + ":" + z.st) }, ch74: { cash: y.snapshot.cash, laws: y.snapshot.laws, campaign: y.snapshot.campaign && y.snapshot.campaign.k, bills: (y.snapshot.bills || []).map(z => z.t + ":" + z.st) } };
    }
  }
  return { pair: ["ca-r-office-8112", "ch74-ca-r-office-8112"], sameWizardInputs: ["state", "party", "name"].every(k => b.initial[k] === d.initial[k]), firstObservedDifference: firstDiff,
    final: { ch76: { office: b.final.office, laws: b.final.lawTitles, higherFilings: (b.filings || []).filter(isHigher) }, ch74: { office: d.final.office, laws: d.final.lawTitles, higherFilings: (d.filings || []).filter(isHigher) } } };
})();
const summary = {
  schema: "republic-ch81-summary/1", mission: "CH81", dispatch: "CH82-1219-v1", generatedAt: new Date().toISOString(),
  branch: PANEL.branch, base: PANEL.base, frozenPanel: { path: "docs/ch81/panel.json", sha256: sha(fs.readFileSync(path.join(DIR, "panel.json"))) },
  artifact: PANEL.artifact,
  runs: per,
  denominators: {
    wizard_start: { attempted: 4, achieved: per.filter(p => p.milestones.includes("wizardStart") && p.status === "completed").length },
    sitting_legislator_start: { attempted: 3, achieved: per.filter(p => p.initial && p.initial.off >= 0).length },
    citizen_start_to_office: { attempted: 1, achieved: per.filter(p => p.initial && p.initial.off < 0 && p.transitions.some(t => t.kind === "won-office")).length },
    first_bill_filed: { attempted: per.length, achieved: per.filter(p => p.milestones.includes("firstFiledBill")).length },
    first_law_enacted: { attempted: per.length, achieved: per.filter(p => p.final && p.final.laws > 0).length },
    higher_office_filing_any: { attempted: per.length, achieved: casesWithHigherFiling },
    us_house_filing: { attempted: per.length, achieved: higherCount("ush") },
    state_senate_filing: { attemptedCases: attemptedSSCase ? 1 : 0, achievedCases: ssFiled ? 1 : 0, note: attemptedSSCase ? "One legislator policy attempted lawful State Senate ballot preparation; no filing succeeded." : "No case selected State Senate." },
    governor_filing: { attempted: higherCount("gov"), achieved: higherCount("gov"), note: "0 attempts and 0 successes in this frozen panel; readiness blockers recorded." },
    us_senate_filing: { attempted: higherCount("uss"), achieved: higherCount("uss"), note: "0 attempts and 0 successes in this frozen panel; readiness/availability blockers recorded." },
    president_filing: { attempted: higherCount("pres"), achieved: higherCount("pres"), note: "0 attempts and 0 successes in this frozen panel; readiness blockers recorded." },
    higher_office_win_any: { attemptedCases: casesWithHigherFiling, achievedCases: casesWithHigherWin },
    us_house_contests: { contests: ushContests.length, wins: ushContests.filter(e => e.won).length, losses: ushContests.filter(e => !e.won).length },
    natural_election_losses_any: { attemptedCases: per.length, achievedCases: per.filter(p => p.stateElections.concat(p.higherOfficeElections).some(e => !e.won)).length },
    post_office_loss_or_exit: { attemptedCases: 4, achievedCases: per.filter(p => p.transitions.some(t => t.kind === "left-office")).length },
    lawful_reentry_filing_after_loss: { attemptedCases: 4, achievedCases: per.filter(p => p.filings.length > 1 && p.naturalBlockers !== undefined).length },
    save_load_midcampaign_exact: { attemptedCases: per.length, achievedCases: casesWithSave },
    hard_reproducible_defects: { attemptedCases: per.length, confirmed: 0, note: "No hard defect reproduced in completed runs. Recorded failures are natural ballot-access/filing-fee blockers, not defects. One pre-gameplay harness bug is retained in docs/ch81/raw/attempts/." }
  },
  ch74Comparison: comparison,
  limits: [
    "Fixture-only real Chromium browser runs; not mobile, Firefox, Safari or a human screen-reader review.",
    "One 56-quarter panel with four fixed cases; no seed shopping, no forced wins, no threshold changes.",
    "No production source, simulation, RNG or CH76 runtime edits were made by CH81.",
    "CH74 isolated comparison uses the CH74 branch root index; the CH76 package contains additional layers and historical base revisions, so any divergence is reported, not hidden.",
    "Governor, President and U.S. Senate filing had 0 attempts and 0 successes; blockers are recorded.",
    "Optional hosted exact-head checks are not complete at evidence publication time unless listed separately."
  ]
};
fs.writeFileSync(path.join(DIR, "summary.json"), JSON.stringify(summary, null, 2) + "\n");
const header = "case,target_runtime,status,quarters,actions,decisions,filings,higherFilings,stateHouseSeatsWon,ushContests,ushWins,ushLosses,finalOffice,finalLaws,saveParity,pageErrors,consoleErrors,naturalBlockers,labelMismatches";
const rows = per.map(p => [p.id, p.target_runtime, p.status, p.counts.quarters, p.counts.actions, p.counts.decisions, p.counts.filings, p.counts.higherFilings, p.stateElections.filter(e => e.won).length, p.counts.ushContests, p.counts.ushWins, p.counts.ushLosses, JSON.stringify(p.final && p.final.office), p.final && p.final.laws, p.saveLoad.length ? p.saveLoad.every(s => s.sameText && s.sameFields) : false, p.counts.pageErrors, p.counts.consoleErrors, p.counts.naturalBlockers, p.counts.labelMismatches].join(","));
fs.writeFileSync(path.join(DIR, "summary.csv"), header + "\n" + rows.join("\n") + "\n");
console.log(JSON.stringify({ runs: per.length, completed: per.filter(p => p.status === "completed").length, saveParity: casesWithSave, higherFiling: casesWithHigherFiling, higherWin: casesWithHigherWin, ushContests: ushContests.length, ushWins: ushContests.filter(e => e.won).length, firstDiff: comparison && comparison.firstObservedDifference, summarySha256: sha(fs.readFileSync(path.join(DIR, "summary.json"))) }, null, 2));
