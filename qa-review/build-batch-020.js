"use strict";
// Review batch 020 (claude-qa lane, issue #65): tools/qa/report.js, 28 function tasks (the report writers: ids, repro commands, backlog matching, REPORT.md, report.html, report.json).
// Read in full. Findings: (1) IMPROVEMENT, repaired: the severity line of REPORT.md and report.html listed only the five ranked severities, so a finding with an unranked severity (a typo, or none) was counted in the total but
// absent from the line; sevText names it ("unranked (hihg)"). The same gap in the gate (failsGate compared `undefined <= limit`, which is false) was closed: an unranked finding now fails every gate (tests/qa-fail-on.test.js).
// (2) The HTML writer escapes every text field of a finding and of the run: proven by a test that puts markup in each field and fails when one escape is removed (checked by removing esc() from the remediation field).
// (3) The ids, repro commands and backlog matching had one test for one branch; the new test pins every branch (digits do not change an id, a wildcard check plus a key prefix, quarter 0, the first example's configuration).
// Usage: node qa-review/build-batch-020.js [--packets=qa-report/review-packets]
const fs = require("node:fs"), path = require("node:path");
const { sourceOf } = require("../tools/qa/review-packets");
const arg = (n, d) => (process.argv.find(a => a.startsWith("--" + n + "=")) || "").slice(n.length + 3) || d;
const dir = path.resolve(arg("packets", "qa-report/review-packets")), plan = JSON.parse(fs.readFileSync(path.join(dir, "plan.json"), "utf8"));
const done = new Set(); for (const f of fs.readdirSync(path.join(__dirname, "reports")).filter(f => !f.includes(".batch020."))) for (const d of JSON.parse(fs.readFileSync(path.join(__dirname, "reports", f), "utf8")).decisions) done.add(d.key);
const one = (s, n = 70) => s.replace(/\s+/g, " ").slice(0, n).trim() + (s.replace(/\s+/g, " ").length > n ? "…" : "");
const FILE = "tools/qa/report.js";
const BY = {
  sid: "stable finding id: QA- and six hex characters of a hash of the check and the key with every number replaced by #, so the same defect keeps its id when a count or a quarter differs (tested: same id for different digits, different id for a different check).",
  esc: "HTML escaper for the report (&, <, >, quote; null becomes empty); every text field in html() goes through it (tested with a payload in every field).",
  reproCmd: "the reproduction command of a finding: the finding's own for prop. and gui. checks, the static, determinism (also save.migrate) and balance commands for their families, quick when there is no strategy, and otherwise a repro command with strategy, state, party, seed, the quarter (0 is kept) and the check; the first example supplies the configuration when the finding has none. Every branch is now tested.",
  annotate: "adds the root cause (from diag/roots, null if that module is unavailable), the id, the repro command and the matching backlog entry (a check equal to the entry's, or matching its trailing-* wildcard, and a key starting with the entry's key).",
  summarize: "counts findings by severity and system and as new or known.",
  knownStatus: "for every backlog entry: how many findings and occurrences of this run it still matches; 'reproduces' or 'not seen in this run' (the report says that 'not seen' is not proof of a fix).",
  md: "REPORT.md: the one-line summary (now through sevText), the disclaimer that checks are not a playtest, coverage, root causes, new findings, known findings, gameplay observations (never defects), the strategy table, backlog status, fix verdicts, career bottlenecks, performance, provenance, per-stage time and the limits of the run.",
  sec: "writes one section of findings: id, severity, system, title, check with count and known id, expectation, actual (600 characters at most), source, repro, other occurrences, screenshot, remediation and the 'controlled scenario' warning.",
  html: "report.html: the same content as REPORT.md in a filterable page (all, new only, critical, high); every text field goes through esc(); numbers come from the tool. Tested with markup in every text field.",
  card: "one finding as a collapsible card, with severity colour, id, system, title, count, known id, check, expectation, actual (800 characters), source, repro, remediation, the controlled-scenario note and a screenshot link, all escaped.",
  write: "writes report.json, REPORT.md and report.html into a directory it creates.",
  sevText: "NEW this batch: the severity line of the summary, including unranked severities.",
};
const ANON = [
  [/^f=>\{constmergeKey/, "adds root, id, repro and known to one finding (see annotate)."],
  [/^x=>\(x\.check===f\.check/, "backlog match: the check is equal or matches the entry's trailing-* wildcard, and the finding's key starts with the entry's key (when it has one)."],
  [/^\(\)=>\{try\{constr=require\("\.\/diag\/roots"\)/, "looks the finding's root cause up; a missing roots module gives null (grouping is lost, nothing else changes)."],
  [/^f=>f\.known&&f\.known\.id===k\.id/, "the findings of this run that match one backlog entry."],
  [/^\(a,f\)=>a\+\(f\.count\|\|1\)$/, "adds up the occurrences (a finding without a count is one)."],
  [/^k=>\{consthits=findings\.filter/, "status of one backlog entry (hits, occurrences, reproduces or not seen)."],
  [/^k=>S\.bySeverity\[k\]$/, "severities that have findings (replaced by sevText for the summary line)."],
  [/^k=>`\$\{S\.bySeverity\[k\]\}\$\{k\}`$/, "'count severity' text (replaced by sevText)."],
  [/^x=>x\.id===e\.root\.id$/, "finds the root cause record of a group."],
  [/^x=>"`"\+x\+"`"$|^s=>"`"\+s\+"`"$/, "wraps a path in markdown code."],
  [/^f=>f\.extra&&f\.extra\.observation$/, "an observation (a signal for human review): never a defect and never fails a gate."],
  [/^f=>!f\.extra\|\|!f\.extra\.observation$/, "a real finding (not an observation)."],
  [/^f=>f\.known$/, "a known (backlog) finding."],
  [/^f=>!f\.known$/, "a new finding."],
  [/^x=>`-\$\{x\}`$/, "a markdown bullet."],
  [/^s=>`<code>\$\{esc\(s\)\}<\/code>`$/, "a source path as escaped code."],
  [/^x=>`<li>\$\{esc\(x\)\}<\/li>`$/, "an escaped list item."],
];
const out = {}; let n = 0; const used = {};
const tasks = plan.packets.filter(p => p.owner === "claude-qa").flatMap(p => p.tasks.map(t => ({ t, pid: p.id }))).filter(x => x.t.kind === "function" && x.t.current && x.t.path === FILE);
for (const { t, pid } of tasks) {
  if (done.has(t.key)) continue;
  const s = sourceOf(t).text.trim(), c = s.replace(/\s+/g, ""); let disp = "reviewed-no-finding", extra = {}, ev;
  const a = ANON.find(([re]) => re.test(c));
  if (BY[t.name]) ev = BY[t.name]; else if (a) ev = a[1]; else throw new Error("no rule for " + one(s, 120));
  if (t.name === "md" || t.name === "html") { disp = "improvement"; extra = { nextAction: "None: the severity line now comes from sevText (an unranked severity is named, not dropped), and a test puts markup in every text field of html() and fails if one escape is removed.", status: "fixed" }; }
  else if (t.name === "reproCmd" || t.name === "annotate" || t.name === "sid") { disp = "improvement"; extra = { nextAction: "None: only one branch of each was tested; the new test pins every branch (tests/qa-diag.test.js, 'report ids, repro commands and the backlog status').", status: "fixed" }; }
  const d = { key: t.key, body: t.body, contextBlobs: [...new Set(t.occurrences.map(x => x.blob))], disposition: disp, evidence: `${one(s)} - ${ev}`, ...extra };
  (out[pid] = out[pid] || []).push(d); n++; const u = disp + (extra.status ? "/" + extra.status : ""); used[u] = (used[u] || 0) + 1;
}
for (const [packet, decisions] of Object.entries(out)) fs.writeFileSync(path.join(__dirname, "reports", packet + ".batch020.json"), JSON.stringify({ packet, reviewer: "Claude 2 (claude-qa)", batch: "020", decisions }, null, 1) + "\n");
console.log(JSON.stringify({ decisions: n, packets: Object.keys(out).length, ...used }));
