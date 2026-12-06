"use strict";
// Review batch 013 (claude-qa lane, issue #65): tools/ci/shard.js, 32 function tasks (the duration-balanced test sharding the merge gate depends on).
// Read in full at the alpha head. Finding: readTimes swallowed an unreadable tools/ci/test-times.json and returned "no times", so every file silently became a size estimate and the shards lost their balance
// with no sign in the log; it now says so on stderr (a missing file stays quiet: a first run). Tested in tests/ci-shard.test.js.
// Usage: node qa-review/build-batch-013.js [--packets=qa-report/review-packets]
const fs = require("node:fs"), path = require("node:path");
const { sourceOf } = require("../tools/qa/review-packets");
const arg = (n, d) => (process.argv.find(a => a.startsWith("--" + n + "=")) || "").slice(n.length + 3) || d;
const dir = path.resolve(arg("packets", "qa-report/review-packets")), plan = JSON.parse(fs.readFileSync(path.join(dir, "plan.json"), "utf8"));
const done = new Set(); for (const f of fs.readdirSync(path.join(__dirname, "reports")).filter(f => !f.includes(".batch013."))) for (const d of JSON.parse(fs.readFileSync(path.join(__dirname, "reports", f), "utf8")).decisions) done.add(d.key);
const one = (s, n = 70) => s.replace(/\s+/g, " ").slice(0, n).trim() + (s.replace(/\s+/g, " ").length > n ? "…" : "");
const FILE = "tools/ci/shard.js";
const BY = {
  listFiles: "the test files of a folder: names ending .test.js, sorted, so the list is identical on every machine. A helper file is not a test (tested).",
  readTimes: "reads the recorded durations; a missing file is a first run (quiet), an unreadable one returns no times AND now reports it on stderr. DEFECT (repaired): the original swallowed the error silently, so the whole suite fell back to size estimates and the balance was lost without any sign.",
  costs: "seconds per file: the recorded time when it is positive, else bytes times the median seconds-per-byte of the recorded files (never below 1 second), and the list of estimated files so the plan can name them (tested).",
  size: "file size in bytes, 1 when it cannot be read.",
  pack: "longest-processing-time-first packing: files by cost descending (ties by name), each onto the shard with the least wall time (the larger of its biggest file and its work divided by the parallelism), ties by work then by count; the result is sorted by wall time. Deterministic: the same plan on every machine (tested: every file in exactly one shard for 1..12 shards).",
  wall: "predicted wall time of a shard: its biggest file or its work over the parallel files, whichever is larger.",
  plan: "the plan for n shards: files, shards, total recorded work, the critical path, the ideal (total over n over parallelism, never below the biggest file), the biggest file and the estimated files.",
  fmt: "right-aligned seconds with one decimal for the plan table.",
  next: "starts the next file of `measure` when a worker is free; when none is left and none runs, finishes. Each file runs alone in its own process (node --test), so its time is its own.",
  finish: "records the time of every file that PASSED (a failed file keeps its old time), the date, the command, the Node version and the cores, writes the file, and exits 1 when any file failed. Reachable once: process.exit ends the run.",
};
const out = {}; let n = 0; const used = {};
const tasks = plan.packets.filter(p => p.owner === "claude-qa").flatMap(p => p.tasks.map(t => ({ t, pid: p.id }))).filter(x => x.t.kind === "function" && x.t.current && x.t.path === FILE);
for (const { t, pid } of tasks) {
  if (done.has(t.key)) continue;
  const s = sourceOf(t).text.trim(); let disp = "reviewed-no-finding", extra = {}, ev;
  if (BY[t.name]) ev = BY[t.name];
  else if (/^a => !a\.startsWith\("--"\)$/.test(s)) ev = "the command word: the first argument that is not an option.";
  else if (/^a => a\.startsWith\("--"\)$/.test(s)) ev = "the options: every --key or --key=value.";
  else if (/^a => \{ const \[k, v\] = a\.slice\(2\)/.test(s)) ev = "one option as [key, value]; a bare flag is true.";
  else if (/^f => \/\\\.test\\\.js\$\/\.test\(f\)$/.test(s)) ev = "a file is a test when its name ends in .test.js.";
  else if (/^\(a, b\) => a - b$/.test(s)) ev = "ascending order of seconds per byte, for the median (inside costs).";
  else if (/^\(\) => \(\{ files: \[\], sec: 0, big: 0 \}\)$/.test(s)) ev = "an empty shard (inside pack).";
  else if (/^\(a, b\) => wall\(a\)/.test(s)) ev = "the least loaded shard first: wall time, then work, then file count (inside pack).";
  else if (/^\(a, b\) => cost\[b\] - cost\[a\]/.test(s)) ev = "most expensive file first, ties by name (inside pack).";
  else if (/^s => \(\{ \.\.\.s, files: s\.files\.sort/.test(s)) ev = "sorts each shard's files by name and records its wall time (inside pack).";
  else if (/^\(a, b\) => b\.wall - a\.wall$/.test(s)) ev = "slowest shard first (inside pack).";
  else if (/^\(s, i\) => \(\{ index: i \+ 1/.test(s)) ev = "numbers the shards from 1 (inside pack); `files --shard=K` finds its shard by this number.";
  else if (/^\(a, f\) => a \+ cost\[f\]$|^\(a, f\) => Math\.max\(a, cost\[f\]\)$|^s => s\.wall$|^f => cost\[f\] === biggest$/.test(s)) ev = "total, biggest, critical-path and biggest-file arithmetic over the costs (inside plan).";
  else if (/^f => "tests\/" \+ f$|^s => s\.index === k$/.test(s)) ev = "prints the test files of shard K with their folder (the `files` command that the workflow reads).";
  else if (/^\(a, s\) => Math\.max\(a, s\.big\)$/.test(s)) ev = "the biggest single file across shards, for the plan summary.";
  else if (/^f => !only \|\| only\.includes\(f\)$/.test(s)) ev = "limits `measure` to the named files.";
  else if (/^\(err, so\) => \{ const s = \(Date\.now\(\)/.test(s)) ev = "records the seconds, the test count read from the TAP summary and whether the file passed; prints one line per file; starts the next file.";
  else if (/^v => !v\.ok$/.test(s)) ev = "exit code 1 when any measured file failed.";
  else if (/^l => l\.replace\(/.test(s)) ev = "strips the GitHub Actions timestamp prefix from a log line (inside ingest).";
  else throw new Error("no rule for " + one(s, 120));
  if (t.name === "readTimes") { disp = "defect"; extra = { nextAction: "None: repaired in this branch. An unreadable times file is reported on stderr (a missing file stays quiet) and every file is still planned; tests/ci-shard.test.js pins both and fails without the repair.", status: "fixed" }; }
  const d = { key: t.key, body: t.body, contextBlobs: [...new Set(t.occurrences.map(x => x.blob))], disposition: disp, evidence: `${one(s)} - ${ev}`, ...extra };
  (out[pid] = out[pid] || []).push(d); n++; const u = disp + (extra.status ? "/" + extra.status : ""); used[u] = (used[u] || 0) + 1;
}
for (const [packet, decisions] of Object.entries(out)) fs.writeFileSync(path.join(__dirname, "reports", packet + ".batch013.json"), JSON.stringify({ packet, reviewer: "Claude 2 (claude-qa)", batch: "013", decisions }, null, 1) + "\n");
console.log(JSON.stringify({ decisions: n, packets: Object.keys(out).length, ...used }));
