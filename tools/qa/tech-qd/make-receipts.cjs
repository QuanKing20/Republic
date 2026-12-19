"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const ROOT = path.resolve(__dirname, "..", "..", ".."), DIR = path.join(ROOT, "docs", "tech-qd");
const sha = s => crypto.createHash("sha256").update(s).digest("hex");
const shaFile = f => /\\.(png|jpg)$/i.test(f) ? sha(fs.readFileSync(f)) : sha(fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n"));
const files = [];
(function walk(d) { if (!fs.existsSync(d)) return; for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.(png|jpg)$/i.test(e.name)) files.push(p); } })(path.join(DIR, "shots"));
const manifest = files.sort().map(f => ({ path: path.relative(ROOT, f).replace(/\\/g, "/"), bytes: fs.statSync(f).size, sha256: shaFile(f) }));
fs.writeFileSync(path.join(DIR, "screenshot-manifest.json"), JSON.stringify({ schema: "republic-tech-qd-screenshots/2", count: manifest.length, files: manifest }, null, 2) + "\n");
const panel = JSON.parse(fs.readFileSync(path.join(DIR, "panel.json"), "utf8"));
const raw = panel.cases.map(c => ({ case: c.id, path: "docs/tech-qd/raw/" + c.id + ".json", sha256: shaFile(path.join(ROOT, "docs/tech-qd/raw", c.id + ".json")) }));
const listDir = (d, base) => !fs.existsSync(d) ? [] : fs.readdirSync(d).filter(f => f.endsWith(".json")).sort().map(f => ({ path: base + "/" + f, sha256: shaFile(path.join(d, f)) }));
const summary = JSON.parse(fs.readFileSync(path.join(DIR, "summary.json"), "utf8"));
const readReplay = (name) => { const p = path.join(DIR, name); if (!fs.existsSync(p)) return null; const r = JSON.parse(fs.readFileSync(p, "utf8")); return { path: "docs/tech-qd/" + name, sha256: shaFile(p), pass: r.result, case: r.case, nMoves: r.nMoves, targetCell: r.targetCell, targetObserved: r.targetObserved, sameState: r.sameState, sameCells: r.sameCells, prefix: { path: r.prefixFile, sha256: shaFile(path.join(ROOT, r.prefixFile)) }, recordRaw: r.recordRaw, validateRaw: r.validateRaw }; };
const replay = readReplay("replay.json"), replayHoldout = readReplay("replay-holdout.json");
const receipts = {
  schema: "republic-tech-qd-receipts/2", policyVersion: panel.policy_version, mission: "TECH-QD", dispatch: panel.dispatch, branch: panel.branch, owner: panel.owner, base: panel.base,
  artifact: panel.artifact,
  panel: { path: "docs/tech-qd/panel.json", sha256: shaFile(path.join(DIR, "panel.json")), frozenAt: panel.frozen_at, supersedes: panel.supersedes.path },
  summary: { json: { path: "docs/tech-qd/summary.json", sha256: shaFile(path.join(DIR, "summary.json")) }, csv: { path: "docs/tech-qd/summary.csv", sha256: shaFile(path.join(DIR, "summary.csv")) } },
  raw, isolationRaw: listDir(path.join(DIR, "raw"), "docs/tech-qd/raw").filter(x => /ch90-/.test(x.path)),
  oldAttempts: {
    policyV1: listDir(path.join(DIR, "raw", "attempts-policy-v1"), "docs/tech-qd/raw/attempts-policy-v1"),
    policyV1Meta: !fs.existsSync(path.join(DIR, "attempts", "policy-v1")) ? [] : fs.readdirSync(path.join(DIR, "attempts", "policy-v1")).sort().map(f => ({ path: "docs/tech-qd/attempts/policy-v1/" + f, sha256: shaFile(path.join(DIR, "attempts", "policy-v1", f)) })),
    remoteAdaptive: (() => { const out = []; const base = path.join(DIR, "attempts", "remote-adaptive"); (function walk(d) { if (!fs.existsSync(d)) return; for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else out.push({ path: path.relative(ROOT, p).replace(/\\/g, "/"), sha256: shaFile(p) }); } })(base); return out.sort((a, b) => a.path < b.path ? -1 : 1); })(),
    negativeV1: listDir(path.join(DIR, "raw", "attempts-negative-v1"), "docs/tech-qd/raw/attempts-negative-v1"),
    remoteReplayRecord3: listDir(path.join(DIR, "raw", "replay-record3"), "docs/tech-qd/raw/replay-record3"),
    remoteReplayValidate3: listDir(path.join(DIR, "raw", "replay-validate3"), "docs/tech-qd/raw/replay-validate3"),
    baselineV0: listDir(path.join(DIR, "raw", "attempts-baseline-v0"), "docs/tech-qd/raw/attempts-baseline-v0"),
    harnessV1: listDir(path.join(DIR, "raw", "attempts-harness-v1"), "docs/tech-qd/raw/attempts-harness-v1"),
    isolation: listDir(path.join(DIR, "raw", "attempts-isolation"), "docs/tech-qd/raw/attempts-isolation")
  },
  replay, replayHoldout,
  screenshots: { path: "docs/tech-qd/screenshot-manifest.json", count: manifest.length, sha256: shaFile(path.join(DIR, "screenshot-manifest.json")) },
  tools: ["discover.cjs", "policy.cjs", "replay.cjs", "summarize.cjs", "controls.cjs", "make-receipts.cjs", "isolate-filing-mismatch.cjs"].map(f => ({ path: "tools/qa/tech-qd/" + f, sha256: shaFile(path.join(ROOT, "tools/qa/tech-qd", f)) })),
  results: {
    runs: summary.runs.length, missingRuns: summary.missingRuns,
    discovery: {
      baseCellsPerMin: summary.metrics.discovery.baseline.meanCellsPerBrowserMinute,
      exploreCellsPerMin: summary.metrics.discovery.exploration.meanCellsPerBrowserMinute,
      ratio: summary.metrics.discovery.ratios.meanCellsPerBrowserMinute,
      meanUniqueCells: [summary.metrics.discovery.baseline.meanUniqueCells, summary.metrics.discovery.exploration.meanUniqueCells],
      meanUniqueRatio: summary.metrics.discovery.ratios.meanUniqueCells,
      distinctMeaningfulCategoriesRatio: summary.metrics.discovery.ratios.meanDistinctMeaningfulCategories,
      additionalDistinctMeaningfulActionsExplorationOnly: summary.metrics.discovery.additionalDistinctMeaningfulActions.explorationOnlyCount
    },
    holdout: {
      baseCellsPerMin: summary.metrics.holdout.baseline.meanCellsPerBrowserMinute,
      exploreCellsPerMin: summary.metrics.holdout.exploration.meanCellsPerBrowserMinute,
      ratio: summary.metrics.holdout.ratios.meanCellsPerBrowserMinute,
      meanUniqueCells: [summary.metrics.holdout.baseline.meanUniqueCells, summary.metrics.holdout.exploration.meanUniqueCells],
      meanUniqueRatio: summary.metrics.holdout.ratios.meanUniqueCells,
      distinctMeaningfulCategoriesRatio: summary.metrics.holdout.ratios.meanDistinctMeaningfulCategories,
      additionalDistinctMeaningfulActionsExplorationOnly: summary.metrics.holdout.additionalDistinctMeaningfulActions.explorationOnlyCount
    },
    twoXTarget: summary.metrics.twoXTarget,
    controlsRealPass: summary.controls.realPass, syntheticDetected: summary.controls.syntheticDetected, syntheticAllExpectedFail: summary.controls.syntheticAllExpectedFail,
    missingOffices: summary.controls.missingOffices, observedOffices: summary.controls.observedOffices,
    isolationObserved: summary.controls.isolationFiles.some(x => x.result && x.result.mismatch === true && x.result.registered === false),
    ch90Verification: summary.ch90Verification
  },
  hostedNote: "CH90 PR #382 hosted checks are green including windows run 50518191877 job 155877364667. Hosted checks for this TECH-QD head are tracked separately on PR #386 and are not claimed green in this local evidence."
};
fs.writeFileSync(path.join(DIR, "receipts.json"), JSON.stringify(receipts, null, 2) + "\n");
console.log(JSON.stringify({ screenshots: manifest.length, receiptsSha256: shaFile(path.join(DIR, "receipts.json")), replay: replay && replay.pass, replayHoldout: replayHoldout && replayHoldout.pass }, null, 2));
