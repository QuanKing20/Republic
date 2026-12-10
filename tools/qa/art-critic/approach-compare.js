"use strict";
// Compare evaluation approaches on one recorded batch. No model is called and no prompt is edited: every vision plan
// is replayed from saved answers, and the two other plans are deterministic (the rubric, and the measured diff).
//
//   node tools/qa/art-critic/approach-compare.js [--batch=2] [--stem=heldout-batch-2]
const fs = require("node:fs"), path = require("node:path");
const { relationPolicy } = require("./comparison-group");
const { specFor, pairOf } = require("./heldout-specs");

const EVIDENCE = path.join(__dirname, "evidence");
const arg = n => { const a = process.argv.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : null; };
const BATCH = Number(arg("batch") || 2);
const STEM = arg("stem") || "heldout-batch-" + BATCH;
const report = JSON.parse(fs.readFileSync(path.join(EVIDENCE, STEM + ".json"), "utf8"));
const spec = specFor(report.batch || BATCH);

// Group the saved answers by plan name: model and prompt for a vision plan, prompt alone for the older shape.
const plans = new Map();
for (const call of report.qwen.calls || []) {
  const key = call.model ? call.model + " | " + call.prompt : "model | " + call.approach;
  const row = plans.get(key) || new Map();
  row.set(call.id, call.runs || []);
  plans.set(key, row);
}

const pairs = new Map();
for (const g of spec.groups) {
  const p = pairOf(g, report.cases);
  pairs.set(p.id, p);
}

const identityOf = run => {
  const a = run.answer;
  if (!a || !a.ok) return "abstained";
  const w = String(a.winner);
  if (w === "tie" || w === "abstain") return w;
  return w === "a" ? run.order[0] : run.order[1];
};
// "tie-or-abstain" marks a pair whose defect is below the fold: a vision model cannot be blamed for a tie, a decline
// or a correct pick of the clean screen. Only the mutated side is wrong.
const met = (identity, expected, cleanSide) => expected === "tie-or-abstain"
  ? (identity === "tie" || identity === "abstain" || identity === cleanSide) : identity === expected;

function scoreVision(planKey, gate) {
  const byPair = plans.get(planKey);
  const rows = [];
  for (const [id, p] of pairs) {
    const runs = byPair.get(id) || [];
    const answers = runs.map(identityOf);
    const consistent = answers.length >= 2 && answers.every(x => x === answers[0]);
    // The gate declines only a pair that has no shared question. One design at two widths is a tie, not a refusal.
    const declined = gate && !relationPolicy(p.relation).comparable;
    const tieOnly = gate && relationPolicy(p.relation).comparable && !relationPolicy(p.relation).winnerMeaningful;
    const identity = declined ? "abstain" : tieOnly ? "tie" : consistent ? answers[0] : null;
    rows.push({ id, relation: p.relation, expected: p.expected, answers, gated: declined || tieOnly, identity, met: met(identity, p.expected, p.a) });
  }
  return rows;
}

const result = { schema: "republic.art.critic.approach-compare/2", at: new Date().toISOString(), batch: report.batch || BATCH,
  revision: report.revision, pairs: pairs.size, screening: report.screen.summary, approaches: {} };

result.approaches["screening rubric (DOM only)"] = { source: "group screening", met: report.screen.summary.correct,
  pairs: report.screen.summary.groups, accuracy: report.screen.summary.accuracy, modelCalls: 0,
  note: "each view judged on its own DOM evidence; no comparison question" };

// The measured diff plan: the rubric limits are applied to the two views, and no model is involved.
const diffRows = [];
for (const [id, p] of pairs) {
  const policy = relationPolicy(p.relation);
  const identity = !policy.comparable ? "abstain" : !policy.winnerMeaningful ? "tie"
    : p.diff.failsA < p.diff.failsB ? p.a : p.diff.failsB < p.diff.failsA ? p.b : "tie";
  diffRows.push({ id, relation: p.relation, expected: p.expected, identity, met: met(identity, p.expected, p.a), failsA: p.diff.failsA, failsB: p.diff.failsB });
}
result.approaches["measured diff + relation gate (no model)"] = { source: "deterministic", met: diffRows.filter(r => r.met).length,
  pairs: diffRows.length, accuracy: Math.round((diffRows.filter(r => r.met).length / Math.max(1, diffRows.length)) * 1000) / 1000,
  modelCalls: 0, rows: diffRows, note: "the same limits the rubric applies, applied pairwise; the answer is in the evidence" };

for (const key of plans.keys()) {
  const raw = scoreVision(key, false);
  const gated = scoreVision(key, true);
  const calls = [...plans.get(key).values()].reduce((a, r) => a + r.length, 0);
  result.approaches[key] = { source: "vision", met: raw.filter(r => r.met).length, pairs: raw.length,
    accuracy: Math.round((raw.filter(r => r.met).length / Math.max(1, raw.length)) * 1000) / 1000,
    consistent: raw.filter(r => r.answers.length >= 2 && r.answers.every(x => x === r.answers[0])).length,
    modelCalls: calls, rows: raw };
  result.approaches[key + " + relation gate"] = { source: "vision + gate", met: gated.filter(r => r.met).length, pairs: gated.length,
    accuracy: Math.round((gated.filter(r => r.met).length / Math.max(1, gated.length)) * 1000) / 1000,
    consistent: gated.filter(r => r.gated || (r.answers.length >= 2 && r.answers.every(x => x === r.answers[0]))).length,
    modelCalls: gated.filter(r => !r.gated).reduce((a, r) => a + (plans.get(key).get(r.id) || []).length, 0), rows: gated,
    note: "declined and tie-only pairs need no call, so the vision calls fall" };
}

const L = ["# Evaluation approaches on batch " + result.batch, ""];
L.push("Replayed from `" + STEM + ".json` at revision `" + report.revision + "`. No new model call and no prompt changed after",
  "the answers were seen. Two plans use no model at all.", "");
L.push("| approach | source | met | pairs | accuracy | model calls |", "|---|---|---|---|---|---|");
for (const [name, a] of Object.entries(result.approaches))
  L.push("| " + name + " | " + a.source + " | " + a.met + "/" + a.pairs + " | " + a.pairs + " | " + (Math.round(a.accuracy * 1000) / 10) + "% | " + a.modelCalls + " |");
L.push("", "## Per pair", "", "| pair | relation | expected | measured diff | vision (first plan) | gated |", "|---|---|---|---|---|---|");
const firstName = [...plans.keys()][0];
for (const [id, p] of pairs) {
  const d = diffRows.find(r => r.id === id), v = (result.approaches[firstName] || { rows: [] }).rows.find(r => r.id === id);
  L.push("| " + id + " | " + p.relation + " | " + p.expected + " | " + d.identity + " (" + d.failsA + "/" + d.failsB + ") | " + (v ? v.answers.join(" / ") : "-") + " | " + (v ? v.identity || "-" : "-") + " |");
}
L.push("", "## Limits", "");
L.push("- The measured-diff plan is not an independent critic: it applies the rubric the screening already applies. Its");
L.push("  100% is a check that the pairwise reading agrees with the group decision, not new evidence about quality.");
L.push("- A vision answer stays advisory. No plan here lets a model set a screening decision.");
L.push("- A relation gate can only work when the workspace declares its own identity; an unknown relation declines the pair.");
L.push("");
fs.writeFileSync(path.join(EVIDENCE, "APPROACH-COMPARE-" + result.batch + ".md"), L.join("\n"));
fs.writeFileSync(path.join(EVIDENCE, "approach-compare-" + result.batch + ".json"), JSON.stringify(result, null, 1) + "\n");
console.log(L.join("\n"));
