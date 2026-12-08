"use strict";
// Review batch 030 (claude-qa lane, issue #65): three weak tests found by the static single-assertion review, now strengthened. A fourth (qa-lab 'saved regression corpus', d60d587f) had been recorded as no-finding in batch 025; that decision is corrected in place (the inventory counts one decision per function).
//   tests/qa-lab.test.js 'props: the saved regression corpus is replayed and still holds' (d60d587f) - an earlier review marked it "no finding", wrongly: tools/qa/corpus/props.json did not exist, so the loop and the
//     assertion ran over zero cases and the test could not fail. Now the repository keeps a real counterexample (the leading-zero decimal, parser-decimal-forms), the test requires at least one case, and removing the
//     parser fix (7af2122) makes it fail. tests/qa-props-replay.test.js proves the replay path itself.
//   tests/game.test.js 'same seed gives identical games' (694f1fb0) - compared only G.S.TX after 20 quarters. Now compares the whole world (all states, people, federal ledger, the player), requires the quarters to have run, and
//     requires a different seed to differ (so the comparison can fail).
//   tests/game.test.js 'save and load round-trips' (9fce56b3) - compared only the quarter counter. Now compares states, player and federal ledger after loading.
//   tests/policy.test.js '40-year simulation with laws stays finite and balanced' (40d323fc) - ignored enact()'s result: if the package had never become law the run proved nothing about laws. Now requires the law to exist and the 160 quarters to have run.
// Usage: node qa-review/build-batch-030.js
const fs = require("node:fs"), path = require("node:path");
const { sourceOf } = require("../tools/qa/review-packets");
const plan = JSON.parse(fs.readFileSync(path.resolve(process.argv.find(a => a.startsWith("--packets="))?.slice(10) || "qa-report/review-packets", "plan.json"), "utf8")), out = {}; let n = 0;
const one = s => s.replace(/\s+/g, " ").slice(0, 70).trim() + "…";
const R = {
  "694f1fb0": ["medium", "compared one state out of fifty-plus after 20 quarters, so nondeterminism in people, other states or the federal ledger passed. Compares the whole world, checks the quarters ran, and has a different-seed control."],
  "9fce56b3": ["medium", "asserted only the quarter counter after load; a load that dropped or altered the states or the player passed. Compares states, player and federal ledger."],
  "40d323fc": ["low", "never checked that the laws were enacted or that the run really lasted forty years. Both asserted."]
};
const FILES = { "694f1fb0": "tests/game.test.js", "9fce56b3": "tests/game.test.js", "40d323fc": "tests/policy.test.js" };
for (const p of plan.packets.filter(p => p.owner === "claude-qa")) for (const t of p.tasks) {
  const k = t.key.slice(0, 8), r = t.kind === "function" && R[k]; if (!r || t.path !== FILES[k]) continue; const s = sourceOf(t);
  (out[p.id] = out[p.id] || []).push({ key: t.key, body: t.body, contextBlobs: [...new Set(t.occurrences.map(x => x.blob))], disposition: "improvement", severity: r[0], status: "fixed", evidence: `${s ? one(s.text.trim()) : "(source unavailable)"} - ${r[1]}`, nextAction: "None: repaired in this branch." }); n++;
}
if (n !== 3) throw new Error("expected three tasks, found " + n);
for (const [packet, decisions] of Object.entries(out)) fs.writeFileSync(path.join(__dirname, "reports", packet + ".batch030.json"), JSON.stringify({ packet, reviewer: "Claude 2 (claude-qa)", batch: "030", decisions }, null, 1) + "\n");
console.log(JSON.stringify({ decisions: n }));
