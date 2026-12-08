"use strict";
// Review batch 016 (claude-qa lane, issue #65): tools/qa/play/aggregate.js, 30 function tasks (many careers into gameplay OBSERVATIONS: signals for a human reviewer, never verdicts).
// Read in full at the alpha head. Finding: tests/qa-diag.test.js fired two of the ten observations (agency, nolaw); the other eight (idle-wins, easy, hard, lawseasy, repeat, fewdec, slots, passive, closed, progress)
// had no failing case. One test now fires each on its own trigger, pins the exemptions (cautious is exempt from the slot observation; too few samples say nothing) and requires a healthy mix to raise none.
// Usage: node qa-review/build-batch-016.js [--packets=qa-report/review-packets]
const fs = require("node:fs"), path = require("node:path");
const { sourceOf } = require("../tools/qa/review-packets");
const arg = (n, d) => (process.argv.find(a => a.startsWith("--" + n + "=")) || "").slice(n.length + 3) || d;
const dir = path.resolve(arg("packets", "qa-report/review-packets")), plan = JSON.parse(fs.readFileSync(path.join(dir, "plan.json"), "utf8"));
const done = new Set(); for (const f of fs.readdirSync(path.join(__dirname, "reports")).filter(f => !f.includes(".batch016."))) for (const d of JSON.parse(fs.readFileSync(path.join(__dirname, "reports", f), "utf8")).decisions) done.add(d.key);
const one = (s, n = 70) => s.replace(/\s+/g, " ").slice(0, n).trim() + (s.replace(/\s+/g, " ").length > n ? "…" : "");
const FILE = "tools/qa/play/aggregate.js";
const BY = {
  mean: "arithmetic mean, 0 for an empty list.", pct: "whole-number percentage, 0 when the denominator is 0.",
  obs: "builds one observation in the finding format (check obs.<id>, severity, area, the expectation and the evidence) and marks it extra.observation, so it is never counted as a defect; `cfg` is null because an observation spans many careers.",
  aggregate: "groups the careers by strategy and computes per strategy: elections won and rate, bills filed, enacted and rate, decisions and multi-option decisions per game year, mean slot use, share of distinct text, and the offices reached; then applies ten observation rules (doing nothing works as well as playing; an idle player keeps winning; elections nearly never lost or won; no bill becomes law in 12 or more filed, or almost every one does; no natural climber leaves the State House; a ladder rung never legally open in 40 or more samples; repetitive text; few real decisions; unused slots; passivity as good as effort). Thresholds are minimum sample sizes (6 to 40) so a small run says nothing. TESTED this batch: every rule has a firing case and the exemptions are pinned.",
};
const out = {}; let n = 0; const used = {};
const tasks = plan.packets.filter(p => p.owner === "claude-qa").flatMap(p => p.tasks.map(t => ({ t, pid: p.id }))).filter(x => x.t.kind === "function" && x.t.current && x.t.path === FILE);
for (const { t, pid } of tasks) {
  if (done.has(t.key)) continue;
  const s = sourceOf(t).text.trim(); let disp = "reviewed-no-finding", extra = {}, ev;
  if (BY[t.name]) ev = BY[t.name];
  else if (/^\(x, y\) => x \+ y$/.test(s)) ev = "sum (inside mean).";
  else if (/^\(\[id, rs\]\) => \{\s*const els/.test(s)) ev = "the per-strategy row: elections, bills, decisions, slot use, text, offices reached (inside aggregate).";
  else if (/^r => r\.metrics\.elections$|^e => e\.won$/.test(s)) ev = "the elections of a career and whether each was won (inside aggregate).";
  else if (/^\(a, r\) => a \+ /.test(s)) ev = "sum of a per-career counter over the careers of a strategy (bills filed or enacted, decisions, multi-option decisions, quarters) (inside aggregate); a missing `enacted` counts as 0.";
  else if (/^r => r\.metrics\.(repeat\.ratio|slotUse)$/.test(s)) ev = "projection for the mean of text variety or slot use (inside aggregate).";
  else if (/^r => Object\.keys\(r\.metrics\.reach\)/.test(s)) ev = "a career reached a higher office when the office list shows it held after quarter 0 (inside aggregate); the offices 1 to 5 are governor, President, State Senate, U.S. House and U.S. Senate.";
  else if (/^o => o\.off === \+k && o\.q > 0$/.test(s)) ev = "the office was entered after the start (inside aggregate).";
  else if (/^t => \[t\.strategy, t\]$/.test(s)) ev = "index of the table by strategy.";
  else if (/^t => !t\.controlled && t\.strategy !== "idle"$/.test(s)) ev = "the natural strategies (controlled ones and the idle baseline are not judged for balance).";
  else if (/^\(\[t, n\]\) => `\$\{t\} \(\$\{n\}\)`$/.test(s)) ev = "formats one blocker with its count (inside the climber observation).";
  else if (/^x => \[3, 4, 5, 1, 2\]\.includes\(x\.off\)$/.test(s)) ev = "a held office above the State House (inside the climber observation).";
  else if (/^x => x\.name$/.test(s)) ev = "office names for the evidence (inside the climber observation).";
  else if (/^r => r\.spec\.strategy === "climber"$/.test(s)) ev = "the climber careers (inside aggregate).";
  else if (/^r => !r\.controlled$/.test(s)) ev = "natural careers only for the ladder observation, so a controlled promotion never hides a closed rung.";
  else throw new Error("no rule for " + one(s, 120));
  if (t.name === "aggregate") { disp = "improvement"; extra = { nextAction: "None: tests/qa-diag.test.js now has a firing case for every observation rule, pins the cautious exemption and the minimum sample sizes, and requires a healthy mix to raise nothing.", status: "fixed" }; }
  const d = { key: t.key, body: t.body, contextBlobs: [...new Set(t.occurrences.map(x => x.blob))], disposition: disp, evidence: `${one(s)} - ${ev}`, ...extra };
  (out[pid] = out[pid] || []).push(d); n++; const u = disp + (extra.status ? "/" + extra.status : ""); used[u] = (used[u] || 0) + 1;
}
for (const [packet, decisions] of Object.entries(out)) fs.writeFileSync(path.join(__dirname, "reports", packet + ".batch016.json"), JSON.stringify({ packet, reviewer: "Claude 2 (claude-qa)", batch: "016", decisions }, null, 1) + "\n");
console.log(JSON.stringify({ decisions: n, packets: Object.keys(out).length, ...used }));
