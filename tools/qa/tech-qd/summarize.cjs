"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const ROOT = path.resolve(__dirname, "..", "..", ".."), DIR = path.join(ROOT, "docs", "tech-qd");
const panel = JSON.parse(fs.readFileSync(path.join(DIR, "panel.json"), "utf8"));
const sha = s => crypto.createHash("sha256").update(s).digest("hex");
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
    quarters: r.final && r.final.q, moves: (r.moves || []).length, decisions: (r.decisions || []).length,
    cells: cells.length, uniqueCells: new Set(cells).size, stateCells: r.stateCells || [], actionCells: r.actionCells || [], eventCells: r.eventCells || [],
    meaningfulMoves: Object.values(moveKinds).reduce((a, b) => a + b, 0), distinctMeaningfulCategories: Object.keys(moveKinds).length, meaningfulCategoryCounts: moveKinds,
    cellsPerBrowserMinute: +(new Set(cells).size / minutes).toFixed(2), meaningfulActionsPerBrowserMinute: +(Object.values(moveKinds).reduce((a, b) => a + b, 0) / minutes).toFixed(2),
    browserMinutes: +minutes.toFixed(3), saveLoad: r.saveLoad || [], elections: r.elections || [], failures: r.failures || [], pageErrors: r.pageErrors || [], consoleErrors: r.consoleErrors || [],
    final: r.final, replayPrefix: r.replayPrefix || null
  };
});
const byArm = arm => rows.filter(r => r.arm === arm);
const mean = (a, k) => a.length ? +(a.reduce((x, r) => x + r[k], 0) / a.length).toFixed(2) : 0;
const unionCells = a => new Set(a.flatMap(r => [...r.actionCells, ...r.stateCells, ...r.eventCells])).size;
const armStats = a => ({ runs: a.length, uniqueCellsPooled: unionCells(a), meanUniqueCells: mean(a, "uniqueCells"), meanCellsPerBrowserMinute: mean(a, "cellsPerBrowserMinute"), meanDistinctMeaningfulCategories: mean(a, "distinctMeaningfulCategories"), meanMeaningfulMoves: mean(a, "meaningfulMoves"), unionMeaningfulCategories: [...new Set(a.flatMap(r => Object.keys(r.meaningfulCategoryCounts)))].sort(), meanMeaningfulPerBrowserMinute: mean(a, "meaningfulActionsPerBrowserMinute"), totalBrowserMinutes: +a.reduce((x, r) => x + r.browserMinutes, 0).toFixed(2), electionsWon: a.reduce((x, r) => x + r.elections.filter(e => e.won).length, 0), electionsLost: a.reduce((x, r) => x + r.elections.filter(e => !e.won).length, 0), saveExact: a.filter(r => r.saveLoad.length && r.saveLoad.every(s => s.sameText && s.sameFields)).length, failures: a.reduce((x, r) => x + r.failures.length + r.pageErrors.length + r.consoleErrors.length, 0) });
const perPanelArm = (panelName, arm) => armStats(rows.filter(r => r.panel === panelName && r.arm === arm));
const ratio = (a, b, k) => b && b[k] ? +(a[k] / b[k]).toFixed(2) : null;
const discovery = { baseline: perPanelArm("discovery", "baseline"), exploration: perPanelArm("discovery", "exploration") };
const holdout = { baseline: perPanelArm("holdout", "baseline"), exploration: perPanelArm("holdout", "exploration") };
// CH90 FL + isolation false-cell fixtures
const ch90Fl = fs.existsSync(path.join(ROOT, "docs/ch90/raw/fl-r-uss-9105.json")) ? JSON.parse(fs.readFileSync(path.join(ROOT, "docs/ch90/raw/fl-r-uss-9105.json"), "utf8")) : null;
const flObs = [];
if (ch90Fl) for (const q of ch90Fl.quarters || []) { const s = q.snapshot; if (s && s.run === "ss" && s.campaign && s.campaign.k === "seat") flObs.push({ office: s.office, mismatch: true, registered: false, cells: [] }); }
const isoFiles = fs.existsSync(path.join(DIR, "raw")) ? fs.readdirSync(path.join(DIR, "raw")).filter(f => /^ch90-.*\.json$/.test(f)) : [];
const iso = isoFiles.map(f => JSON.parse(fs.readFileSync(path.join(DIR, "raw", f), "utf8")));
for (const x of iso) { if (x.afterFile) flObs.push({ office: x.afterFile.office, mismatch: x.afterFile.mismatch, registered: x.afterFile.registered, cells: [] }); }
const realObs = rows.map(r => ({ office: (r.final && r.final.office) || "", mismatch: !!(r.final && r.final.mismatch), registered: !!(r.final && r.final.registered), cells: r.actionCells }));
const controlReal = controls.checkObservations(realObs.concat(flObs), { expectNoUnreached: true });
const syntheticFalse = controls.checkObservations([{ office: "State Representative", mismatch: true, registered: true, cells: ["act|inbox:sign:sign|office=0:State Representative|camp=seat/prim/in"] }, { office: "State Representative", mismatch: false, registered: false, cells: ["act|inbox:exec:x|office=0:State Representative|camp=seat/prim/in"] }], { expectNoUnreached: true });
const summary = {
  schema: "republic-tech-qd-summary/1", mission: "TECH-QD", dispatch: panel.dispatch, assignmentComment: panel.assignment_comment,
  generatedAt: new Date().toISOString(), branch: panel.branch, base: panel.base, owner: panel.owner,
  frozenPanel: { path: "docs/tech-qd/panel.json", sha256: sha(fs.readFileSync(path.join(DIR, "panel.json"))) },
  artifact: panel.artifact, budget: panel.budget, missingRuns: missing,
  runs: rows,
  metrics: {
    discovery, holdout,
    ratioVsBaseline: {
      discovery: { uniqueCellsPooled: ratio(discovery.exploration, discovery.baseline, "uniqueCellsPooled"), meanUniqueCells: ratio(discovery.exploration, discovery.baseline, "meanUniqueCells"), meanCellsPerBrowserMinute: ratio(discovery.exploration, discovery.baseline, "meanCellsPerBrowserMinute"), meanDistinctMeaningfulCategories: ratio(discovery.exploration, discovery.baseline, "meanDistinctMeaningfulCategories"), meanMeaningfulPerBrowserMinute: ratio(discovery.exploration, discovery.baseline, "meanMeaningfulPerBrowserMinute") },
      holdout: { uniqueCellsPooled: ratio(holdout.exploration, holdout.baseline, "uniqueCellsPooled"), meanUniqueCells: ratio(holdout.exploration, holdout.baseline, "meanUniqueCells"), meanCellsPerBrowserMinute: ratio(holdout.exploration, holdout.baseline, "meanCellsPerBrowserMinute"), meanDistinctMeaningfulCategories: ratio(holdout.exploration, holdout.baseline, "meanDistinctMeaningfulCategories"), meanMeaningfulPerBrowserMinute: ratio(holdout.exploration, holdout.baseline, "meanMeaningfulPerBrowserMinute") }
    },
    twoXTarget: { target: 2, guaranteed: false, reached: { discoveryCellsPerMin: ratio(discovery.exploration, discovery.baseline, "meanCellsPerBrowserMinute") >= 2, holdoutCellsPerMin: ratio(holdout.exploration, holdout.baseline, "meanCellsPerBrowserMinute") >= 2 }, note: "2x is a target, not guaranteed; report measured ratios honestly." }
  },
  controls: {
    realObservations: controlReal, syntheticFalseCellSensitivity: syntheticFalse,
    flObservedMismatchStates: flObs.length, isolationFiles: isoFiles.map(f => ({ file: "docs/tech-qd/raw/" + f, result: JSON.parse(fs.readFileSync(path.join(DIR, "raw", f), "utf8")).result })),
    realPass: controlReal.every(c => c.pass), syntheticDetected: syntheticFalse.some(c => !c.pass),
    note: "Synthetic false observations must make controls fail (detector sensitivity); real observations must pass. Missing offices (Governor/U.S. Senator/President) are reported as missing cells, never as coverage."
  },
  limits: [
    "Qualified #368 fallback artifact; CH91 #378 artifact not locally available and labeled.",
    "12-quarter same-budget runs on one local headless Chromium host; not a guarantee of 2x and not a full-career executive coverage proof.",
    "No executive office was reached in these 12-quarter runs; executive control evidence remains missing rather than claimed.",
    "Exploration policy chooses among real available UI controls by cell novelty/least-used category; deterministic tie-break. No state writes, forced wins, seed changes or threshold/RNG edits.",
    "Hosted exact-head checks are tracked separately and not claimed green here."
  ]
};
fs.writeFileSync(path.join(DIR, "summary.json"), JSON.stringify(summary, null, 2) + "\n");
const header = "case,panel,arm,seed,status,quarters,moves,decisions,uniqueCells,distinctMeaningfulCategories,cellsPerBrowserMinute,meaningfulPerBrowserMinute,browserMinutes,saveExact,electionWins,electionLosses,failures,pageErrors,consoleErrors";
const lines = rows.map(r => [r.id, r.panel, r.arm, r.seed, r.status, r.quarters, r.moves, r.decisions, r.uniqueCells, r.distinctMeaningfulCategories, r.cellsPerBrowserMinute, r.meaningfulActionsPerBrowserMinute, r.browserMinutes, r.saveLoad.length && r.saveLoad.every(s => s.sameText && s.sameFields), r.elections.filter(e => e.won).length, r.elections.filter(e => !e.won).length, r.failures.length, r.pageErrors.length, r.consoleErrors.length].join(","));
fs.writeFileSync(path.join(DIR, "summary.csv"), header + "\n" + lines.join("\n") + "\n");
console.log(JSON.stringify({ runs: rows.length, missing, discovery: { baseline: discovery.baseline.meanCellsPerBrowserMinute, exploration: discovery.exploration.meanCellsPerBrowserMinute }, holdout: { baseline: holdout.baseline.meanCellsPerBrowserMinute, exploration: holdout.exploration.meanCellsPerBrowserMinute }, ratio: summary.metrics.ratioVsBaseline, controlsRealPass: summary.controls.realPass, syntheticDetected: summary.controls.syntheticDetected, summarySha256: sha(fs.readFileSync(path.join(DIR, "summary.json"))) }, null, 2));
