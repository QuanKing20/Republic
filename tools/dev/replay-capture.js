"use strict";
// Capture a reproducible failure: run a committed scenario twice, store the revision, source hash, boot time and the
// stable signature. `--rev` replays an older revision's own sources; `--minimize` reduces the step sequence to the
// essential actions with the existing replay minimizer. Writes JSON under qa-report/toolkit/replay by default.
const fs = require("node:fs"), path = require("node:path");
const { capture, runSequence, materialize, revision } = require("./replay");
const { minimize } = require("./replay-minimize");
const { byId } = require("./replay/scenarios");

const args = process.argv.slice(2), flag = n => { const a = args.find(x => x.startsWith(`--${n}=`)); return a ? a.split("=").slice(1).join("=") : null; };
const id = args.find(a => !a.startsWith("--"));
if (!id) { console.error("usage: node tools/dev/replay-capture.js <scenario-id> [--rev=<git-rev>] [--minimize] [--max-runs=120] [--out=dir]"); process.exit(2); }
const repo = process.cwd(), rev = flag("rev"), outDir = path.resolve(repo, flag("out") || "qa-report/toolkit/replay"), maxRuns = +(flag("max-runs") || 120);

(async () => {
  const scen = byId(id);
  let tree = { root: repo, cleanup() {} };
  try {
    if (rev) tree = materialize(repo, rev);
    const rec = capture(scen, { root: tree.root });
    const result = { ...rec, requestedRevision: rev ? revision(repo) : null, replayedRevision: rev || revision(repo), minimised: null };
    if (args.includes("--minimize")) {
      const t0 = Date.now();
      const oracle = seq => runSequence(scen, { root: tree.root, stepIds: seq }).signature;
      const m = await minimize(scen.steps.map(s => s.id), oracle, { maxRuns });
      const after = m.status === "reproduced" ? [runSequence(scen, { root: tree.root, stepIds: m.actions }).signature, runSequence(scen, { root: tree.root, stepIds: m.actions }).signature] : [];
      result.minimised = { status: m.status, actions: m.actions || null, originalLength: m.originalLength, runs: m.runs, budgetLimited: !!m.budgetLimited, minimality: m.minimality || null,
        stableAfterMinimisation: after.length === 2 && after[0] === after[1] && after[0] === m.signature, ms: Date.now() - t0 };
    }
    fs.mkdirSync(outDir, { recursive: true });
    const file = path.join(outDir, `${id}-${(rev || rec.revision).slice(0, 8)}.json`);
    fs.writeFileSync(file, JSON.stringify(result, null, 1) + "\n");
    console.log(JSON.stringify({ ...result, file }, null, 1));
    process.exitCode = result.stable ? 0 : 1;
  } finally { tree.cleanup(); }
})().catch(e => { console.error(e.stack || e.message); process.exitCode = 1; });
