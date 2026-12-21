"use strict";
// Scope-aware reading measured against the lexical dependency map on the same tree.
// Symbol and task accuracy are compared (scope awareness must not change ranking), and the call-site attribution is
// compared per symbol: how many call sites the lexical map counts as callers of a global symbol are actually calls to a
// local binding of the same name. Ground truth for the fixture is written by hand in tests/dev-toolkit-scope.test.js;
// the repository numbers are counts, not claims that every dropped call is correct.
const fs = require("node:fs"), path = require("node:path"), cp = require("node:child_process");
const { build, search } = require("./depmap");

const ROOT = path.resolve(__dirname, "../..");
const SYMBOLS = ["who", "add", "esc", "sn", "cl", "remember", "lgConf", "saveText", "tick", "distSync", "seatIn", "mk"];

const t0 = process.hrtime.bigint();
const plain = build(ROOT);
const plainMs = Number(process.hrtime.bigint() - t0) / 1e6;
const h0 = process.memoryUsage().heapUsed;
const t1 = process.hrtime.bigint();
const scoped = build(ROOT, { scoped: true });
const scopedMs = Number(process.hrtime.bigint() - t1) / 1e6;
const scopedHeap = process.memoryUsage().heapUsed - h0;

const rows = SYMBOLS.filter(name => plain.defOf(name)).map(name => {
  const p = plain.callers(name, { limit: 400 }), s = scoped.callers(name, { limit: 400 });
  const filesP = new Set(p.map(c => c.file)), filesS = new Set(s.map(c => c.file));
  return { name, declaredIn: (plain.defOf(name) || {}).file || null, callsPlain: p.length, callsScoped: s.length, dropped: p.length - s.length,
    filesPlain: filesP.size, filesScoped: filesS.size, filesNoLongerListed: [...filesP].filter(f => !filesS.has(f)) };
});
const totalPlain = rows.reduce((n, r) => n + r.callsPlain, 0), totalScoped = rows.reduce((n, r) => n + r.callsScoped, 0);
let refsPlain = 0, refsScoped = 0;
for (const f of plain.files) refsPlain += f.refs.length;
for (const f of scoped.files) refsScoped += f.refs.length;
const localCalls = scoped.files.reduce((n, f) => n + (f.localCalls ? f.localCalls.length : 0), 0);

const summary = {
  generatedAt: new Date().toISOString(), node: process.version, platform: process.platform,
  revision: cp.execFileSync("git", ["rev-parse", "HEAD"], { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(),
  corpus: { files: plain.files.length, definitions: plain.defs.length, blocks: scoped.files.reduce((n, f) => n + (f.localCalls ? 1 : 0), 0) },
  attribution: { sampledSymbols: SYMBOLS.length, callsPlain: totalPlain, callsScoped: totalScoped, droppedCalls: totalPlain - totalScoped,
    localCallSitesInRepository: localCalls, crossFileRefsPlain: refsPlain, crossFileRefsScoped: refsScoped,
    symbolsLosingEveryCaller: rows.filter(r => r.callsPlain > 0 && r.callsScoped === 0).map(r => r.name), rows },
  timings: { plainMapMs: +plainMs.toFixed(1), scopedMapMs: +scopedMs.toFixed(1), overheadPct: +((scopedMs - plainMs) / Math.max(1, plainMs) * 100).toFixed(1) },
  heap: { scopedAddsMB: +(scopedHeap / 1048576).toFixed(1) },
  rankingUnchanged: SYMBOLS.filter(name => plain.defOf(name)).every(name => JSON.stringify(search(plain, name, 3, { keepAll: true }).map(r => r.file)) === JSON.stringify(search(scoped, name, 3, { keepAll: true }).map(r => r.file))),
};

const out = path.join(ROOT, "qa-report/toolkit");
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, "bench-scope.json"), JSON.stringify(summary, null, 1) + "\n");
const lines = [
  `# Scope-aware reading vs the lexical dependency map — ${summary.revision.slice(0, 9)} (Node ${process.version})`, "",
  `Attribution on ${summary.attribution.sampledSymbols} sampled symbols: ${summary.attribution.callsPlain} call sites counted by the lexical map, ${summary.attribution.callsScoped} by the scope-aware map; ${summary.attribution.droppedCalls} were calls to a local binding of the same name.`,
  `Across the whole tree, ${summary.attribution.localCallSitesInRepository} call sites are local; cross-file references fall from ${refsPlain} to ${refsScoped}.`, "",
  "| Symbol | Declared in | Lexical calls | Scoped calls | Dropped | Files no longer listed |", "|---|---|---|---|---|---|",
  ...rows.map(r => `| ${r.name} | ${r.declaredIn || "-"} | ${r.callsPlain} | ${r.callsScoped} | ${r.dropped} | ${r.filesNoLongerListed.slice(0, 4).join(", ") || "-"} |`), "",
  `Build: ${summary.timings.plainMapMs} ms lexical, ${summary.timings.scopedMapMs} ms scope-aware (${summary.timings.overheadPct}% more), +${summary.heap.scopedAddsMB} MB heap.`,
  `Symbol ranking is identical: ${summary.rankingUnchanged}.`,
  "", "Counts are not a correctness proof: a local binding shadowing a global makes the dropped call wrong to attribute to the global, but the analyser does not model `with`, `eval` or computed globals. Hand-written fixture expectations are in `tests/dev-toolkit-scope.test.js`.", "",
];
fs.writeFileSync(path.join(out, "bench-scope.md"), lines.join("\n") + "\n");
console.log(lines.slice(0, 8).join("\n"));
