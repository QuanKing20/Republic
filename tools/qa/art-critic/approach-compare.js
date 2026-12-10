"use strict";
// Compare evaluation approaches on the same recorded answers. No model is called and no answer is re-read for a
// better prompt: the approaches are replayed from the held-out batch, and the only new approach is a deterministic
// relation gate that uses declared metadata, not a fitted parameter.
//
//   node tools/qa/art-critic/approach-compare.js [--batch=1]
const fs = require("node:fs"), path = require("node:path");
const { relationPolicy } = require("./comparison-group");

const EVIDENCE = path.join(__dirname, "evidence");
const arg = n => { const a = process.argv.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : null; };
const N = arg("batch") || "1";
const report = JSON.parse(fs.readFileSync(path.join(EVIDENCE, "heldout-batch-" + N + ".json"), "utf8"));

const pairs = new Map();
for (const call of report.qwen.calls) {
  const row = pairs.get(call.id) || { id: call.id, family: call.family, relation: call.relation, expected: call.expected,
    approaches: {} };
  row.approaches[call.approach] = [...(row.approaches[call.approach] || []), ...(call.runs || [])];
  pairs.set(call.id, row);
}

function identity(run) {
  const a = run.answer;
  if (!a || !a.ok) return "abstained";
  const w = String(a.winner);
  if (w === "tie" || w === "abstain") return w;
  return w === "a" ? run.order[0] : run.order[1];
}

function scorePlan(plan) {
  const rows = [];
  for (const p of pairs.values()) {
    const answers = (p.approaches[plan.approach] || []).map(identity);
    const consistent = answers.length >= 2 && answers.every(x => x === answers[0]);
    const gate = plan.gate ? plan.gate(p) : null;
    const used = gate === "abstain" ? ["abstain", "abstain"] : answers;
    const identityUsed = !used.length ? "abstained" : consistent || gate === "abstain" ? used[0] : null;
    const met = p.expected === "tie-or-abstain" ? (identityUsed === "tie" || identityUsed === "abstain")
      : identityUsed === p.expected;
    rows.push({ id: p.id, relation: p.relation, expected: p.expected, answers, gate, identity: identityUsed, met });
  }
  return { met: rows.filter(r => r.met).length, pairs: rows.length, rows,
    accuracy: Math.round((rows.filter(r => r.met).length / Math.max(1, rows.length)) * 1000) / 1000 };
}

// A deterministic gate reads the declared relation, not the answer: an inappropriate comparison is declined before
// the model is asked, and the model is used only where a quality question exists.
const gate = p => (relationPolicy(p.relation).winnerMeaningful ? "vision" : "abstain");

const plans = {
  "screening-rubric (DOM only)": null,
  "vision plain prompt": { approach: "plain" },
  "vision relation-aware prompt": { approach: "grounded" },
  "relation gate + relation-aware vision": { approach: "grounded", gate },
  "relation gate + plain vision": { approach: "plain", gate },
};

const result = { schema: "republic.art.critic.approach-compare/1", at: new Date().toISOString(), batch: Number(N),
  revision: report.revision, pairs: pairs.size, model: report.qwen.model,
  screening: report.screen.summary, approaches: {} };

for (const [name, plan] of Object.entries(plans)) {
  if (!plan) {
    result.approaches[name] = { source: "group screening", met: report.screen.summary.correct, pairs: report.screen.summary.groups,
      accuracy: report.screen.summary.accuracy, note: "each view judged on its own DOM evidence; no comparison question" };
    continue;
  }
  const s = scorePlan(plan);
  // Cost: only the model calls the plan would have spent.
  const calls = [...pairs.values()].reduce((a, p) => a + (s.rows.find(r => r.id === p.id).gate === "abstain" ? 0 : (p.approaches[plan.approach] || []).length), 0);

  result.approaches[name] = { source: "vision", met: s.met, pairs: s.pairs, accuracy: s.accuracy, modelCalls: calls,
    rows: s.rows.map(r => ({ id: r.id, expected: r.expected, identity: r.identity, met: r.met, gate: r.gate })) };
}

const L = ["# Evaluation approaches on one held-out batch", ""];
L.push("Replayed from `heldout-batch-" + N + ".json` at revision `" + report.revision + "`. No new model call and no prompt",
  "changed after the answers were seen. The relation gate is logic, not a fitted threshold.", "");
L.push("| approach | source | met | pairs | accuracy | model calls |", "|---|---|---|---|---|---|");
for (const [name, a] of Object.entries(result.approaches))
  L.push("| " + name + " | " + a.source + " | " + a.met + "/" + a.pairs + " | " + a.pairs + " | " + (Math.round(a.accuracy * 1000) / 10) + "% | " + (a.modelCalls == null ? "0" : a.modelCalls) + " |");
L.push("", "## Where the vision model loses", "", "| pair | declared relation | expected | plain answers | relation-aware answers |", "|---|---|---|---|---|");
for (const p of pairs.values()) {
  const plain = (p.approaches.plain || []).map(identity).join(" / ");
  const grounded = (p.approaches.grounded || []).map(identity).join(" / ");
  L.push("| " + p.id + " | " + p.relation + " | " + p.expected + " | " + plain + " | " + grounded + " |");
}
L.push("", "## Limits", "");
L.push("- The batch has ten groups; five approaches on ten pairs rank hypotheses, not a leaderboard.");
L.push("- A vision answer is advisory. Only the screening rubric sets a decision, and it did so on DOM evidence.");
L.push("- The gate can only be as good as the declared metadata: a workspace that cannot name its own institution cannot gate.");
L.push("");
fs.writeFileSync(path.join(EVIDENCE, "APPROACH-COMPARE.md"), L.join("\n"));
fs.writeFileSync(path.join(EVIDENCE, "approach-compare.json"), JSON.stringify(result, null, 1) + "\n");
console.log(JSON.stringify({ screening: result.screening, approaches: Object.fromEntries(Object.entries(result.approaches).map(([k, v]) => [k, { met: v.met, pairs: v.pairs, accuracy: v.accuracy, calls: v.modelCalls }])) }, null, 1));
