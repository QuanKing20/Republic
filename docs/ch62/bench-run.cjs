"use strict";
// CH62 single benchmark process (one process per run). Measures simulation strategy+tick time,
// separate QA observer time, last-quarter plain serialization and route-aware autosave serialization.
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto"), vm = require("node:vm"), { performance } = require("node:perf_hooks");
const ROOT = path.resolve(__dirname, "../..");
const { ARMS, HARNESS_ORDER } = require("./build.cjs");
const { loadCandidate } = require("./lib/harness.cjs");
const hash = x => crypto.createHash("sha256").update(x).digest("hex");
function parseArgs(argv) { const out = {}; for (let i = 0; i < argv.length; i++) { const k = argv[i].slice(2); out[k] = argv[++i]; } return out; }
const args = parseArgs(process.argv.slice(2));
const job = JSON.parse(fs.readFileSync(path.join(ROOT, "docs/ch62/bench-jobs.json"), "utf8")).jobs.find(j => j.id === args.job);
if (!job) throw Error("unknown job " + args.job);
const arm = args.arm || "legacy";
if (!["legacy", "ct", "opt", "proto"].includes(arm)) throw Error("unknown arm " + arm);
const isCand = arm !== "legacy";
if (isCand && !ARMS[arm]) throw Error("unknown arm " + arm);
const version = isCand ? ARMS[arm].version : null;
const tRun0 = performance.now();
const harness = require(path.join(ROOT, "tests/harness.js"));
// Comparable legacy baseline: exact #329 production src, loaded in the same browser-mirroring context as candidates
// (assets/portraits/index.js before pface.js), so timing isolates determinism overhead rather than harness differences.
function loadLegacyComparable(skip) {
  const store = {}, els = {};
  const el = id => els[id] || (els[id] = { id, value: "", innerHTML: "", style: {} });
  const ctx = vm.createContext({ document: { getElementById: el }, console, Date, Math, JSON, URLSearchParams,
    localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } } });
  const skipSet = new Set(Array.isArray(skip) ? skip : []);
  for (const f of HARNESS_ORDER) {
    if (skipSet.has(f)) continue;
    if (f === "pface") vm.runInContext(fs.readFileSync(path.join(ROOT, "assets/portraits/index.js"), "utf8"), ctx, { filename: "assets/portraits/index.js" });
    vm.runInContext(fs.readFileSync(path.join(ROOT, "src", f + ".js"), "utf8"), ctx, { filename: f + ".js" });
  }
  function run(code, data) {
    if (arguments.length === 1) return vm.runInContext(code, ctx);
    if (Object.hasOwn(ctx, "__qaData")) throw Error("Nested QA data binding");
    const json = JSON.stringify(data); if (typeof json !== "string") throw Error("QA binding must be JSON data");
    ctx.__qaData = JSON.parse(json);
    try { return vm.runInContext(code, ctx); } finally { delete ctx.__qaData; }
  }
  run('$("st").value="OH"');
  return { ctx, run, els, store, el };
}
harness.load = function ch60BenchLoad(skip) {
  if (!isCand) return loadLegacyComparable(skip);
  const g = loadCandidate(arm, skip);
  g.run("RepublicRouting.enable(__qaData)", { ruleset: "portable", version, seed: job.sd });
  return g;
};
const { Bot } = require(path.join(ROOT, "tools/qa/play/bot.js"));
const { STRATEGIES } = require(path.join(ROOT, "tools/qa/play/strategies.js"));
const s = STRATEGIES[job.strategy];
if (!s || s.controlled || s.setup) throw Error("non-natural strategy " + job.strategy);
const tLoad0 = performance.now();
const bot = new Bot({ st: job.st, pt: job.pt, sd: job.sd, start: s.start, se: s.se || "comp", ...(s.age ? { age: s.age } : {}) }, { label: `bench/${job.id}/${arm}`, controlled: false });
const loadMs = performance.now() - tLoad0;
if (bot.crashed || bot.errors.length) throw Error("newGame failed: " + JSON.stringify(bot.errors.map(e => e.actual)));
if (isCand) {
  const cur = bot.g.run("RepublicRouting.current()");
  if (cur.ruleset !== "candidate" || cur.version !== version || cur.seed !== job.sd) throw Error("candidate route not active");
}
const stepMs = [], observerMs = [];
let simTotal = 0, obsTotal = 0;
for (let q = 1; q <= job.q; q++) {
  const t0 = performance.now();
  try { s.quarter(bot, q - 1); } catch (e) { bot.exception("strategy " + job.strategy, e); }
  bot.call("tick", "tick(1)");
  const dt = performance.now() - t0;
  stepMs.push(+dt.toFixed(3)); simTotal += dt;
  if (bot.crashed || bot.errors.length) throw Error(`bot failed at q=${q}: ` + JSON.stringify(bot.errors.map(e => e.actual)));
  const t1 = performance.now();
  bot.after();
  const od = performance.now() - t1;
  observerMs.push(+od.toFixed(3)); obsTotal += od;
}
// Last-quarter serialization measurements: plain saveText and desktop autosave path saveStored (packed, route-aware in candidate).
let t0 = performance.now();
const plainText = bot.g.run("saveText()");
const plainMs = performance.now() - t0, plainBytes = Buffer.byteLength(plainText, "utf8");
t0 = performance.now();
const storedText = bot.g.run("saveStored()");
const autosaveMs = performance.now() - t0, autosaveBytes = Buffer.byteLength(storedText, "utf8");
let routePersistMs = null, routePersistBytes = null, routeEnvelopeMeta = null;
if (isCand) {
  t0 = performance.now();
  const envText = bot.g.run("ch60PersistText(__qaData)", plainText);
  routePersistMs = performance.now() - t0; routePersistBytes = Buffer.byteLength(envText, "utf8");
  const e = JSON.parse(envText);
  routeEnvelopeMeta = { app: e.app, schema: e.schema, route: e.route, payloadBytes: Buffer.byteLength(e.payload, "utf8") };
} else {
  routePersistMs = plainMs; routePersistBytes = plainBytes;
}
const totalMs = performance.now() - tRun0;
const finalPlainHash = hash(plainText);
const summary = bot.state();
const out = {
  schema: "ch62-bench-sample/1", job: { id: job.id, baseId: job.baseId, strategy: job.strategy, st: job.st, pt: job.pt, sd: job.sd, q: job.q },
  arm, mode: isCand ? "candidate" : "legacy", version, host: "node", runtime: process.version, v8: process.versions.v8, platform: process.platform, arch: process.arch,
  at: new Date().toISOString(), loadMs: +loadMs.toFixed(3), stepsMs: +simTotal.toFixed(3), observerMs: +obsTotal.toFixed(3), plainMs: +plainMs.toFixed(3),
  autosaveMs: +autosaveMs.toFixed(3), routePersistMs: +routePersistMs.toFixed(3), totalMs: +totalMs.toFixed(3),
  sizes: { plainBytes, autosaveBytes, routePersistBytes, maxPlainBytes: plainBytes },
  finalPlainSha256: finalPlainHash, finalState: { q: summary.q, off: summary.off, cash: summary.cash, age: summary.age }, errors: bot.errors.length,
  routeEnvelopeMeta, cacheStats: isCand ? bot.g.run("ch60CacheStats()") : null, fastSinStats: isCand ? bot.g.run("typeof CH62_FAST_SIN !== 'undefined' ? CH62_FAST_SIN.stats : null") : null, protoSinStats: isCand ? bot.g.run("typeof CH62_PROTO_SIN !== 'undefined' ? CH62_PROTO_SIN.stats : null") : null,
  peakRssKb: process.resourceUsage().maxRSS,
  samples: { stepMs, observerMs }, storedSha256: hash(storedText)
};
if (args.out) { fs.mkdirSync(path.dirname(path.resolve(args.out)), { recursive: true }); fs.writeFileSync(path.resolve(args.out), JSON.stringify(out) + "\n"); }
console.log(JSON.stringify({ job: job.id, arm, runtime: process.version, stepsMs: out.stepsMs, observerMs: out.observerMs, plainMs: out.plainMs, autosaveMs: out.autosaveMs, routePersistMs: out.routePersistMs, totalMs: out.totalMs, plainBytes, autosaveBytes }));
