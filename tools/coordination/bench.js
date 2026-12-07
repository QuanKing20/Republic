#!/usr/bin/env node
"use strict";
// Measured operation costs. `node tools/coordination/bench.js [--json]`. Everything labelled "measured" is a wall-clock time on this machine;
// anything labelled "predicted" comes from a model (recorded test durations, a scheduler) and has not been timed on a runner.
const { performance } = require("node:perf_hooks"), cp = require("node:child_process"), path = require("node:path"), fs = require("node:fs"), os = require("node:os");
const { Registry } = require("./registry"), { analyze } = require("./graph"), Rep = require("./report"), CI = require("./ci"), Gh = require("./github");
const T0 = Date.parse("2026-12-07T00:00:00Z"), at = i => new Date(T0 + i * 60e3).toISOString();
function synth(n) {
  const r = Registry.empty({ "dev-a": { role: "dev", wip: 19 }, "dev-b": { role: "dev", wip: 19 }, "dev-c": { role: "reviewer", reviewer: true } }); let seq = 0;
  for (let i = 0; i < n; i++) { const id = "TS-" + i.toString(36).padStart(4, "0").toUpperCase(); r.addTask({ id, title: "task " + i, kind: "feature", priority: "P" + (i % 4), status: "queued", acceptance: ["a"], files: ["src/m" + (i % 50) + "/f" + (i % 400) + ".js"], systems: ["s" + (i % 12)], deps: i > 3 && i % 3 ? ["TS-" + ((i - 1 - (i % 3)).toString(36).padStart(4, "0").toUpperCase())] : [], owner: null, evidence: [], reviews: [], blockers: [], lease: null, revision: null, branch: null, lastVerified: null, releaseBlocker: false, security: false, consolidated: false }, "dev-a", at(seq++)); }
  return r;
}
const ms = f => { const t = performance.now(); f(); return performance.now() - t; };
const med = a => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
const rep = (f, k = 5) => med(Array.from({ length: k }, () => ms(f)));
function run() {
  const out = { host: { node: process.version, cpus: os.cpus().length, platform: process.platform }, measured: { registry: [] }, predicted: {} };
  for (const n of [100, 1000, 10000]) {
    const r = synth(n), text = r.text(), ids = Object.keys(r.tasks), t = {};
    t.n = n; t.bytes = text.length;
    t.build_ms = +rep(() => synth(n), 2).toFixed(1);
    t.parse_validate_ms = +rep(() => Registry.parse(text)).toFixed(2);
    t.analyze_ms = +rep(() => analyze(r.toJSON(), at(99999))).toFixed(2);
    t.report_ms = +rep(() => Rep.build(r, at(99999))).toFixed(2);
    let k = 0; t.claim_ms = +rep(() => { const q = Registry.parse(text); const id = ids.find(i => q.task(i).deps.length === 0); q.transition(id, "ready", "dev-a", at(1)); q.claim(id, "dev-a", at(2)); }, 3).toFixed(2) + 0;
    out.measured.registry.push(t);
  }
  const f = path.join(os.tmpdir(), "coord-bench-" + process.pid + ".json"), q = synth(1000); fs.writeFileSync(f, q.text());
  const t0 = performance.now(); for (let i = 0; i < 5; i++) cp.execFileSync(process.execPath, [path.join(__dirname, "cli.js"), "validate", "--file=" + f, "--now=" + at(99999)], { stdio: "ignore" }); out.measured.cli_validate_ms_1000_tasks = +((performance.now() - t0) / 5).toFixed(0);
  const t1 = performance.now(); for (let i = 0; i < 5; i++) cp.execFileSync(process.execPath, [path.join(__dirname, "cli.js"), "hook", "Stop", "--now=" + at(1)], { input: "{}", env: { ...process.env, REPUBLIC_COORD_SPOOL: f + ".spool" }, stdio: ["pipe", "ignore", "ignore"] }); out.measured.hook_stop_ms = +((performance.now() - t1) / 5).toFixed(0);
  const t2 = performance.now(); for (let i = 0; i < 5; i++) cp.execFileSync(process.execPath, ["-e", "0"], { stdio: "ignore" }); out.measured.node_startup_ms = +((performance.now() - t2) / 5).toFixed(0);
  fs.rmSync(f, { force: true }); fs.rmSync(f + ".spool", { force: true });
  const cache = new Gh.Cache(); let calls = 0, bodies = 0; const fetcher = (p, o) => { calls++; if (o.etag === "e1") return { status: 304 }; bodies++; return { status: 200, etag: "e1", body: { x: 1 } }; };
  for (let i = 0; i < 100; i++) Gh.get(fetcher, "repos/a/b/issues", cache); out.measured.conditional_requests = { requests: calls, fullBodies: bodies, revalidated: cache.revalidated, note: "fake fetcher; shows the protocol, not network latency" };
  const sp = CI.shardPrediction(4), sched = CI.schedule(Array.from({ length: 20 }, (_, i) => ({ id: "j" + i, sec: 5 + (i * 7) % 23, deps: i > 4 ? ["j" + (i % 5)] : [] })), 4);
  out.predicted.shards_4 = { longestSec: +sp.longest.toFixed(0), idealSec: +sp.ideal.toFixed(0), basis: "recorded durations in tools/ci/test-times.json; not run" };
  out.predicted.schedule_20_jobs_4_workers = { makespan: sched.makespan, serial: sched.serial, speedup: +sched.speedup.toFixed(2), basis: "synthetic durations" };
  return out;
}
if (require.main === module) { const o = run(); console.log(process.argv.includes("--json") ? JSON.stringify(o, null, 1) : JSON.stringify(o, null, 1)); }
module.exports = { run, synth };
