"use strict";
// Review batch 026 (claude-qa lane, issue #65): tools/qa/publish.js (14), tools/qa/lab/shards.js (6) and tools/qa/lab/save-store-browser.js (6), 26 function tasks, each read in full
// with the file around it. These are the code that pushes QA output to a branch, partitions and stamps distributed QA results, and checks the IndexedDB save adapter in a browser.
// Findings (each fixed in this branch with a test that fails on the previous code):
//   publish.js  - the results branch name was never checked: `--branch=main` would have pushed runs/, history/ and LATEST.md on top of game source, and a branch or remote that starts with a dash
//                 would be read by git as an option. Both are refused before git runs (tests/qa-publish-safety.test.js, 3 tests fail on the old file).
//               - error text and the status file are now passed through tools/qa/lab/redact.js (current git already hides URL credentials; the redactor also covers tokens and headers).
//   shards.js   - stamp() joined undefined hashes to empty strings, so two different working trees without provenance would share one cache stamp (tests/qa-shards.test.js).
// Open: save-store-browser.js simulates a failed write by throwing inside put(); a real quota failure surfaces as an aborted transaction. tools/qa/lab/save-lifespan.js (recovery tree) runs both.
// Usage: node qa-review/build-batch-026.js [--packets=qa-report/review-packets]
const fs = require("node:fs"), path = require("node:path");
const { sourceOf } = require("../tools/qa/review-packets");
const arg = (n, d) => (process.argv.find(a => a.startsWith("--" + n + "=")) || "").slice(n.length + 3) || d;
const dir = path.resolve(arg("packets", "qa-report/review-packets")), plan = JSON.parse(fs.readFileSync(path.join(dir, "plan.json"), "utf8"));
const done = new Set(); for (const f of fs.readdirSync(path.join(__dirname, "reports")).filter(f => !f.includes(".batch026."))) for (const d of JSON.parse(fs.readFileSync(path.join(__dirname, "reports", f), "utf8")).decisions) done.add(d.key);
const one = (s, n = 70) => s.replace(/\s+/g, " ").slice(0, n).trim() + (s.replace(/\s+/g, " ").length > n ? "…" : "");
const FILES = ["tools/qa/publish.js", "tools/qa/lab/shards.js", "tools/qa/lab/save-store-browser.js"];
const OK = "reviewed-no-finding";
// per key prefix: [disposition, severity, status, evidence, nextAction]
const R = {
  ba4aa241: [OK, 0, 0, "partition: accepts only N/M with positive integers and M <= 16, rejects a plan with duplicate jobs (compared as JSON text; the planner builds every job with the same key order, so two jobs that differ only in key order cannot occur), and selects job i for shard (i mod M) + 1. tests/qa-shards.test.js proves 97 jobs land exactly once across four shards and that bad specs fail closed."],
  "7af6e3c1": [OK, 0, 0, "duplicate check key (JSON text of a job)."],
  e62ae84d: [OK, 0, 0, "round-robin selector i % total === index - 1: every job belongs to exactly one shard."],
  f16615c8: [OK, 0, 0, "requireComplete: every planned job must have a stored result that is ok === true, for the same job spec and with a findings array; the error names the count and the first missing job. A missing or half-written result fails the assembly instead of being skipped."],
  bba988b8: [OK, 0, 0, "predicate used by requireComplete (missing, not ok, different spec, no result object, no findings array)."],
  "589d266b": ["improvement", "medium", "fixed", "stamp joined [gameHash, qaHash, commit, node] with '-': an undefined hash joined as an empty string, so two different working trees without provenance would share one stamp and therefore one result cache (a distributed run could assemble results made by other code). It now requires both content hashes (hex) and the Node version, as it already required a 40-hex commit. Fixed in this branch; tests/qa-shards.test.js fails on the previous function.", "None: repaired in this branch."],
  a52e5781: [OK, 0, 0, "publish.js arg(): --k=value (first = splits) or a bare --k becomes true; absent returns the default. The first occurrence wins."],
  ab5045d9: [OK, 0, 0, "predicate of arg() (exact flag or flag=value)."],
  "004ac07a": ["improvement", "medium", "fixed", "git(): execFileSync with an argument array and no shell (no command injection), but the branch and remote names come from the command line and were passed unchecked: --branch=main would have written runs/, history/ and LATEST.md onto a source branch, and a name starting with a dash would be read by git as an option (--upload-pack=...). Both are now refused with exit code 2 before git runs (branch must be qa-results or qa-results/<name>, remote a plain name). tests/qa-publish-safety.test.js (3 tests fail on the previous file).", "None: repaired in this branch."],
  "4d543f3c": ["improvement", "low", "fixed", "record(): writes qa-report/publish-status.json with the error text of a failed push; the text could contain a URL credential or token. The whole JSON is now passed through redact() (tools/qa/lab/redact.js, tested). A failure to write the status file is deliberately ignored (the exit code already tells the caller).", "None: repaired in this branch."],
  "3b30d51f": ["improvement", "low", "fixed", "fail(): prints and records the message and exits with the documented code (2 usage, 4 stale, 5 unverified push, 6 push/network). The message is now redacted before it is printed or recorded.", "None: repaired in this branch."],
  b85b6d64: ["improvement", "low", "fixed", "second occurrence of fail() in the ledger (same function); see the decision for 3b30d51f.", "None: repaired in this branch."],
  "40569d3b": [OK, 0, 0, "reducer that counts findings by severity for the LATEST.md row."],
  "98b7b379": [OK, 0, 0, "formats one severity count for the LATEST.md row."],
  "5e497d8f": [OK, 0, 0, "cleanup(): removes the temporary worktree and the temporary local branch <branch>-pub (not on a dry run, which keeps the local commit) and the temporary directory; every step is wrapped so cleanup cannot mask the original error."],
  d1946df2: [OK, 0, 0, "sleep(): blocks for ms through a child process; used only between push retries with constants (1500 * attempt)."],
  "127d7502": [OK, 0, 0, "screenshot filter: only .png files, at most 40, copied from the report's screens folder."],
  edebc7a7: [OK, 0, 0, "LATEST.md row filter: keeps rows that start with '| ', drops the header and the row of the mode being replaced."],
  c76dd8ed: ["improvement", "low", "open", "save-store-browser.js (whole run): proves the adapter's rejection of a failed write by replacing IDBObjectStore.prototype.put with a function that throws synchronously, and then that the previous save is preserved. A real quota or disk failure surfaces as an ABORTED TRANSACTION after put() returned; that path is not exercised here. tools/qa/lab/save-lifespan.js (recovery tree) injects both (quota thrown from put, and put followed by transaction.abort()) in Chromium, Firefox and WebKit for 200, 400 and 800 quarter careers.", "Deliver tools/qa/lab/save-lifespan.js (QA recovery, coordinate with ChatGPT in issue #65) so the abort variant runs in CI."],
};
for (const k of ["063f388e", "c24df8c2", "26e80967", "df167796", "269d20e2"]) R[k] = [OK, 0, 0, "save-store-browser.js helper or step (start the persistent browser profile, the adapter transaction checks, the controlled failed write, the restart and real game load): read in full; asserts both directions (legacy text unchanged, latest exact, failed write rejected, previous preserved, exact text after a browser restart, same number of people in the loaded game)."];
const out = {}; let n = 0; const used = {}; const seen = new Set();
for (const p of plan.packets.filter(p => p.owner === "claude-qa")) for (const t of p.tasks) {
  if (t.kind !== "function" || !FILES.includes(t.path) || done.has(t.key)) continue;
  const rule = R[t.key.slice(0, 8)]; if (!rule) throw new Error("no decision for " + t.path + " " + t.name + " " + t.key.slice(0, 8));
  seen.add(t.key.slice(0, 8)); const [disposition, severity, status, ev, next] = rule, s = sourceOf(t), head = s ? one(s.text.trim()) : "(source unavailable)";
  const d = { key: t.key, body: t.body, contextBlobs: [...new Set(t.occurrences.map(x => x.blob))], disposition, evidence: `${head} - ${ev}` };
  if (disposition !== OK) { d.severity = severity; if (status === "fixed") d.status = "fixed"; d.nextAction = next; }
  (out[p.id] = out[p.id] || []).push(d); n++; used[disposition] = (used[disposition] || 0) + 1;
}
const missing = Object.keys(R).filter(k => !seen.has(k)); if (missing.length) throw new Error("decisions for tasks that are not in the plan: " + missing.join(","));
for (const [packet, decisions] of Object.entries(out)) fs.writeFileSync(path.join(__dirname, "reports", packet + ".batch026.json"), JSON.stringify({ packet, reviewer: "Claude 2 (claude-qa)", batch: "026", decisions }, null, 1) + "\n");
console.log(JSON.stringify({ decisions: n, packets: Object.keys(out).length, ...used }));
