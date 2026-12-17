"use strict";
// CH35 targeted diagnostics: startup/menu call counts, per-quarter cache stats,
// call-site observations and Arizona/Wisconsin diagnostics. QA only.
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict");
const { hash } = require("../../tools/qa/ch20-lib.cjs");
const harness = require("../../tests/harness.js");
const originalHarnessLoad = harness.load;
process.argv.push("--ch32");
const driver = require("../ch28/run.cjs");
const parity = require("../../tools/qa/ch32/adapter.cjs");
const install = require("../ch33/cache.cjs");
const { jobs } = require("./run.cjs");

function installNode(limit) {
  const original = parity.loadVM;
  let stats;
  parity.loadVM = fn => {
    const g = original(fn);
    stats = install(g.ctx.Math, limit);
    return g;
  };
  return () => stats;
}
function q0(jobIndex, arm) {
  driver.verify();
  const job = jobs[jobIndex];
  const limit = arm === "B" ? 4096 : 0;
  const getStats = installNode(limit);
  const player = driver.node(job, null);
  const r = player(0, false);
  const stats = getStats();
  const out = { job: job.id, arm, runtime: process.version, q: r.q, sha256: hash(r.text), utf8: Buffer.byteLength(r.text),
    rng: r.rng, off: r.off, stats };
  fs.rmSync(driver.tmp, { recursive: true, force: true });
  return out;
}
function career(jobIndex, arm) {
  driver.verify();
  const job = jobs[jobIndex];
  const limit = arm === "B" ? 4096 : 0;
  const getStats = installNode(limit);
  const player = driver.node(job, null);
  const rows = [];
  for (let q = 0; q <= job.q; q++) {
    const r = player(q, q > 0);
    const s = getStats();
    rows.push({ q, sha256: hash(r.text), step: +r.step.toFixed(3), serialize: +r.serialize.toFixed(3),
      calls: Object.fromEntries(Object.entries(s).map(([k, v]) => [k, v.calls])),
      hits: Object.fromEntries(Object.entries(s).map(([k, v]) => [k, v.hits])),
      evicted: Object.fromEntries(Object.entries(s).map(([k, v]) => [k, v.evicted])) });
  }
  fs.rmSync(driver.tmp, { recursive: true, force: true });
  return { job: job.id, arm, runtime: process.version, rows };
}
function sites(jobIndex, arm, qTarget) {
  driver.verify();
  const job = jobs[jobIndex];
  const limit = arm === "B" ? 4096 : 0;
  let g, stats;
  const original = parity.loadVM;
  parity.loadVM = fn => {
    g = original(fn);
    stats = install(g.ctx.Math, limit);
    return g;
  };
  const player = driver.node(job, null);
  for (let q = 0; q < qTarget; q++) player(q, q > 0);
  const counts = {};
  for (const key of ["log10", "sin"]) {
    const inner = g.ctx.Math[key];
    g.ctx.Math[key] = x => {
      const stack = String(new Error().stack || "").split(/\r?\n/);
      let site = "?";
      for (const line of stack) {
        const m = /(?:^|[\s(\/])([A-Za-z0-9_-]+\.js):(\d+):/.exec(line);
        if (m && !["diag.cjs", "run.cjs", "cache.cjs", "math.cjs"].includes(m[1])) { site = m[1] + ":" + m[2]; break; }
      }
      const k = key + "@" + site;
      counts[k] = (counts[k] || 0) + 1;
      return inner(x);
    };
  }
  const r = player(qTarget, true);
  fs.rmSync(driver.tmp, { recursive: true, force: true });
  return { job: job.id, arm, runtime: process.version, q: qTarget, sha256: hash(r.text), counts };
}
function menu() {
  const adapter = require("../../tools/qa/ch32/adapter.cjs");
  const g = adapter.loadVM(originalHarnessLoad);
  const counts = {};
  for (let ms = 0; ms < 256; ms++) {
    g.ctx.Date = { now: () => ms };
    g.ctx.Math = Object.assign(Object.create(Math), require("../../tools/qa/ch32/math.cjs"));
    const stats = install(g.ctx.Math, 4096);
    assert.equal(g.run("NGD().seed0"), ms + 13);
    assert.equal(stats.sin.hits, 0);
    counts[stats.sin.calls] = (counts[stats.sin.calls] || 0) + 1;
  }
  return { runtime: process.version, counts };
}
if (require.main === module) {
  const [mode, ...args] = process.argv.slice(2);
  try {
    let out;
    if (mode === "q0") out = q0(Number(args[0]), args[1]);
    else if (mode === "career") out = career(Number(args[0]), args[1]);
    else if (mode === "sites") out = sites(Number(args[0]), args[1], Number(args[2]));
    else if (mode === "menu") out = menu();
    else throw Error("usage: diag.cjs q0 <job> <A|B> | career <job> <A|B> | sites <job> <A|B> <q> | menu");
    console.log(JSON.stringify(out));
  } catch (e) { console.error(e && e.stack || String(e)); process.exit(1); }
}
module.exports = { q0, career, sites, menu };
