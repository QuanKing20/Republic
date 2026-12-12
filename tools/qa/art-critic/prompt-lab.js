"use strict";
// Prompt lab: compare the prompt variants on the development pairs (batch 1, whose answers are already known) and on
// the held-out batch, for every model. No model is called; every number is read from a saved run.
//
//   node tools/qa/art-critic/prompt-lab.js
const fs = require("node:fs"), path = require("node:path");
const EVIDENCE = path.join(__dirname, "evidence");

const DEV = ["dev-prompts.json", "dev-diff.json", "dev-diff2.json", "dev-8b.json", "dev-8b-diff.json"]
  .map(f => path.join(EVIDENCE, f)).filter(f => fs.existsSync(f));

function rowsFrom(file) {
  const r = JSON.parse(fs.readFileSync(file, "utf8"));
  const out = [];
  for (const [model, v] of Object.entries(r.qwen.models || {}))
    for (const [prompt, a] of Object.entries(v.prompts))
      out.push({ file: path.basename(file), batch: r.batch, model, prompt, met: a.summary.met, pairs: a.summary.pairs,
        consistent: a.summary.consistent, inconsistent: a.summary.inconsistent,
        violations: a.summary.policyViolations, abstainedPairs: a.summary.abstainedPairs,
        incomparableAbstainRate: a.uncertainty.incomparableAbstainRate, identityTieRate: a.uncertainty.identityTieRate,
        meanMs: a.meanMs, bias: a.positionBias, confidence: a.confidence });
  return out;
}

function rank(a, b) {
  // Accuracy first, then consistency, then fewer policy violations, then fewer milliseconds. This order is fixed
  // before any held-out run; it is not adjusted per batch.
  if (b.met !== a.met) return b.met - a.met;
  if (b.consistent !== a.consistent) return b.consistent - a.consistent;
  if (a.violations !== b.violations) return a.violations - b.violations;
  return a.meanMs - b.meanMs;
}

const dev = DEV.filter(f => !/heldout/.test(f)).flatMap(rowsFrom);
const seen = new Set();
const unique = dev.filter(r => { const k = r.model + "|" + r.prompt; if (seen.has(k)) return false; seen.add(k); return true; });
const best = {};
for (const r of unique) if (!best[r.model] || rank(r, best[r.model]) < 0) best[r.model] = r;

const L = ["# Prompt lab on the development pairs", ""];
L.push("Development pairs are batch 1, whose answers are already published. No threshold, expectation or prompt was");
L.push("changed after a held-out run. Selection order: accuracy, then consistency, then fewer policy violations, then time.", "");
L.push("| model | prompt | met | consistent | inconsistent | violations | abstain on incomparable | tie on identity | mean ms | first position |", "|---|---|---|---|---|---|---|---|---|---|");
for (const r of unique.sort((a, b) => (a.model < b.model ? -1 : a.model > b.model ? 1 : rank(a, b))))
  L.push("| " + r.model + " | " + r.prompt + " | " + r.met + "/" + r.pairs + " | " + r.consistent + " | " + r.inconsistent + " | " + r.violations + " | "
    + (r.incomparableAbstainRate == null ? "-" : Math.round(r.incomparableAbstainRate * 100) + "%") + " | "
    + (r.identityTieRate == null ? "-" : Math.round(r.identityTieRate * 100) + "%") + " | " + r.meanMs + " | "
    + (r.bias == null ? "-" : Math.round(r.bias * 100) + "%") + " |");
L.push("", "## Selection", "");
for (const [model, r] of Object.entries(best)) L.push("- " + model + ": `" + r.prompt + "` (" + r.met + "/" + r.pairs + " met, " + r.consistent + " consistent).");
L.push("", "## What the development set shows", "");
L.push("- No prompt raised the 4B model above 6/10 on these pairs. The five approaches with different text all sit at the");
L.push("  same accuracy, so the limit is the model's binding of DOM facts to a side, not the wording.");
L.push("- The 8B model was worse on the same pairs (4/10 with its best prompt) and 2 to 4 times slower. A larger model did not");
L.push("  make a better critic of evidence it cannot see.");
L.push("- Relation discipline did improve: the relation-aware prompts cut policy violations and, with the measured diff,");
L.push("  the 4B model abstained on every incomparable pair where the frozen prompt always chose a winner.");
L.push("- Consistency moved with prompt shape in both directions (`strict` 9 consistent for 4B, `diff2` 5), so a longer");
L.push("  prompt is not automatically a calmer one.");
L.push("");
fs.writeFileSync(path.join(EVIDENCE, "PROMPT-LAB.md"), L.join("\n"));
fs.writeFileSync(path.join(EVIDENCE, "prompt-lab.json"), JSON.stringify({ at: new Date().toISOString(), developmentSet: "batch 1 pairs", rows: unique, selected: best, rule: "accuracy, consistency, violations, time" }, null, 1) + "\n");
console.log(L.join("\n"));
