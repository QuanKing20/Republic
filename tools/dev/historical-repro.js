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
        // Reproduced, stable, still failing on the reduced sequence, clean on the control. Reduction itself is a separate
        // measure: a case where every step is essential is a valid case, not a failure. The phase-1 rule that required a
        // shorter sequence wrongly marked two real defects as failures.
        pass: !!old.signature && old.stable && minimised !== null && again === old.signature && head === null && headFull === null,
        ms: Date.now() - t0,
      });
    } finally { tree.cleanup(); control.cleanup(); }
  }
  const reproduced = rows.filter(r => r.defectSignature && r.defectStable).length;
  const summary = { generatedAt: new Date().toISOString(), revision: revision(repo), node: process.version, cases: rows, passed: rows.filter(r => r.pass).length, total: rows.length,
    corpus: {
      realDefects: rows.length, reproduced, stableSignatures: rows.filter(r => r.defectStable).length,
      reproducedRate: +(100 * reproduced / Math.max(1, rows.length)).toFixed(1),
      negativeControlsClean: rows.filter(r => r.headSignatureOnFull === null).length,
      minimised: rows.filter(r => r.minimised && r.minimised.length < r.steps).length,
      medianMs: rows.map(r => r.ms).sort((a, b) => a - b)[Math.floor(rows.length / 2)] || 0,
      source: "defects mined from repository history; each case names the revision that had it and was cleaned on its control",
      notCounted: "the synthetic fault-injection scenario proves the crash path but is not a real defect and is not part of this rate",
    } };
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, "historical-repro.json"), JSON.stringify(summary, null, 1) + "\n");
  fs.writeFileSync(path.join(out, "corpus.json"), JSON.stringify(summary, null, 1) + "\n");
  const corpusMd = ["# Corpus of real gameplay failures", "", `Revision: \`${summary.revision.slice(0, 9)}\`  Node ${process.version}`, "",
    `${summary.corpus.reproduced} of ${summary.corpus.realDefects} real defects reproduced with a stable signature (${summary.corpus.reproducedRate}%), ${summary.corpus.minimised} reduced, ${summary.corpus.negativeControlsClean} clean on the control tree. Median case ${summary.corpus.medianMs} ms.`, "",
    "| Defect | Revision with the defect | Signature | Steps → minimised | Control |", "|---|---|---|---|---|",
    ...rows.map(r => `| ${r.scenario} | \`${r.defectRevision}\` | \`${r.defectSignature || "none"}\` | ${r.steps} → ${r.minimised ? r.minimised.length : "-"} | ${r.headSignatureOnFull === null ? "clean" : "FAILED"} |`), "",
    "The synthetic fault-injection scenario is not part of this rate. Cases are committed scenario modules, not JSON from a user's machine."];
  fs.writeFileSync(path.join(out, "corpus.md"), corpusMd.join("\n") + "\n");
  const md = ["# Historical defect reproduction", "", `Revision: \`${summary.revision.slice(0, 9)}\`  Node ${process.version}`, "",   "| Defect | Old revision | Signature on old sources | Steps → minimised | Control signature | Verdict |", "|---|---|---|---|---|---|",
    ...rows.map(r => `| ${r.scenario} | \`${r.defectRevision}\` | \`${r.defectSignature}\` | ${r.steps} → ${r.minimised ? r.minimised.length : "-"} | ${r.headSignatureOnMinimised === null ? "none (healthy)" : `\`${r.headSignatureOnMinimised}\``} | ${r.pass ? "reproduced, negative control passes" : "FAILED"} |`)];
  fs.writeFileSync(path.join(out, "historical-repro.md"), md.join("\n") + "\n");
  console.log(JSON.stringify(summary, null, 1));
  process.exitCode = summary.passed === summary.total ? 0 : 1;
})().catch(e => { console.error(e.stack || e.message); process.exitCode = 1; });
