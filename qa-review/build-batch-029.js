"use strict";
// Review batch 029 (claude-qa lane, issue #65): two test functions found by the assertion census (tools/qa/lab/assertion-census.js), which runs every test file and counts the assertions each test executes.
// Of 1,004 counted tests, two executed none:
//   tests/m9.test.js 'committee chairs are won through relationships' (45f48b8a) - began with `if (me != maj) { return; }`; the default player (a Democrat) never holds the Ohio House majority, so every assertion was skipped in
//     every run. Its `friends` parameter was never used either, so the title's claim 'friends deliver, strangers do not' was never measured. Now: a Republican player, the premise asserted, the race presented with sxAsk
//     (the story had no pending decision, so sxDo returned at once), and a second test that measures friends against strangers. The game logic was fine; the test was dead. Removing the relationship term from the
//     support formula in STY.chr fails the new test (0.1 vs 0.1).
//   tests/game.test.js 'player can hold every office and keep simulating' (f58a627b) - a smoke test with no assertion; now asserts that 56 quarters were simulated and the office codes stayed real (a governor or
//     President forced in mid-term may leave office by election inside eight quarters, which the first draft of the assertion wrongly forbade).
// Usage: node qa-review/build-batch-029.js
const fs = require("node:fs"), path = require("node:path");
const { sourceOf } = require("../tools/qa/review-packets");
const plan = JSON.parse(fs.readFileSync(path.resolve(process.argv.find(a => a.startsWith("--packets="))?.slice(10) || "qa-report/review-packets", "plan.json"), "utf8")), out = {}; let n = 0;
const one = s => s.replace(/\s+/g, " ").slice(0, 70).trim() + "…";
const R = {
  "45f48b8a": ["high", "the chair-race test could not fail: an early return before the first assertion in every run (found by the assertion census: 0 assertions executed). Rebuilt as described in the batch header; the unreachable assertions ran for the first time and passed once the story was presented, so the game was right and the test was dead.", "None: repaired in this branch."],
  "f58a627b": ["low", "smoke test with no assertion: it fails only if tick or render throws. Now also asserts the quarter count and that the office codes stay real.", "None: repaired in this branch."]
};
for (const p of plan.packets.filter(p => p.owner === "claude-qa")) for (const t of p.tasks) {
  const r = t.kind === "function" && R[t.key.slice(0, 8)]; if (!r || !["tests/m9.test.js", "tests/game.test.js"].includes(t.path)) continue; const s = sourceOf(t);
  (out[p.id] = out[p.id] || []).push({ key: t.key, body: t.body, contextBlobs: [...new Set(t.occurrences.map(x => x.blob))], disposition: "improvement", severity: r[0], status: "fixed", evidence: `${s ? one(s.text.trim()) : "(source unavailable)"} - ${r[1]}`, nextAction: r[2] }); n++;
}
if (n !== 2) throw new Error("expected two tasks, found " + n);
for (const [packet, decisions] of Object.entries(out)) fs.writeFileSync(path.join(__dirname, "reports", packet + ".batch029.json"), JSON.stringify({ packet, reviewer: "Claude 2 (claude-qa)", batch: "029", decisions }, null, 1) + "\n");
console.log(JSON.stringify({ decisions: n }));
