"use strict";
// Paired benchmark of code discovery: plain text search, the advisory locator from #243, and the dependency map.
// Symbol queries are checked against the file that declares the name (found by a separate declaration scan);
// task queries are hand-written briefs with an author-chosen expected file set, which is disclosed as a bias risk.
// Measures top-1 file accuracy, top-3 coverage, median wall time and approximate retained heap. Writes JSON + a table.
const fs = require("node:fs"), path = require("node:path");
const { build, search, stripNoise } = require("./depmap");
const { scan, locate, readRepository } = require("./intel");

const ROOT = process.cwd();
const SYMBOLS = ["lgContext", "lgConf", "lawLedger", "exAct", "ctSet", "enTick", "distBuild", "loadText", "newGame", "portraitSvg", "sxPerson", "bTally", "chs", "remember", "parse", "mem"];
const TASKS = [
  { q: "twelve quarter law ledger second reading", want: ["src/office.js"] },
  { q: "inconclusive law review record sponsor", want: ["src/office.js", "src/almanac.js"] },
  { q: "energy plant permit capacity price", want: ["src/energy.js"] },
  { q: "transactional save load migration", want: ["src/sim.js"] },
  { q: "campaign spending election night", want: ["src/career.js", "src/contest.js"] },
  { q: "court injunction appeal precedent", want: ["src/courts.js"] },
  { q: "portrait paint face features", want: ["src/paint.js", "src/pface.js"] },
  { q: "chamber vote tally quorum", want: ["src/congress.js"] },
];

function declFile(name) {
  const declarations = /(?:^|[\s;}])function\s+([A-Za-z_$][\w$]*)\s*\(/g;
  const hits = [];
  for (const f of fs.readdirSync(path.join(ROOT, "src")).filter(x => x.endsWith(".js")).sort()) {
    const text = fs.readFileSync(path.join(ROOT, "src", f), "utf8");
    if (Array.from(stripNoise(text).matchAll(declarations)).some(match => match[1] === name)) hits.push("src/" + f);
  }
  return { hits, ambiguous: hits.length !== 1 };
}

function grepRank(q, limit = 3) {
  const terms = q.toLowerCase().match(/[a-z0-9_$]{2,}/g) || [], score = new Map();
  for (const f of fs.readdirSync(path.join(ROOT, "src")).filter(x => x.endsWith(".js")).sort()) {
    const text = fs.readFileSync(path.join(ROOT, "src", f), "utf8").toLowerCase();
    let n = 0;
    for (const t of terms) { const m = text.split(t).length - 1; n += m; }
    if (n) score.set("src/" + f, n);
  }
  return [...score].sort((a, b) => b[1] - a[1]).map(([f]) => f).slice(0, limit);
}

const median = xs => { const a = [...xs].sort((x, y) => x - y); return a.length % 2 ? a[(a.length - 1) / 2] : (a[a.length / 2 - 1] + a[a.length / 2]) / 2; };
function timeIt(fn, reps = 3) { const t = []; for (let i = 0; i < reps; i++) { const t0 = process.hrtime.bigint(); fn(); t.push(Number(process.hrtime.bigint() - t0) / 1e6); } return +median(t).toFixed(2); }

const heap0 = process.memoryUsage().heapUsed;
const t0 = process.hrtime.bigint();
const map = build(ROOT);
const buildMs = Number(process.hrtime.bigint() - t0) / 1e6;
const heapMap = process.memoryUsage().heapUsed - heap0;
const gitIndex = readRepository(ROOT);
const intelBuildMs = timeIt(() => readRepository(ROOT), 2);

const symbolRows = [];
for (const name of SYMBOLS) {
  const truth = declFile(name);
  if (truth.ambiguous) { symbolRows.push({ name, skipped: truth.hits.length ? "defined in several files" : "not declared" }); continue; }
  const want = truth.hits[0];
  const g = grepRank(name), i = locate(gitIndex.index, name, 3).map(r => r.file), d = search(map, name, 3, { keepAll: true }).map(r => r.file);
  symbolRows.push({ name, want, grep: g, intel: i, depmap: d, grepTop1: g[0] === want, intelTop1: i[0] === want, depmapTop1: d[0] === want, grepTop3: g.includes(want), intelTop3: i.includes(want), depmapTop3: d.includes(want) });
}
const taskRows = [];
for (const t of TASKS) {
  const g = grepRank(t.q), i = locate(gitIndex.index, t.q, 3).map(r => r.file), d = search(map, t.q, 3).map(r => r.file);
  const cover = list => t.want.filter(w => list.includes(w)).length;
  taskRows.push({ q: t.q, want: t.want, grep: g, intel: i, depmap: d, grepHit: cover(g) / t.want.length, intelHit: cover(i) / t.want.length, depmapHit: cover(d) / t.want.length, depmapTop1: d[0] === t.want[0], intelTop1: i[0] === t.want[0] });
}

const rate = (rows, k) => { const ok = rows.filter(r => !r.skipped); return +(100 * ok.filter(r => r[k]).length / Math.max(1, ok.length)).toFixed(1); };
const avg = (rows, k) => +(rows.reduce((n, r) => n + r[k], 0) / Math.max(1, rows.length)).toFixed(2);

const timings = {
  buildMs: { depmap: +buildMs.toFixed(1), intel: intelBuildMs },
  queryMs: { grep: timeIt(() => SYMBOLS.forEach(n => grepRank(n))), intel: timeIt(() => SYMBOLS.forEach(n => locate(gitIndex.index, n, 3))), depmap: timeIt(() => SYMBOLS.forEach(n => search(map, n, 3, { keepAll: true }))) },
  perQueryMs: null,
};
timings.perQueryMs = { grep: +(timings.queryMs.grep / SYMBOLS.length).toFixed(3), intel: +(timings.queryMs.intel / SYMBOLS.length).toFixed(3), depmap: +(timings.queryMs.depmap / SYMBOLS.length).toFixed(3) };
const heap = { depmapRetainedMB: +(heapMap / 1048576).toFixed(1), intelRetainedMB: +(process.memoryUsage().heapUsed - heap0 - heapMap) / 1048576 };

const summary = {
  generatedAt: new Date().toISOString(), node: process.version, platform: process.platform, revision: require("node:child_process").execFileSync("git", ["rev-parse", "HEAD"], { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(),
  corpus: { sourceFiles: map.files.length, definitions: map.defs.length, tests: map.tests.length, duplicateFunctionNames: map.dupes.length },
  symbols: { tested: symbolRows.filter(r => !r.skipped).length, skipped: symbolRows.filter(r => r.skipped), top1: { grep: rate(symbolRows, "grepTop1"), intel: rate(symbolRows, "intelTop1"), depmap: rate(symbolRows, "depmapTop1") }, top3: { grep: rate(symbolRows, "grepTop3"), intel: rate(symbolRows, "intelTop3"), depmap: rate(symbolRows, "depmapTop3") } },
  tasks: { tested: taskRows.length, authorWritten: true, coverage: { grep: avg(taskRows, "grepHit"), intel: avg(taskRows, "intelHit"), depmap: avg(taskRows, "depmapHit") }, top1: { grep: rate(taskRows.map(r => ({ ...r, ok: r.grep[0] === r.want[0] })), "ok"), intel: rate(taskRows.map(r => ({ ...r, ok: r.intel[0] === r.want[0] })), "ok"), depmap: rate(taskRows.map(r => ({ ...r, ok: r.depmap[0] === r.want[0] })), "ok") } },
  timings, heap, rows: { symbolRows, taskRows },
  limitations: ["Author-written 8-task set: it is the same person who chose the expected files, so task accuracy is a sanity check, not an independent benchmark.", "Symbol ground truth is the single declaring file; a name declared twice is skipped rather than guessed.", "Heap is read without a forced GC and is approximate; the process is not restarted between systems.", "The depmap does not resolve shadowed locals or dynamic property access; intel.js is purely lexical."],
};

const out = path.resolve(ROOT, "qa-report/toolkit");
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, "bench-intel.json"), JSON.stringify(summary, null, 1) + "\n");
const table = [
  `# Discovery benchmark — ${summary.revision.slice(0, 9)} (Node ${process.version})`, "",
  `Corpus: ${summary.corpus.sourceFiles} source files, ${summary.corpus.definitions} definitions, ${summary.corpus.tests} tests, ${summary.corpus.duplicateFunctionNames} names declared in more than one file.`, "",
  "| Query set | System | Top-1 file | Top-3 / coverage |", "|---|---|---|---|",
  `| ${summary.symbols.tested} symbols | text search | ${summary.symbols.top1.grep}% | ${summary.symbols.top3.grep}% |`,
  `| | intel.js | ${summary.symbols.top1.intel}% | ${summary.symbols.top3.intel}% |`,
  `| | depmap | ${summary.symbols.top1.depmap}% | ${summary.symbols.top3.depmap}% |`,
  `| ${summary.tasks.tested} task briefs | text search | ${summary.tasks.top1.grep}% | ${(100 * summary.tasks.coverage.grep).toFixed(1)}% |`,
  `| | intel.js | ${summary.tasks.top1.intel}% | ${(100 * summary.tasks.coverage.intel).toFixed(1)}% |`,
  `| | depmap | ${summary.tasks.top1.depmap}% | ${(100 * summary.tasks.coverage.depmap).toFixed(1)}% |`, "",
  `Index build: depmap ${summary.timings.buildMs.depmap} ms, intel.js ${summary.timings.buildMs.intel} ms.`, "",
  `Query: ${summary.timings.perQueryMs.depmap} ms (depmap), ${summary.timings.perQueryMs.intel} ms (intel.js), ${summary.timings.perQueryMs.grep} ms (text search) per query, median of 3.`, "",
  `Retained heap: depmap ~${summary.heap.depmapRetainedMB} MB, intel.js ~${summary.heap.intelRetainedMB} MB (approximate, no forced GC).`,
];
fs.writeFileSync(path.join(out, "bench-intel.md"), table.join("\n") + "\n");
console.log(table.join("\n"));
