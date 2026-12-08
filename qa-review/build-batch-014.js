"use strict";
// Review batch 014 (claude-qa lane, issue #65): tools/qa/lab/perf.js, 31 function tasks (the performance laboratory: calibration, profiling, one measured career, the summary and the regression judge).
// Read in full at the alpha head. Finding: measure() ran the strategy inside `try { ... } catch (e) { }`, so a strategy that threw mid-career changed what was being timed and nothing said so. Errors are now counted
// and the first message kept (strategyErrors, firstStrategyError), summarize() carries them per scenario and regressions() raises a medium finding. Tested in tests/qa-lab.test.js (open improvement closed).
// The `measure` task itself was decided in batch 001 as an open improvement (the same finding); that decision is updated in place to status fixed.
// Usage: node qa-review/build-batch-014.js [--packets=qa-report/review-packets]
const fs = require("node:fs"), path = require("node:path");
const { sourceOf } = require("../tools/qa/review-packets");
const arg = (n, d) => (process.argv.find(a => a.startsWith("--" + n + "=")) || "").slice(n.length + 3) || d;
const dir = path.resolve(arg("packets", "qa-report/review-packets")), plan = JSON.parse(fs.readFileSync(path.join(dir, "plan.json"), "utf8"));
const done = new Set(); for (const f of fs.readdirSync(path.join(__dirname, "reports")).filter(f => !f.includes(".batch014."))) for (const d of JSON.parse(fs.readFileSync(path.join(__dirname, "reports", f), "utf8")).decisions) done.add(d.key);
const one = (s, n = 70) => s.replace(/\s+/g, " ").slice(0, n).trim() + (s.replace(/\s+/g, " ").length > n ? "…" : "");
const FILE = "tools/qa/lab/perf.js";
const BY = {
  calibrate: "runs the fixed CPU workload `times` times (3) and keeps the fastest, so a noisy moment does not set the machine's speed; used to normalise throughput across machines and days (tested: calibrate(1).ms > 0).",
  once: "the fixed deterministic workload: 3 million integer steps, a sort of 100 thousand numbers and 40 thousand string appends, timed with the high-resolution clock; returns milliseconds and a checksum length so the work cannot be optimised away.",
  pct: "percentile by index floor(p * n) of a sorted copy, clamped to the last, 0 for no samples (the same convention as gui/profile.js).",
  startProfile: "starts the V8 sampling profiler through the inspector; returns null when the inspector is unavailable (profiling is optional).",
  stopProfile: "stops the profiler, adds up the sampled time per function (name, file, line), drops idle, program and garbage-collection frames and returns the top `top` with milliseconds and share. Returns an empty list without a session.",
  measure: "plays one career of Q quarters with no diagnostic sweeps, timing each tick (high-resolution), sampling the state size every 10 quarters, and reading memory before and after. DEFECT (repaired): the strategy call was inside an empty catch, so a strategy that threw changed the measured career with no trace; the errors are now counted and the first message kept. Tested.",
  quarter: "the no-op strategy used when the named strategy does not exist (an idle world).",
  summarize: "the numbers the history keeps: quarters per second over all careers, the same normalised by the calibration (ms / 50), the worst p95 tick, the peak heap and resident memory, the cores, the quarters and, since this batch, the strategy errors per scenario.",
  regressions: "the regression judge: with at least three earlier runs of the SAME machine it compares normalised throughput (20% below the median) and p95 tick time (more than 40% and above 40 ms) against the history; per scenario it flags a career that gets more than three times slower with age, and since this batch a career whose strategy threw. Another machine's raw speed is never compared (tested).",
  mk: "builds one finding in the diagnostic format (check perf.regression, system performance, the expectation, the actual text and the fix).",
  med: "median by sorted index floor(n / 2) (the upper median for an even count).",
};
const out = {}; let n = 0; const used = {};
const tasks = plan.packets.filter(p => p.owner === "claude-qa").flatMap(p => p.tasks.map(t => ({ t, pid: p.id }))).filter(x => x.t.kind === "function" && x.t.current && x.t.path === FILE);
for (const { t, pid } of tasks) {
  if (done.has(t.key)) continue;
  const s = sourceOf(t).text.trim(); let disp = "reviewed-no-finding", extra = {}, ev;
  if (BY[t.name]) ev = BY[t.name];
  else if (/^\(p, q\) => p - q$|^\(a, b\) => a - b$|^\(x, y\) => x - y$/.test(s)) ev = "numeric ascending order.";
  else if (/^\(e, r\) => \{ prof = r/.test(s)) ev = "callback that receives the profile from the inspector (synchronous for a session in the same thread).";
  else if (/^n => \[n\.id, n\]$/.test(s)) ev = "index of the profile nodes by id (inside stopProfile).";
  else if (/^\(\[f, ms\]\) => \(\{ fn: f/.test(s)) ev = "one row of the profile: function, milliseconds, share of the sampled total (inside stopProfile).";
  else if (/^\(\[f\]\) => !\/\^\\\(idle/.test(s)) ev = "drops idle, program and garbage-collector frames (inside stopProfile).";
  else if (/^\(a, b\) => b\[1\] - a\[1\]$/.test(s)) ev = "largest self time first (inside stopProfile).";
  else if (/^\(a, b\) => a \+ b$/.test(s)) ev = "sum (inside stopProfile and the tick medians).";
  else if (/^x => !x\.crashed && x\.quarters$/.test(s)) ev = "keeps the careers that did not crash and played at least a quarter (inside summarize); a crashed career is reported elsewhere (bot.crashed), not averaged in.";
  else if (/^\(a, x\) => a \+ x\.(quarters|wallMs)$|^\(a, x\) => Math\.max\(a, x\.(tickMs\.p95|heapMB|rssMB)\)$/.test(s)) ev = "sum or maximum over careers (inside summarize).";
  else if (/^x => \(\{ s: `\$\{x\.spec\.strategy\}/.test(s)) ev = "one scenario row: name, throughput, p95, state size, the slowdown with age (last 10 ticks over first 10) and, since this batch, the strategy errors (inside summarize).";
  else if (/^h => h\.perf && h\.prov/.test(s)) ev = "earlier runs of the same machine that recorded throughput (inside regressions); the last six only.";
  else if (/^h => h\.perf\.(qps|norm \|\| h\.perf\.qps|p95)$/.test(s)) ev = "projection of the history for the median (inside regressions).";
  else throw new Error("no rule for " + one(s, 120));
  if (t.name === "measure") { disp = "defect"; extra = { nextAction: "None: repaired in this branch. measure() counts the strategy's exceptions and keeps the first message; summarize() carries them per scenario; regressions() raises a medium finding. tests/qa-lab.test.js asserts the count, the first line of the message, the finding and a clean career raising nothing, and fails without the repair.", status: "fixed" }; }
  const d = { key: t.key, body: t.body, contextBlobs: [...new Set(t.occurrences.map(x => x.blob))], disposition: disp, evidence: `${one(s)} - ${ev}`, ...extra };
  (out[pid] = out[pid] || []).push(d); n++; const u = disp + (extra.status ? "/" + extra.status : ""); used[u] = (used[u] || 0) + 1;
}
for (const [packet, decisions] of Object.entries(out)) fs.writeFileSync(path.join(__dirname, "reports", packet + ".batch014.json"), JSON.stringify({ packet, reviewer: "Claude 2 (claude-qa)", batch: "014", decisions }, null, 1) + "\n");
console.log(JSON.stringify({ decisions: n, packets: Object.keys(out).length, ...used }));
