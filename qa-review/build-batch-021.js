"use strict";
// Review batch 021 (claude-qa lane, issue #65): tools/qa/gui/portrait-perf.js, 29 function tasks (the argument parser, the synthetic library, the page-side measurements, the request and error listeners, the report table).
// Read in full and run (synthetic library of 40 identities, with and without --missing). Findings: (1) IMPROVEMENT, repaired: the verdict rules were inside main() and could not be tested, and two ways of measuring nothing ended in
// "No limit broken": a library the game did not use (no painted face on any screen) and --missing=N where no screen requested a removed file (the fallback was never exercised, although the tool says it proves it). The rules are now judge()
// with both findings; tests/qa-lab.test.js drives every rule and fails if the vacuity check is removed.
// Usage: node qa-review/build-batch-021.js [--packets=qa-report/review-packets]
const fs = require("node:fs"), path = require("node:path");
const { sourceOf } = require("../tools/qa/review-packets");
const arg = (n, d) => (process.argv.find(a => a.startsWith("--" + n + "=")) || "").slice(n.length + 3) || d;
const dir = path.resolve(arg("packets", "qa-report/review-packets")), plan = JSON.parse(fs.readFileSync(path.join(dir, "plan.json"), "utf8"));
const done = new Set(); for (const f of fs.readdirSync(path.join(__dirname, "reports")).filter(f => !f.includes(".batch021."))) for (const d of JSON.parse(fs.readFileSync(path.join(__dirname, "reports", f), "utf8")).decisions) done.add(d.key);
const one = (s, n = 70) => s.replace(/\s+/g, " ").slice(0, n).trim() + (s.replace(/\s+/g, " ").length > n ? "…" : "");
const FILE = "tools/qa/gui/portrait-perf.js";
const BY = {
  args: "parses --name=value and bare --flag (true) arguments; a bare --lib or --missing becomes true, which the callers turn into a path or a number that fails loudly (tested).",
  filter: "the copy filter: everything under the repository root except the first-level folders node_modules, .git, qa, qa-report, screenshots, legacy, tests, docs, tools, QA, scripts and .github, so the game (and its assets) is measured in a temporary copy and the real artwork is never touched.",
  rnd: "tiny seeded generator (LCG) inside the page used to paint the synthetic faces: the same id gives the same file on every run, no Math.random.",
  table: "the report table: one row per screen (faces, render, settle, broken, scroll) and the line of cold loads, requests, recoveries, page errors, sharpness, decoded size, save and load, long tasks and heap, then the findings or 'No limit broken'.",
};
const ANON = [
  [/^\(x,j,a\)=>a\.indexOf\(x\)===j$/, "removes duplicate skin stages of a synthetic identity."],
  [/^async\(\{lib\}\)=>\{constout=\{\}/, "page side: paints five age stages per identity on a canvas and encodes real webp files (painterly noise keeps the size near a real portrait); returns base64 by file name."],
  [/^\(\)=>\{try\{document\.scrollingElement\.scrollTop=0/, "scrolls the page to the top before measuring a screen (errors ignored)."],
  [/^f=>\/\\\.\(webp\|png\|jpg\)\$\/\.test\(f\)$/, "counts the image files of a supplied library."],
  [/^f=>f\.endsWith\("\.webp"\)$/, "the webp files that may be removed for --missing."],
  [/^e=>errs\.push\(String\(e\)\)$/, "records an uncaught page error (always a finding)."],
  [/^m=>\{if\(m\.type\(\)==="error"/, "records console errors except the browser's own 'Failed to load resource' line (failed loads are counted from the request events instead)."],
  [/^r=>failed\.add\(/, "records the file name of every failed request."],
  [/^l=>l\.getEntries\(\)/, "long-task observer callback."],
  [/^e=>window\.__lt\.push\(e\.duration\)$/, "stores each long task's duration."],
  [/^\(\)=>\{window\.__lt=\[\];try\{newPerformanceObserver/, "installs the long-task observer before any script runs (unsupported browsers: ignored)."],
  [/^c=>\{newGame\(c\);tick\(3\);tab="Office";render\(\);\}$/, "starts the measured career through the game's own functions."],
  [/^\(\)=>\{\}$/, "optional dismissal of the first-run notice: its absence is not an error."],
  [/^c=>\{newGame\(c\);tick\(3\);render\(\);\}$/, "cold-load run: starts the same career again after a reload."],
  [/^c=>\(\{renderMs:\+c\.renderMs/, "rounds one cold measurement for the report."],
  [/^r=>r\.minSharp$/, "the sharpness of a screen."], [/^r=>r\.decodedMB$/, "the decoded size of a screen."], [/^x=>x!=null$/, "drops screens that had no image to measure."],
  [/^\(\)=>\{constt0=performance\.now\(\),txt=saveText\(\)/, "page side: saves the career, loads it again and draws the screen; reports size, times, whether the identity (portrait id and name) survived, and the faces drawn."],
  [/^f=>removed\.has\(f\)$/, "failed requests for files this run removed (expected)."], [/^f=>!removed\.has\(f\)$/, "failed requests for files that were not removed (unexpected, a finding)."],
  [/^r=>r\.fallbackSvgs$/, "drawn fallbacks on a screen."], [/^\(a,r\)=>a\+r\.failedLoads$/, "total failed image loads."], [/^\(a,r\)=>a\+r\.broken\.length$/, "total images still broken on screen."],
  [/^r=>r\.tab===t$/, "the row of one screen."],
];
const out = {}; let n = 0; const used = {};
const tasks = plan.packets.filter(p => p.owner === "claude-qa").flatMap(p => p.tasks.map(t => ({ t, pid: p.id }))).filter(x => x.t.kind === "function" && x.t.current && x.t.path === FILE);
for (const { t, pid } of tasks) {
  if (done.has(t.key)) continue;
  const s = sourceOf(t).text.trim(), c = s.replace(/\s+/g, ""); let disp = "reviewed-no-finding", extra = {}, ev;
  const a = ANON.find(([re]) => re.test(c));
  if (BY[t.name]) ev = BY[t.name]; else if (a) ev = a[1]; else throw new Error("no rule for " + one(s, 120));
  const d = { key: t.key, body: t.body, contextBlobs: [...new Set(t.occurrences.map(x => x.blob))], disposition: disp, evidence: `${one(s)} - ${ev}`, ...extra };
  (out[pid] = out[pid] || []).push(d); n++; used[disp] = (used[disp] || 0) + 1;
}
for (const [packet, decisions] of Object.entries(out)) fs.writeFileSync(path.join(__dirname, "reports", packet + ".batch021.json"), JSON.stringify({ packet, reviewer: "Claude 2 (claude-qa)", batch: "021", decisions }, null, 1) + "\n");
console.log(JSON.stringify({ decisions: n, packets: Object.keys(out).length, ...used }));
