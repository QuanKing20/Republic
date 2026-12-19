"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const ROOT = path.resolve(__dirname, "..", "..", ".."), DIR = path.join(ROOT, "docs", "tech-qd");
const sha = s => crypto.createHash("sha256").update(s).digest("hex");
const shaFile = f => sha(fs.readFileSync(f));
const files = [];
(function walk(d) { if (!fs.existsSync(d)) return; for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.(png|jpg)$/i.test(e.name)) files.push(p); } })(path.join(DIR, "shots"));
const manifest = files.sort().map(f => ({ path: path.relative(ROOT, f).replace(/\\/g, "/"), bytes: fs.statSync(f).size, sha256: shaFile(f) }));
fs.writeFileSync(path.join(DIR, "screenshot-manifest.json"), JSON.stringify({ schema: "republic-tech-qd-screenshots/1", count: manifest.length, files: manifest }, null, 2) + "\n");
const panel = JSON.parse(fs.readFileSync(path.join(DIR, "panel.json"), "utf8"));
const raw = panel.cases.map(c => ({ case: c.id, path: "docs/tech-qd/raw/" + c.id + ".json", sha256: shaFile(path.join(ROOT, "docs/tech-qd/raw", c.id + ".json")) }));
const listDir = (d, base) => !fs.existsSync(d) ? [] : fs.readdirSync(d).filter(f => f.endsWith(".json")).sort().map(f => ({ path: base + "/" + f, sha256: shaFile(path.join(d, f)) }));
const summary = JSON.parse(fs.readFileSync(path.join(DIR, "summary.json"), "utf8"));
const replayPath = path.join(DIR, "replay.json");
const replay = fs.existsSync(replayPath) ? JSON.parse(fs.readFileSync(replayPath, "utf8")) : null;
const receipts = {
  schema: "republic-tech-qd-receipts/1", mission: "TECH-QD", dispatch: panel.dispatch, branch: panel.branch, owner: panel.owner, base: panel.base,
  artifact: panel.artifact,
  panel: { path: "docs/tech-qd/panel.json", sha256: shaFile(path.join(DIR, "panel.json")) },
  summary: { json: { path: "docs/tech-qd/summary.json", sha256: shaFile(path.join(DIR, "summary.json")) }, csv: { path: "docs/tech-qd/summary.csv", sha256: shaFile(path.join(DIR, "summary.csv")) } },
  raw, isolationRaw: listDir(path.join(DIR, "raw"), "docs/tech-qd/raw").filter(x => /ch90-/.test(x.path)), oldAttempts: { baselineV0: listDir(path.join(DIR, "raw", "attempts-baseline-v0"), "docs/tech-qd/raw/attempts-baseline-v0"), isolation: listDir(path.join(DIR, "raw", "attempts-isolation"), "docs/tech-qd/raw/attempts-isolation") },
  replay: replay ? { path: "docs/tech-qd/replay.json", sha256: shaFile(replayPath), pass: replay.result } : null,
  screenshots: { path: "docs/tech-qd/screenshot-manifest.json", count: manifest.length, sha256: shaFile(path.join(DIR, "screenshot-manifest.json")) },
  tools: ["discover.cjs", "summarize.cjs", "controls.cjs", "make-receipts.cjs", "isolate-filing-mismatch.cjs"].map(f => ({ path: "tools/qa/tech-qd/" + f, sha256: shaFile(path.join(ROOT, "tools/qa/tech-qd", f)) })),
  results: {
    runs: summary.runs.length, missingRuns: summary.missingRuns,
    discovery: { baseCellsPerMin: summary.metrics.discovery.baseline.meanCellsPerBrowserMinute, exploreCellsPerMin: summary.metrics.discovery.exploration.meanCellsPerBrowserMinute, ratio: summary.metrics.ratioVsBaseline.discovery.meanCellsPerBrowserMinute },
    holdout: { baseCellsPerMin: summary.metrics.holdout.baseline.meanCellsPerBrowserMinute, exploreCellsPerMin: summary.metrics.holdout.exploration.meanCellsPerBrowserMinute, ratio: summary.metrics.ratioVsBaseline.holdout.meanCellsPerBrowserMinute },
    controlsRealPass: summary.controls.realPass, syntheticDetected: summary.controls.syntheticDetected, isolationObserved: summary.controls.isolationFiles.some(x => x.result && x.result.mismatch === true && x.result.registered === false),
    ch90Verification: { exactHeadVerified: true, localFocusedTests: "5/5 on LF-normalized checkout; fresh Windows worktree checkout exposes CRLF-sensitive hash test", hosted: "see PR #382 checks; windows pending at report time", flMismatchPrimaryTrace: "docs/ch90/raw/fl-r-uss-9105.json q23-28", flIsolation: "docs/tech-qd/raw/ch90-isolation-oh.json" }
  },
  hostedNote: "Hosted exact-head checks are tracked separately and not claimed green here."
};
fs.writeFileSync(path.join(DIR, "receipts.json"), JSON.stringify(receipts, null, 2) + "\n");
console.log(JSON.stringify({ screenshots: manifest.length, receiptsSha256: shaFile(path.join(DIR, "receipts.json")) }));
