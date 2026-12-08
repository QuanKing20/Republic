"use strict";
// Review batch 012 (claude-qa lane, issue #65): tools/qa/gui/profile.js, 44 function tasks (the player-facing performance profile: an idle career in headless Chromium, every quarter timed in three parts).
// Read in full at the alpha head (the ledger holds the file in four blobs; the first is the one read; the task text is identical in the others; `main` exists in one). The page-side strings are read as game code.
// Finding: the pure helpers (args, pct, table) had no test and the module did not export pct; both are now covered by tests/qa-lab.test.js (the browser run itself is exercised by `qa.js profile`).
// Usage: node qa-review/build-batch-012.js [--packets=qa-report/review-packets]
const fs = require("node:fs"), path = require("node:path");
const { sourceOf } = require("../tools/qa/review-packets");
const arg = (n, d) => (process.argv.find(a => a.startsWith("--" + n + "=")) || "").slice(n.length + 3) || d;
const dir = path.resolve(arg("packets", "qa-report/review-packets")), plan = JSON.parse(fs.readFileSync(path.join(dir, "plan.json"), "utf8"));
const done = new Set(); for (const f of fs.readdirSync(path.join(__dirname, "reports")).filter(f => !f.includes(".batch012."))) for (const d of JSON.parse(fs.readFileSync(path.join(__dirname, "reports", f), "utf8")).decisions) done.add(d.key);
const one = (s, n = 70) => s.replace(/\s+/g, " ").slice(0, n).trim() + (s.replace(/\s+/g, " ").length > n ? "…" : "");
const FILE = "tools/qa/gui/profile.js";
const BY = {
  args: "command-line parser: --key=value (the first = splits) or a bare --flag becomes true; words without -- are ignored. TESTED this batch.",
  pct: "percentile by index floor(n * p) of a sorted copy (the input is not sorted in place), clamped to the last sample, 0 for no samples. TESTED this batch; exported for it.",
  main: "the run: opens the file:// build in headless Chromium at 1440x900 with animation off, starts one seeded career, advances Q quarters (20..400, validated) timing tick, the real autosave (sv) and render separately, and every 20 quarters measures each tab's render (median of 3), a manual save, a load, the exact round-trip of the autosave slot, the DOM size and the heap after a forced collection; then reloads three times with the final save. Limits turn into findings (quarter p95, tab render, load, heap growth, storage, packed growth, exact restore, a quarter that failed to advance, a failed autosave or reload, page errors); growth in uncompressed JSON is a warning with 'without pruning history'. Reads the game; never edits it. The browser is always closed (finally).",
  gc: "two forced garbage collections through the DevTools protocol, so retained heap is real growth.",
  table: "the text report: header, the per-part medians and shares, the per-40-quarter table, the sample table, the slowest tab, growth, cold loads, storage, warnings, then findings or 'No limit broken.'. Pure. TESTED this batch.",
};
const out = {}; let n = 0; const used = {};
const tasks = plan.packets.filter(p => p.owner === "claude-qa").flatMap(p => p.tasks.map(t => ({ t, pid: p.id }))).filter(x => x.t.kind === "function" && x.t.current && x.t.path === FILE);
for (const { t, pid } of tasks) {
  if (done.has(t.key)) continue;
  const s = sourceOf(t).text.trim(); let ev;
  if (BY[t.name]) ev = BY[t.name];
  else if (/^\(x, y\) => x - y$/.test(s)) ev = "numeric ascending order (inside pct).";
  else if (/^e => errs\.push|^e => window\.__lt\.push|^l => l\.getEntries|^\(\) => \{ window\.__lt = \[\]/.test(s)) ev = "page-error collector and long-task observer (a failure to observe is swallowed: older engines have no longtask entry type, and the report then shows 0 long tasks).";
  else if (/^c => \{ newGame\(c\)/.test(s)) ev = "page-side start of the one seeded career, intro closed, Office tab rendered.";
  else if (/^\(\)=>TABS\.map|^t=>t\[0\]$|^t=>!registered/.test(s)) ev = "the tabs the game registers, and the check that every requested tab exists: an unknown tab is an error, not a silent skip.";
  else if (/^\(\)=>performance\.memory/.test(s)) ev = "retained heap in MB after the collection.";
  else if (/^\(a, x\) => a \+ x\.|^\(a, b\) => a \+ b$|^x => x\.(tick|save|render)$/.test(s)) ev = "sum or projection of per-quarter timings for the medians and shares (inside main).";
  else if (/^x => x\.tick \+ x\.save \+ x\.render$/.test(s)) ev = "the time a player waits for one quarter: tick plus autosave plus render (inside main).";
  else if (/^\(_,i\)=>i\*40$/.test(s)) ev = "start indexes of the 40-quarter bands (inside main).";
  else if (/^s => \{ const a = q\.slice/.test(s)) ev = "one 40-quarter band: median of the total and of each part (inside main).";
  else if (/^c => \(\{ ok: c\.ok/.test(s)) ev = "cold-load result rounded to milliseconds (inside main).";
  else if (/^s => Object\.values\(s\.rows\)$/.test(s)) ev = "all tab render times of a sample, for the slowest tab (inside main).";
  else if (/^x=>x\.(stored|packed|slotExact|total)$/.test(s)) ev = "projection of the storage measurements: stored slot size, packed flag, exact round-trip, localStorage total (inside main).";
  else if (/^s => s\.loadMs \+ s\.loadRenderMs$/.test(s)) ev = "load plus first render, the time a returning player waits (inside main).";
  else if (/^x=>!x\.slotRestored|^x=>!x\.advanced$|^x=>x\.saved===false$|^x=>!x\.ok$|^x=>!x\.loaded$/.test(s)) ev = "predicate for one finding: the autosave did not round-trip exactly, a quarter did not advance, an autosave failed, a reload failed (inside main); each turns into a finding, none is ignored.";
  else if (/^d => `\| \$\{d\.from\}|^s => `\| \$\{s\.q\}|^\(\[k, v\]\) =>|^c => c\.ms \+ " ms"$|^x=>"WARNING: "\+x$/.test(s)) ev = "formatter of one report row (inside table); tested through the report.";
  else if (/^r => \{ const o = args/.test(s)) ev = "command-line entry: prints the table, writes JSON with --out, and exits 1 when a finding exists (so the QA gate fails).";
  else if (/^e => \{ console\.error\(e\); process\.exit\(3\)/.test(s)) ev = "an unexpected exception exits 3, distinct from findings (1).";
  else throw new Error("no rule for " + one(s, 120));
  const gap = t.name === "args" || t.name === "pct" || t.name === "table";
  const extra = gap ? { nextAction: "None: the helper had no test; tests/qa-lab.test.js now pins its behaviour (and pct is exported for it).", status: "fixed" } : {};
  const disp = gap ? "improvement" : "reviewed-no-finding";
  const d = { key: t.key, body: t.body, contextBlobs: [...new Set(t.occurrences.map(x => x.blob))], disposition: disp, evidence: `${one(s)} - ${ev}`, ...extra };
  (out[pid] = out[pid] || []).push(d); n++; const u = disp + (extra.status ? "/" + extra.status : ""); used[u] = (used[u] || 0) + 1;
}
for (const [packet, decisions] of Object.entries(out)) fs.writeFileSync(path.join(__dirname, "reports", packet + ".batch012.json"), JSON.stringify({ packet, reviewer: "Claude 2 (claude-qa)", batch: "012", decisions }, null, 1) + "\n");
console.log(JSON.stringify({ decisions: n, packets: Object.keys(out).length, ...used }));
