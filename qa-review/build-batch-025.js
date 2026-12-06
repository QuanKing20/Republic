"use strict";
// Review batch 025 (claude-qa lane, issue #65): tests/qa-lab.test.js, 61 function tasks (tests of the QA laboratory: provenance, resources, job store, pool resume, fork, funnel, properties, perf, witness, launchers, doctor, dashboard,
// planner, profile, history, reload). Read in full. Every test asserts both directions (a stale report is flagged and a fresh one is not; a regression is flagged on the same machine and not on another; the dashboard refuses a missing,
// a wrong and a whitelisted-away request and still serves the right one), the dashboard test's fixed port falls back on EADDRINUSE so parallel files cannot collide, and the property tests use fixed seeds. No tautology found; the weakest
// assertion is `PF.calibrate(1).ms > 0` (a trivially true timing); left as is, it only guards that the calibration returns a number.
// Usage: node qa-review/build-batch-025.js [--packets=qa-report/review-packets]
const fs = require("node:fs"), path = require("node:path");
const { sourceOf } = require("../tools/qa/review-packets");
const arg = (n, d) => (process.argv.find(a => a.startsWith("--" + n + "=")) || "").slice(n.length + 3) || d;
const dir = path.resolve(arg("packets", "qa-report/review-packets")), plan = JSON.parse(fs.readFileSync(path.join(dir, "plan.json"), "utf8"));
const done = new Set(); for (const f of fs.readdirSync(path.join(__dirname, "reports")).filter(f => !f.includes(".batch025."))) for (const d of JSON.parse(fs.readFileSync(path.join(__dirname, "reports", f), "utf8")).decisions) done.add(d.key);
const one = (s, n = 70) => s.replace(/\s+/g, " ").slice(0, n).trim() + (s.replace(/\s+/g, " ").length > n ? "…" : "");
const FILE = "tests/qa-lab.test.js";
const SUBJ = [
  [/L\("provenance"\)/, "provenance: stale when the game or QA tools changed, when there is none, or when old; line endings do not change a hash (both directions)."],
  [/L\("resources"\)/, "resources: the worker budget gives way to outside load, low RAM, portrait generation and a busy GPU; never fewer than one worker; own workers are not counted as outside load."],
  [/L\("jobstore"\)/, "job store: results are reused only for the same code stamp and only when successful."],
  [/runPool/, "pool: a resumed run skips finished jobs and runs the rest (two of three came from disk)."],
  [/L\("fork"\)|FK\./, "fork: rewinding the game is exact (the self-test and a manual save, advance, restore)."],
  [/L\("funnel"\)/, "funnel: each obstacle is classified from the game's own words; controlled scenarios are not natural careers."],
  [/L\("props"\)/, "properties: the engine is seeded, shrinks to the boundary case, counts exceptions as failures; the game's rules hold for generated input; the corpus replays; a career in several legal starts plays."],
  [/L\("perf"\)/, "perf: regressions only on the same machine with a tolerance and enough history; a throwing strategy is counted and reported."],
  [/L\("witness"\)/, "witness: a fix is VERIFIED only when enough suitable careers ran clean; no exposure, short or wrong-kind careers are INCONCLUSIVE."],
  [/launcherChecks/, "launchers: the Windows scripts are PowerShell 5.1 safe and the checker catches PS7-only syntax in a scratch copy."],
  [/L\("doctor"\)/, "doctor: reports ready or the exact problem and never throws."],
  [/L\("dashboard"\)/, "dashboard: serves this computer only, needs the page token, whitelists tasks, refuses a foreign Host header and path traversal."],
  [/STRATEGIES\.planner|S\.quarter\(b, i\)/, "planner: plays only through the interface and is deterministic (six real quarters, no trace of the what-if trials)."],
  [/Planner\.prototype\.facts/, "planner: the declared fact follows the real campaign (was a constant false)."],
  [/gui\/portrait-perf/, "portrait performance tool: arguments, limits, the table, and (new) every verdict rule of judge()."],
  [/gui\/profile/, "player-facing profile: argument parsing, the percentile convention and the table."],
  [/L\("history"\)/, "history: summaries compare by commit and report what appeared, resolved and changed."],
  [/L\("reload"\)/, "reload equivalence: a controlled partial copy of the player as governor is reported, a consistent game is not."],
  [/sameView/, "gui explorer: inert, changed and unreadable states are told apart (sameView)."],
  [/qa-career/, "qa-career tool: it reads the field the game really sets, fails on a missing milestone, and the overlay folio is styled."],
  [/windowWait/, "planner windowWait: years in the sentence become quarters; default and past years handled."],
];
const out = {}; let n = 0; const used = {};
const tasks = plan.packets.filter(p => p.owner === "claude-qa").flatMap(p => p.tasks.map(t => ({ t, pid: p.id }))).filter(x => x.t.kind === "function" && x.t.current && x.t.path === FILE);
for (const { t, pid } of tasks) {
  if (done.has(t.key)) continue;
  const s = sourceOf(t).text.trim(), c = s.replace(/\s+/g, " "); let ev;
  const sub = SUBJ.find(([re]) => re.test(c));
  if (t.name === "L") ev = "loads a module of the laboratory by name.";
  else if (sub && /^(async )?\(\) => \{/.test(c)) ev = "test body - " + sub[1];
  else if (/^(\(\w+, \w+\)|\w+|\(\w+, id = "m1"\)|\(.*\)) =>/.test(c) && c.length < 260) ev = "fixture builder, predicate or projection used by the surrounding test (" + one(c, 50) + ").";
  else if (/^(async )?\(\) =>|^\(res, rej\)/.test(c) || /function|=>/.test(c)) ev = "fixture or helper of the laboratory tests (" + one(c, 50) + ").";
  else throw new Error("no rule for " + one(s, 120));
  const d = { key: t.key, body: t.body, contextBlobs: [...new Set(t.occurrences.map(x => x.blob))], disposition: "reviewed-no-finding", evidence: `${one(s)} - ${ev}` };
  (out[pid] = out[pid] || []).push(d); n++; used["reviewed-no-finding"] = (used["reviewed-no-finding"] || 0) + 1;
}
for (const [packet, decisions] of Object.entries(out)) fs.writeFileSync(path.join(__dirname, "reports", packet + ".batch025.json"), JSON.stringify({ packet, reviewer: "Claude 2 (claude-qa)", batch: "025", decisions }, null, 1) + "\n");
console.log(JSON.stringify({ decisions: n, packets: Object.keys(out).length, ...used }));
