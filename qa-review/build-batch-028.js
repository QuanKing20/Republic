"use strict";
// Review batch 028 (claude-qa lane, issue #65): one test function, found while scanning every test for assertions that can be skipped (CLAUDE.md: 'no conditional asserts that skip the check').
//   tests/m10.test.js 'M10 constituents' (19d6370e) - its consequence assertions were inside `if (helped)`, and in the seeded game (seed 44) the agency never moved the case, so 'a helped constituent
//   remembers' and 'the case closes the story' never ran. Replaced by a twenty-seed sweep in which both outcomes must occur (11 helped, 9 not) and every seed asserts its own branch.
//   Mutation: removing remember(c,"help",7,...) from STY.con's ok() fails the new test at seed 45; the old test passed it.
// The other 22 unreviewed functions of m10.test.js were not read and stay unreviewed. The scan also looked at the other conditional asserts: tests/m9.test.js (the `if (d0.fin.includes("OH"))` branch does run:
// the finalists are LA, OH, AK, ND) and tests/projects.test.js (both branches asserted) are fine. Usage: node qa-review/build-batch-028.js
const fs = require("node:fs"), path = require("node:path");
const { sourceOf } = require("../tools/qa/review-packets");
const arg = (n, d) => (process.argv.find(a => a.startsWith("--" + n + "=")) || "").slice(n.length + 3) || d;
const plan = JSON.parse(fs.readFileSync(path.resolve(arg("packets", "qa-report/review-packets"), "plan.json"), "utf8")), out = {}; let n = 0;
const one = s => s.replace(/\s+/g, " ").slice(0, 70).trim() + "…";
for (const p of plan.packets.filter(p => p.owner === "claude-qa")) for (const t of p.tasks) {
  if (t.kind !== "function" || t.path !== "tests/m10.test.js" || !t.key.startsWith("19d6370e")) continue; const s = sourceOf(t);
  (out[p.id] = out[p.id] || []).push({ key: t.key, body: t.body, contextBlobs: [...new Set(t.occurrences.map(x => x.blob))], disposition: "improvement", severity: "high", status: "fixed",
    evidence: `${s ? one(s.text.trim()) : "(source unavailable)"} - the consequence assertions (a helped constituent remembers; the story closes) sat inside if (helped), and with seed 44 the agency never moved the case, so they never ran. Now a twenty-seed sweep asserts the helped branch and the unhelped branch for every seed and requires at least five of each (measured 11 and 9). Mutation (remembering removed from STY.con) fails the new test at seed 45; the old test passed it.`,
    nextAction: "None: repaired in this branch. The remaining 22 functions of m10.test.js are unreviewed." }); n++;
}
if (n !== 1) throw new Error("expected exactly one task, found " + n);
for (const [packet, decisions] of Object.entries(out)) fs.writeFileSync(path.join(__dirname, "reports", packet + ".batch028.json"), JSON.stringify({ packet, reviewer: "Claude 2 (claude-qa)", batch: "028", decisions }, null, 1) + "\n");
console.log(JSON.stringify({ decisions: n }));
