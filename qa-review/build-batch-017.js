"use strict";
// Review batch 017 (claude-qa lane, issue #65): tools/qa/repository-audit.js, 25 function tasks (the read-only audit of every tracked path: grouping, review candidates, syntax checks, dependencies, reports).
// Read in full at the alpha head. Finding: the classifier self-test (`--self-test`) covered two rules (mutable action reference, unpinned tool install) and one group, and no npm test ran it. It now also pins
// the privileged PR trigger, implicit permissions, self-hosted runners, tracked bytecode, large modules, the HTML boundary, PowerShell, a pinned and a local action (nothing raised) and every group; tests/qa-repository-audit.test.js
// runs it in `npm test` and proves it fails when the mutable-action rule is broken.
// Usage: node qa-review/build-batch-017.js [--packets=qa-report/review-packets]
const fs = require("node:fs"), path = require("node:path");
const { sourceOf } = require("../tools/qa/review-packets");
const arg = (n, d) => (process.argv.find(a => a.startsWith("--" + n + "=")) || "").slice(n.length + 3) || d;
const dir = path.resolve(arg("packets", "qa-report/review-packets")), plan = JSON.parse(fs.readFileSync(path.join(dir, "plan.json"), "utf8"));
const done = new Set(); for (const f of fs.readdirSync(path.join(__dirname, "reports")).filter(f => !f.includes(".batch017."))) for (const d of JSON.parse(fs.readFileSync(path.join(__dirname, "reports", f), "utf8")).decisions) done.add(d.key);
const one = (s, n = 70) => s.replace(/\s+/g, " ").slice(0, n).trim() + (s.replace(/\s+/g, " ").length > n ? "…" : "");
const FILE = "tools/qa/repository-audit.js";
const BY = {
  hash: "SHA-256 hex of a buffer (64 characters; asserted by the self-test).", git: "runs git with an argument list (no shell) in the repository root, with a 32 MiB output bound; used for the revision and the tracked-file list only.",
  matchAll: "the first capture group of every match of a regular expression.", ext: "lower-case file extension, or \"(none)\".", add: "records one review finding (id, severity, file, evidence) (inside inspect).",
  group: "classifies a tracked path into one of eleven areas by its folder (portrait assets, other assets, historical QA evidence, CI, game source or stylesheets, regression tests, QA tooling, other tooling, Windows launchers, documentation, root and legacy). Every group now has an assertion.",
  inspect: "the review rules: tracked Python bytecode; in workflows a mutable action reference (not pinned to a 40-hex commit and not local), a privileged pull_request_target trigger, a self-hosted or larger runner, a missing permissions block, an unpinned QA tool install; in game source a module over 1100 lines or 50 KB and an innerHTML assignment (a review candidate, explicitly not a vulnerability claim); dynamic PowerShell. Regex findings are candidates, not confirmed bugs, and the report says so. Every rule now has a positive and, where it matters, a negative assertion.",
  selfTest: "the classifier self-test: asserts the rules and groups above and prints a pass line; a failing assertion exits non-zero. Extended this batch and run by tests/qa-repository-audit.test.js.",
  check: "runs a command (30 s timeout, bounded output) and answers pass, fail or unavailable; an error (including a timeout) is `unavailable`, not `fail`, which is documented in the report as a limitation of the check.",
  run: "the audit: lists tracked files from git, classifies each, hashes it, flags case collisions, non-regular paths and duplicate large binaries, parses JavaScript (node --check), JSON and Python (ast, without importing or creating bytecode) for syntax, collects external require() names against package.json and the lockfile, and writes qa-report/repository-audit/audit.json and REPORT.md. It reads only tracked files (no network, no installs, no saves, no private logs) and exits 1 on a syntax failure or a case collision; the other findings are evidence for review.",
};
const out = {}; let n = 0; const used = {};
const tasks = plan.packets.filter(p => p.owner === "claude-qa").flatMap(p => p.tasks.map(t => ({ t, pid: p.id }))).filter(x => x.t.kind === "function" && x.t.current && x.t.path === FILE);
for (const { t, pid } of tasks) {
  if (done.has(t.key)) continue;
  const s = sourceOf(t).text.trim(); let disp = "reviewed-no-finding", extra = {}, ev;
  if (BY[t.name]) ev = BY[t.name];
  else if (/^m=>m\[1\]$/.test(s)) ev = "first capture group (inside matchAll).";
  else if (/^x=>x\.id==="(mutable-action-ref|unpinned-tool-install)"$/.test(s)) ev = "filters one finding id (inside the self-test).";
  else if (/^x=>x\.file===p$/.test(s)) ev = "finds the inventory row of a Python file to attach its syntax result.";
  else if (/^\(\[a\],\[b\]\)=>a\.localeCompare\(b\)$/.test(s)) ev = "dependencies in name order, so the report is identical on every machine.";
  else if (/^\(\[name,files\]\)=>/.test(s)) ev = "one dependency row: its name, the version declared in package.json (null when undeclared) and the sorted files that use it.";
  else if (/^d=>!d\.declared$/.test(s)) ev = "a dependency without a declared version, which raises the no-lockfile finding when no lockfile is tracked.";
  else if (/^x=>x\.extension===\"\.pyc\"$|^x=>x\.file$/.test(s)) ev = "lists tracked bytecode files in the report.";
  else if (/^\(\[k,v\]\)=>"\| "\+k/.test(s)) ev = "one row of the inventory table: group, files, MiB.";
  else if (/^x=>"- "\+x$/.test(s)) ev = "one limitation line of the report.";
  else if (/^x=>"- "\+x\.severity/.test(s)) ev = "one finding line of the report: severity, id, file, evidence.";
  else if (/^x=>x\.severity===\"high\"$/.test(s)) ev = "counts high findings for the summary line.";
  else if (/^x=>x\.id===\"case-collision\"$/.test(s)) ev = "a case collision (two tracked paths equal ignoring case, fatal on Windows and macOS) fails the run.";
  else if (/^x=>x\.fail>0$/.test(s)) ev = "any syntax failure fails the run.";
  else throw new Error("no rule for " + one(s, 120));
  if (t.name === "selfTest" || t.name === "inspect" || t.name === "group") { disp = "improvement"; extra = { nextAction: "None: the self-test covered two rules and one group and no npm test ran it. It now asserts every rule (positive and negative) and every group, and tests/qa-repository-audit.test.js runs it and proves it fails when a rule is broken.", status: "fixed" }; }
  const d = { key: t.key, body: t.body, contextBlobs: [...new Set(t.occurrences.map(x => x.blob))], disposition: disp, evidence: `${one(s)} - ${ev}`, ...extra };
  (out[pid] = out[pid] || []).push(d); n++; const u = disp + (extra.status ? "/" + extra.status : ""); used[u] = (used[u] || 0) + 1;
}
for (const [packet, decisions] of Object.entries(out)) fs.writeFileSync(path.join(__dirname, "reports", packet + ".batch017.json"), JSON.stringify({ packet, reviewer: "Claude 2 (claude-qa)", batch: "017", decisions }, null, 1) + "\n");
console.log(JSON.stringify({ decisions: n, packets: Object.keys(out).length, ...used }));
