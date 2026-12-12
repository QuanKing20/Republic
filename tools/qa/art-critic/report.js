"use strict";
// Render the benchmark receipt from the JSON artifacts. No model runs here; every number is read from the files.
const fs = require("node:fs"), path = require("node:path");
const OUT = path.join(__dirname, "..", "..", "..", "qa-report", "art-critic");
const r = JSON.parse(fs.readFileSync(path.join(OUT, "benchmark.json"), "utf8"));
const q = r.qwen, d = r.dino, m = r.metrics, L = [];
L.push("# Independent art-critic benchmark", "");
L.push("Generated " + r.at + " from " + r.corpus.cases + " captured cases at " + r.corpus.viewport.join("x") + ".");
L.push("Hard gates are objective and blocking. Artistic criteria are advisory. AI opinions are never owner labels.", "");
L.push("## Screening", "", "| set | n | accept | revise | reject | abstain | false approval | false rejection | functional fail | artistic fail |", "|---|---|---|---|---|---|---|---|---|---|");
for (const [name, x] of Object.entries({ defects: m.all.defects, strong: m.all.strong, repairs: m.all.repairs }))
  L.push("| " + name + " | " + x.n + " | " + x.accept + " | " + x.revise + " | " + x.reject + " | " + x.abstain + " | " + (x.falseApprovalRate == null ? "-" : x.falseApprovalRate + "%") + " | " + (x.falseRejectionRate == null ? "-" : x.falseRejectionRate + "%") + " | " + x.functionalFail + " | " + x.artisticFail + " |");
L.push("", "| split | defects flagged | strong accepted | repairs accepted |", "|---|---|---|---|");
for (const k of ["calibration", "heldout", "extra"]) {
  const x = m[k];
  L.push("| " + k + " | " + (x.defects.n ? (x.defects.n - x.defects.accept) + "/" + x.defects.n : "-") + " | " + x.strong.accept + "/" + x.strong.n + " | " + x.repairs.accept + "/" + x.repairs.n + " |");
}
L.push("", "The abstention control (no DOM evidence) returned **" + r.abstainControl.decision + "**: " + r.abstainControl.why, "");
L.push("## Failure locations and repairs", "", "| defect | criterion that fired | defect decision | repair accepted | score before -> after |", "|---|---|---|---|---|");
for (const [v, x] of Object.entries(r.perVariant))
  L.push("| " + v + " | " + x.criterion.join(", ") + " | " + (x.accepted ? "accepted" : "flagged") + " | " + x.repairsAccepted + "/" + x.repairs + " | " + (x.scoreBefore[0] == null ? "-" : x.scoreBefore[0]) + " -> " + (x.scoreAfter[0] == null ? "-" : x.scoreAfter[0]) + " |");
L.push("", "## Developer-facing criticism (two samples)", "");
for (const s of r.sampleCritique) {
  L.push("### " + s.id + " - " + s.decision, "");
  for (const f of s.findings) L.push("- **" + f.id + "** (" + f.kind + ", " + f.status + "): " + f.reason + (f.action ? " Action: " + f.action : ""));
  L.push("");
}
if (q) {
  L.push("## Local Qwen3-VL comparison", "");
  L.push("- Model: " + q.model + "; " + q.runs + " calls in both orders; mean " + q.meanMs + " ms per call.");
  L.push("- Answered " + q.answered + ", abstained " + q.abstained + ". Consistent pairs " + q.consistentPairs + ", inconsistent " + q.inconsistentPairs + ".");
  L.push("- Visible pairs: " + q.visible.correct + "/" + q.visible.pairs + " correct (" + q.visible.inconsistent + " flipped when the order reversed).");
  L.push("- DOM-only pairs (clip, repetition): " + q.domOnly.tieOrClean + "/" + q.domOnly.pairs + " tied or chose the clean screen. " + q.domOnly.note);
  L.push("- Identical controls tied: " + q.controls.tied + "/" + q.controls.pairs + ".");
  L.push("- Runs that chose a defective image: " + q.acceptedDefectRuns + ". First-position answers: " + Math.round((q.positionBias || 0) * 100) + "% of answered runs.");
}
if (d) {
  L.push("", "## DINOv2/v3", "");
  L.push("- Models: " + Object.keys(d.models).join(", ") + "; load errors: " + (Object.keys(d.errors || {}).length ? JSON.stringify(d.errors) : "none") + ".");
  L.push("- Variant pairs at or above 0.995 cosine: " + d.variantPairsAbove995 + " (a defect often leaves the first viewport unchanged).");
  L.push("- Cross-screen pairs at or above 0.995: " + d.crossScreenPairsAbove995 + "; mean cross-screen cosine " + d.meanCrossScreenCosine + ".");
  L.push("- " + d.note);
}
L.push("", "## Limits", "");
for (const x of r.limitations) L.push("- " + x);
L.push("", "## Reproduce", "");
L.push("1. `node tools/qa/art-critic/dom-evidence.js` (Playwright).");
L.push("2. `python tools/qa/art-critic/dino_embed.py` (local interpreter with torch and transformers).");
L.push("3. `node tools/qa/art-critic/qwen_vision.js` (Ollama qwen3-vl:4b-instruct, sequential).");
L.push("4. `node tools/qa/art-critic/calibrate.js` then `node tools/qa/art-critic/report.js`.");
L.push("5. `node --test tests/art-critic.test.js tests/decision-audit.test.js tests/layout-audit.test.js`.");
L.push("");
fs.writeFileSync(path.join(OUT, "benchmark.md"), L.join("\n"));
console.log(JSON.stringify({ md: "qa-report/art-critic/benchmark.md", defects: m.all.defects, strong: m.all.strong, repairs: m.all.repairs, extra: m.extra.strong, qwen: q ? { abstained: q.abstained, visible: q.visible, domOnly: q.domOnly, controls: q.controls } : null }));
