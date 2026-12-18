#!/usr/bin/env node
"use strict";
// Predict the wall time of the distributed full-simulation gate before spending runner minutes.
//   node tools/ci/plan-simulation.js [--timings=FILE] [--shards=4,6,8] [--workers=3]
// The assignment is the same longest-first packing tools/qa/lab/distributed-careers.js uses; each shard then runs its
// cases on `workers` processes in list order, which is what tools/qa/pool.js does. Nothing is executed, so the number
// is a model: it says what the recorded per-case durations predict, not what a future runner will take.
const fs = require("node:fs"), path = require("node:path");
const ROOT = path.resolve(__dirname, "../..");
const DEFAULTS = { timings: "tools/ci/simulation-times-1214.json", shards: "4,6", workers: 3 };

function readProfile(root, file) {
  const p = JSON.parse(fs.readFileSync(path.resolve(root, file), "utf8"));
  const keys = Object.keys(p.durations || {});
  if (!keys.length) throw Error("Timing profile has no cases");
  for (const k of keys) if (!/^[a-f0-9]{16}$/.test(k)) throw Error("Bad case key " + k);
  for (const k of keys) if (!Number.isSafeInteger(p.durations[k]) || p.durations[k] < 1) throw Error("Bad duration for " + k);
  return p;
}

/** the planner in distributed-careers.balance: longest first, ties by key, onto the least loaded shard */
function assign(profile, n) {
  if (!Number.isSafeInteger(n) || n < 1 || n > 16) throw Error("Shard count must be 1..16");
  const items = Object.entries(profile.durations).map(([id, ms]) => ({ id, ms }))
    .sort((a, b) => b.ms - a.ms || (a.id < b.id ? -1 : 1));
  const shards = Array.from({ length: n }, (_, i) => ({ index: i + 1, ms: 0, cases: [] }));
  for (const it of items) { const s = shards.reduce((a, b) => a.ms <= b.ms ? a : b); s.cases.push(it.id); s.ms += it.ms; }
  return shards;
}

/** one shard on W workers, dispatched in list order and never pre-empted */
function wall(shard, profile, workers) {
  const end = new Array(workers).fill(0);
  for (const id of shard.cases) { let w = 0; for (let i = 1; i < workers; i++) if (end[i] < end[w]) w = i; end[w] += profile.durations[id]; }
  return Math.max(...end);
}

function plan(profile, n, workers = 3) {
  const shards = assign(profile, n).map(s => ({ ...s, wall: wall(s, profile, workers) }));
  const total = Object.values(profile.durations).reduce((a, b) => a + b, 0);
  const biggest = Math.max(...Object.values(profile.durations));
  const critical = Math.max(...shards.map(s => s.wall));
  return {
    shards: shards.map(s => ({ index: s.index, cases: s.cases.length, workSec: +(s.ms / 1000).toFixed(0), wallSec: +(s.wall / 1000).toFixed(0) })),
    totalSec: +(total / 1000).toFixed(0),
    criticalSec: +(critical / 1000).toFixed(0),
    idealSec: Math.round(Math.max(total / n / workers, biggest) / 1000),
    workers,
  };
}

if (require.main === module) {
  const args = process.argv.slice(2), opt = Object.fromEntries(args.filter(a => a.startsWith("--")).map(a => { const [k, v] = a.slice(2).split("="); return [k, v === undefined ? true : v]; }));
  try {
    const file = opt.timings || DEFAULTS.timings;
    const p = readProfile(ROOT, file);
    console.log(`${path.basename(file)}: ${Object.keys(p.durations).length} cases, ${(Object.values(p.durations).reduce((a, b) => a + b, 0) / 1000).toFixed(0)} s of measured work, run ${p.run}`);
    for (const n of String(opt.shards || DEFAULTS.shards).split(",").map(Number)) {
      const r = plan(p, n, +(opt.workers || DEFAULTS.workers));
      console.log(`  ${n} shards x ${r.workers} workers: predicted critical path ${r.criticalSec} s (ideal ${r.idealSec} s); per shard ${r.shards.map(s => s.wallSec).join(" / ")}`);
    }
  } catch (e) { console.error("plan failed: " + e.message); process.exit(2); }
}
module.exports = { readProfile, assign, wall, plan };
