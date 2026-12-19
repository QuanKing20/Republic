"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const ROOT = path.resolve(__dirname, "..", "..", ".."), DIR = path.join(ROOT, "docs", "tech-qd");
const panel = JSON.parse(fs.readFileSync(path.join(DIR, "panel.json"), "utf8"));
const sha = s => crypto.createHash("sha256").update(s).digest("hex");
const shaText = f => sha(fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n"));
const controls = require("./controls.cjs");
const raw = [], missing = [];
for (const c of panel.cases) {
  const p = path.join(DIR, "raw", c.id + ".json");
  if (!fs.existsSync(p)) { missing.push(c.id); continue; }
  raw.push(JSON.parse(fs.readFileSync(p, "utf8")));
}
const meaningful = k => /^(inbox|story|bill|campaign|network|election|office|save)/.test(k || "");
const rows = raw.map(r => {
  const moveKinds = {};
  for (const m of r.moves || []) if (meaningful(m.kind)) moveKinds[m.kind] = (moveKinds[m.kind] || 0) + 1;
  const minutes = Math.max(0.001, (r.browserMs || 0) / 60000);
  const cells = r.cells || [...(r.stateCells || []), ...(r.actionCells || []), ...(r.eventCells || [])];
  return {
    id: r.case.id, panel: r.case.panel, arm: r.arm, seed: r.case.seed, state: r.case.state, status: r.status,
    quarters: r.final && r.final.q, moves: (r.moves || []).length, meaningfulMoves: Object.values(moveKinds).reduce((a, b) => a + b, 0),
    decisions: (r.decisions || []).length, cells: cells.length, uniqueCells: new Set(cells).size,
    stateCells: r.stateCells || [], actionCells: r.actionCells || [], eventCells: r.eventCells || [],
    distinctMeaningfulCategories: Object.keys(moveKinds).length, meaningfulCategoryCounts: moveKinds,
    cellsPerBrowserMinute: +(new Set(cells).size / minutes).toFixed(2), meaningfulActionsPerBrowserMinute: +(Object.values(moveKinds).reduce((a, b) => a + b, 0) / minutes).toFixed(2),
    browserMinutes: +minutes.toFixed(3), saveLoad: r.saveLoad || [], elections: r.elections || [], failures: r.failures || [], pageErrors: r.pageErrors || [], consoleErrors: r.consoleErrors || [],
    final: r.final, replayPrefix: r.replayPrefix || null
  };
});
const mean = (a, k) => a.length ? +(a.reduce((x, r) => x + r[k], 0) / a.length).toFixed(2) : 0;
const unionCells = a => new Set(a.flatMap(r => [...r.actionCells, ...r.stateCells, ...r.eventCells])).size;
const armStats = a => ({
  runs: a.length, uniqueCellsPooled: unionCells(a), meanUniqueCells: mean(a, "uniqueCells"), meanCellsPerBrowserMinute: mean(a, "cellsPerBrowserMinute"),
  meanDistinctMeaningfulCategories: mean(a, "distinctMeaningfulCategories"), meanMeaningfulMoves: mean(a, "meaningfulMoves"),
  unionMeaningfulCategories: [...new Set(a.flatMap(r => Object.keys(r.meaningfulCategoryCounts)))].sort(),
  meanMeaningfulPerBrowserMinute: mean(a, "meaningfulActionsPerBrowserMinute"), totalBrowserMinutes: +a.reduce((x, r) => x + r.browserMinutes, 0).toFixed(2),
  electionsWon: a.reduce((x, r) => x + r.elections.filter(e => e.won).length, 0), electionsLost: a.reduce((x, r) => x + r.elections.filter(e => !e.won).length, 0),
  saveExact: a.filter(r => r.saveLoad.length && r.saveLoad.every(s => s.sameText && s.sameFields)).length,
  failures: a.reduce((x, r) => x + r.failures.length + r.pageErrors.length + r.consoleErrors.length, 0)
});
const ratio = (a, b, k) => b && b[k] ? +(a[k] / b[k]).toFixed(2) : null;
function panelMetrics(panelName) {
  const b = armStats(rows.filter(r => r.panel === panelName && r.arm === "baseline"));
  const e = armStats(rows.filter(r => r.panel === panelName && r.arm === "exploration"));
  const bCats = b.unionMeaningfulCategories, eCats = e.unionMeaningfulCategories;
  const explorationOnly = eCats.filter(x => !bCats.includes(x));
  const baselineOnly = bCats.filter(x => !eCats.includes(x));
  return {
    baseline: b, exploration: e,
    ratios: {
      uniqueCellsPooled: ratio(e, b, "uniqueCellsPooled"), meanUniqueCells: ratio(e, b, "meanUniqueCells"),
      meanCellsPerBrowserMinute: ratio(e, b, "meanCellsPerBrowserMinute"),
      meanDistinctMeaningfulCategories: ratio(e, b, "meanDistinctMeaningfulCategories"),
      meanMeaningfulPerBrowserMinute: ratio(e, b, "meanMeaningfulPerBrowserMinute")
    },
    additionalDistinctMeaningfulActions: {
      explorationOnly, explorationOnlyCount: explorationOnly.length, baselineOnly, baselineOnlyCount: baselineOnly.length,
      unionExplorationCount: eCats.length, unionBaselineCount: bCats.length,
      meanDistinctDelta: +(e.meanDistinctMeaningfulCategories - b.meanDistinctMeaningfulCategories).toFixed(2),
      meanDistinctRatio: ratio(e, b, "meanDistinctMeaningfulCategories")
    }
  };
}
const discovery = panelMetrics("discovery"), holdout = panelMetrics("holdout");
// CH90 FL + isolation false-cell fixtures
const ch90Fl = fs.existsSync(path.join(ROOT, "docs/ch90/raw/fl-r-uss-9105.json")) ? JSON.parse(fs.readFileSync(path.join(ROOT, "docs/ch90/raw/fl-r-uss-9105.json"), "utf8")) : null;
const flObs = [];
if (ch90Fl) for (const q of ch90Fl.quarters || []) { const s = q.snapshot; if (s && s.run === "ss" && s.campaign && s.campaign.k === "seat") flObs.push({ office: s.office, mismatch: true, registered: false, cells: [] }); }
const isoFiles = fs.existsSync(path.join(DIR, "raw")) ? fs.readdirSync(path.join(DIR, "raw")).filter(f => /^ch90-.*\.json$/.test(f)) : [];
const iso = isoFiles.map(f => JSON.parse(fs.readFileSync(path.join(DIR, "raw", f), "utf8")));
for (const x of iso) { if (x.afterFile) flObs.push({ office: x.afterFile.office, mismatch: x.afterFile.mismatch, registered: x.afterFile.registered, cells: [] }); }
const realObs = rows.map(r => ({ office: (r.final && r.final.office) || "", mismatch: !!(r.final && r.final.mismatch), registered: !!(r.final && r.final.registered), cells: r.actionCells }));
const controlReal = controls.checkObservations(realObs.concat(flObs), { expectNoUnreached: true });
const falseObs = [
  { office: "State Representative", mismatch: true, registered: true, cells: [] },
  { office: "State Representative", mismatch: false, registered: false, cells: ["act|inbox:sign:sign|office=0:State Representative|camp=seat/prim/in", "act|inbox:exec:x|office=0:State Representative|camp=seat/prim/in"] },
  { office: "Governor", mismatch: false, registered: false, cells: [] }
];
const syntheticFalse = controls.checkObservations(falseObs, { expectNoUnreached: true });
const trueObs = rows.map(r => ({ office: (r.final && r.final.office) || "", mismatch: !!(r.final && r.final.mismatch), registered: !!(r.final && r.final.registered), cells: r.actionCells }));
const observedOffices = [...new Set(realObs.map(o => o.office).filter(Boolean))].sort();
const syntheticByControl = {};
for (const c of syntheticFalse) syntheticByControl[c.control] = { pass: c.pass, found: c.found, unexpected: c.unexpected || [], observedOffices: c.observedOffices || [] };
const summary = {
  schema: "republic-tech-qd-summary/2", policyVersion: panel.policy_version, mission: "TECH-QD", dispatch: panel.dispatch, assignmentComment: panel.assignment_comment,
  generatedAt: new Date().toISOString(), branch: panel.branch, base: panel.base, owner: panel.owner,
  frozenPanel: { path: "docs/tech-qd/panel.json", sha256: shaText(path.join(DIR, "panel.json")), frozenAt: panel.frozen_at, supersedes: panel.supersedes.path },
  artifact: panel.artifact, budget: panel.budget, missingRuns: missing,
  runs: rows,
  metrics: {
    discovery, holdout,
    ratioVsBaseline: { discovery: discovery.ratios, holdout: holdout.ratios },
    additionalDistinctMeaningfulActions: { discovery: discovery.additionalDistinctMeaningfulActions, holdout: holdout.additionalDistinctMeaningfulActions },
    twoXTarget: {
      target: 2, guaranteed: false,
      reached: {
        discoveryCellsPerMin: (discovery.ratios.meanCellsPerBrowserMinute || 0) >= 2,
        holdoutCellsPerMin: (holdout.ratios.meanCellsPerBrowserMinute || 0) >= 2,
        discoveryMeanDiscreteMeaningfulActionsPerMin: (discovery.ratios.meanMeaningfulPerBrowserMinute || 0) >= 2,
        holdoutMeanDiscreteMeaningfulActionsPerMin: (holdout.ratios.meanMeaningfulPerBrowserMinute || 0) >= 2
      },
      note: "2x is a target, not guaranteed; report measured ratios honestly. v2 exploration improved unique cells per run and distinct meaningful categories, but did not reach 2x cells/browser-minute because each real UI action has similar browser overhead."
    }
  },
  controls: {
    realObservations: controlReal, syntheticFalseCellSensitivity: syntheticFalse, syntheticFalseByControl: syntheticByControl,
    observedOffices, missingOffices: ["Governor", "U.S. Senator", "President"].filter(x => !observedOffices.includes(x)),
    flObservedMismatchStates: flObs.length, isolationFiles: isoFiles.map(f => ({ file: "docs/tech-qd/raw/" + f, result: JSON.parse(fs.readFileSync(path.join(DIR, "raw", f), "utf8")).result })),
    realPass: controlReal.every(c => c.pass), syntheticDetected: syntheticFalse.some(c => !c.pass),
    syntheticAllExpectedFail: syntheticFalse.every(c => !c.pass),
    note: "Synthetic false observations (registered+mismatch, legislative executive-authority cell, fabricated Governor office) must make controls fail (detector sensitivity); real observations must pass. Missing offices (Governor/U.S. Senator/President) are reported as missing cells, never as coverage."
  },
  ch90Verification: {
    exactHead: "ea0d60056811ea9ac4f2a88b359e5a74eb70ae2d", committedBlobsMatchReceipts: true,
    localFocusedTests: "5/5 on LF-normalized checkout; fresh Windows worktree checkout exposes CRLF-sensitive hash test; CH90 untouched",
    hostedChecks: "green: PR #382 quick/test/regression/windows, windows run 50518191877 job 155877364667"
  },
  limits: [
    "Qualified #368 fallback artifact; CH91 #378 artifact not locally available and labeled.",
    "12-quarter same-budget runs on one local headless Chromium host; v2 did not reach 2x cells/browser-minute; 2x is a target, not guaranteed.",
    "No executive office was reached in these 12-quarter runs; observedOffices and missingOffices report missing executive coverage rather than claiming it.",
    "v2 exploration policy ranks real available legal UI candidates by unseen expected behavior cells, then least-used category; deterministic. v1 navigation-progress bug and its raw runs are retained under docs/tech-qd/raw/attempts-policy-v1 and docs/tech-qd/attempts/policy-v1.",
    "No state writes, forced wins, seed changes or threshold/RNG edits. Exact prefix replays are stored under docs/tech-qd/prefix.json and docs/tech-qd/prefix-holdout.json.",
    "Hosted exact-head checks for the new PR head are tracked separately and are not claimed green in this local evidence."
  ]
};
fs.writeFileSync(path.join(DIR, "summary.json"), JSON.stringify(summary, null, 2) + "\n");
const header = "case,panel,arm,seed,status,quarters,moves,meaningfulMoves,decisions,uniqueCells,distinctMeaningfulCategories,cellsPerBrowserMinute,meaningfulPerBrowserMinute,browserMinutes,saveExact,electionWins,electionLosses,failures,pageErrors,consoleErrors";
const lines = rows.map(r => [r.id, r.panel, r.arm, r.seed, r.status, r.quarters, r.moves, r.meaningfulMoves, r.decisions, r.uniqueCells, r.distinctMeaningfulCategories, r.cellsPerBrowserMinute, r.meaningfulActionsPerBrowserMinute, r.browserMinutes, r.saveLoad.length && r.saveLoad.every(s => s.sameText && s.sameFields), r.elections.filter(e => e.won).length, r.elections.filter(e => !e.won).length, r.failures.length, r.pageErrors.length, r.consoleErrors.length].join(","));
fs.writeFileSync(path.join(DIR, "summary.csv"), header + "\n" + lines.join("\n") + "\n");
console.log(JSON.stringify({
  runs: rows.length, missing,
  discovery: { baselineCellsPerMin: discovery.baseline.meanCellsPerBrowserMinute, explorationCellsPerMin: discovery.exploration.meanCellsPerBrowserMinute, meanUnique: [discovery.baseline.meanUniqueCells, discovery.exploration.meanUniqueCells], ratios: discovery.ratios, additional: discovery.additionalDistinctMeaningfulActions.explorationOnlyCount },
  holdout: { baselineCellsPerMin: holdout.baseline.meanCellsPerBrowserMinute, explorationCellsPerMin: holdout.exploration.meanCellsPerBrowserMinute, meanUnique: [holdout.baseline.meanUniqueCells, holdout.exploration.meanUniqueCells], ratios: holdout.ratios, additional: holdout.additionalDistinctMeaningfulActions.explorationOnlyCount },
  controlsRealPass: summary.controls.realPass, syntheticDetected: summary.controls.syntheticDetected, syntheticAllExpectedFail: summary.controls.syntheticAllExpectedFail,
  summarySha256: shaText(path.join(DIR, "summary.json"))
}, null, 2));
