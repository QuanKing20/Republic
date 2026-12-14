"use strict";
// Reproduce historical defects on the sources that had them and prove the negative control at HEAD: the same
// (minimised) action sequence must fail with the same signature on the old tree and pass on the current tree.
// Writes qa-report/toolkit/historical-repro.{json,md}. Exit 0 only when every case flips.
const fs = require("node:fs"), path = require("node:path");
const { capture, runSequence, materialize, revision } = require("./replay");
const { minimize } = require("./replay-minimize");
const { scenarios } = require("./replay/scenarios");

const repo = process.cwd(), out = path.resolve(repo, "qa-report/toolkit");
const MAX_RUNS = 120;
const cases = scenarios.filter(s => s.class === "historical" && s.history.defect);

(async () => {
  const rows = [];
  for (const scen of cases) {
    const tree = materialize(repo, scen.history.defect), controlRev = scen.history.control || null;
    const control = controlRev ? materialize(repo, controlRev) : { root: repo, cleanup() {} };
    try {
      const t0 = Date.now();
      const old = capture(scen, { root: tree.root });
      const m = old.signature ? await minimize(scen.steps.map(s => s.id), seq => runSequence(scen, { root: tree.root, stepIds: seq }).signature, { maxRuns: MAX_RUNS }) : null;
      const minimised = m && m.status === "reproduced" ? m.actions : null;
      const again = minimised ? runSequence(scen, { root: tree.root, stepIds: minimised }).signature : null;
      const head = minimised ? runSequence(scen, { root: control.root, stepIds: minimised }).signature : null;
      const headFull = runSequence(scen, { root: control.root }).signature;
      rows.push({
        scenario: scen.id, title: scen.title, defectRevision: scen.history.defect, fixedRevision: scen.history.fixed, controlRevision: controlRev || "HEAD",
        defectSignature: old.signature, defectStable: old.stable, steps: scen.steps.length,
        minimised, minimisedRuns: m ? m.runs : 0, minimisedSignature: again,
        headSignatureOnMinimised: head, headSignatureOnFull: headFull,
        pass: !!old.signature && old.stable && minimised && minimised.length < scen.steps.length && again === old.signature && head === null && headFull === null,
        ms: Date.now() - t0,
      });
    } finally { tree.cleanup(); control.cleanup(); }
  }
  const summary = { generatedAt: new Date().toISOString(), revision: revision(repo), node: process.version, cases: rows, passed: rows.filter(r => r.pass).length, total: rows.length };
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, "historical-repro.json"), JSON.stringify(summary, null, 1) + "\n");
  const md = ["# Historical defect reproduction", "", `Revision: \`${summary.revision.slice(0, 9)}\`  Node ${process.version}`, "",   "| Defect | Old revision | Signature on old sources | Steps → minimised | Control signature | Verdict |", "|---|---|---|---|---|---|",
    ...rows.map(r => `| ${r.scenario} | \`${r.defectRevision}\` | \`${r.defectSignature}\` | ${r.steps} → ${r.minimised ? r.minimised.length : "-"} | ${r.headSignatureOnMinimised === null ? "none (healthy)" : `\`${r.headSignatureOnMinimised}\``} | ${r.pass ? "reproduced, negative control passes" : "FAILED"} |`)];
  fs.writeFileSync(path.join(out, "historical-repro.md"), md.join("\n") + "\n");
  console.log(JSON.stringify(summary, null, 1));
  process.exitCode = summary.passed === summary.total ? 0 : 1;
})().catch(e => { console.error(e.stack || e.message); process.exitCode = 1; });
