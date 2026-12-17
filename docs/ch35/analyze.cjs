"use strict";
// CH35 independent validator and summarizer for Windows qualification evidence.
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict");
const { hash, root } = require("../../tools/qa/ch20-lib.cjs");
const ref = require("../ch32/careers.json");
const base = "f65e43133ddf8468802c5e3e154075a0aef0a68e";
const JOBS = [
  ...ref.rows.map((row, i) => ({ ...row.job, id: row.job.st, gold: i })),
  { id: "H1", st: "FL", pt: "R", strategy: "cautious", sd: 314159, q: 32, parity: true, holdout: true },
  { id: "H2", st: "NY", pt: "D", strategy: "chaos", sd: 271828, q: 32, parity: true, holdout: true },
  { id: "H3", st: "OH", pt: "R", strategy: "grassroots", sd: 161803, q: 48, parity: true, holdout: true }
];
const IDENTITY = {
  "docs/ch33/run.cjs": "0e0e56f2b333177a17fcf36b7dfd31c1f2009c86985946d73052175a9adbe40c",
  "docs/ch33/cache.cjs": "1e1ec932dddb2b6ec2a4ce1ef457f674cd1e80f782df2d24ecb2617dd4175baf",
  "docs/ch32/careers.json": "2349df59951eead89eacc6aa70b50843a665f2152199d06ae0a051d89f7913a9",
  "docs/ch28/run.cjs": "054199f68d756fe766f1337349eabcfae6dbda7ac02b1ededdcb2b87aca47785",
  "tools/qa/ch32/math.cjs": ref.contract.math,
  "tools/qa/ch32/adapter.cjs": ref.contract.adapter
};
const FUNCS = ["exp", "log", "log10", "sin", "cos", "sqrt", "tanh"];
const fingerprint = r => [r.q, r.utf8, r.sha256, ...r.rng, r.off, r.change, r.elections];
const lf = x => Buffer.from(String(x).replace(/\r\n/g, "\n"), "utf8");
const lfHash = f => hash(lf(fs.readFileSync(path.join(root, f), "utf8")));

function loadDir(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter(f => /^\d+-[AB]-.*\.json$/.test(f))
    .map(f => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")));
}
function checkStats(stats, arm, label) {
  assert(stats && typeof stats === "object", "missing stats " + label);
  for (const f of FUNCS) {
    const s = stats[f];
    assert(s && Number.isInteger(s.calls) && Number.isInteger(s.hits) && Number.isInteger(s.evicted) && Number.isInteger(s.peak), "bad stats " + label + "." + f);
    assert(s.calls >= 0 && s.hits >= 0 && s.evicted >= 0 && s.peak >= 0, "negative stats " + label + "." + f);
    assert(s.hits <= s.calls, "hits exceed calls " + label + "." + f);
    assert(s.peak <= (arm === "B" ? 4096 : 0), "cache bounds " + label + "." + f);
    if (arm === "A") assert(s.hits === 0 && s.evicted === 0 && s.peak === 0, "uncached activity " + label + "." + f);
    if (arm === "B") assert(s.evicted % 4096 === 0, "eviction unit " + label + "." + f);
  }
  assert(stats.sin.calls > 0, "missing sine workload " + label);
  if (arm === "B") assert(stats.sin.hits > 0, "cached sine misses " + label);
}
function checkTrace(trace, qmax, label) {
  assert(Array.isArray(trace) && trace.length === qmax + 1, "trace length " + label);
  for (let q = 0; q <= qmax; q++) {
    const x = trace[q];
    assert(Array.isArray(x) && x.length === 8, "trace shape " + label + " q=" + q);
    assert.equal(x[0], q, "trace quarter " + label);
    assert(Number.isInteger(x[1]) && x[1] > 0, "save bytes " + label + " q=" + q);
    assert(/^[a-f0-9]{64}$/.test(x[2]), "save hash " + label + " q=" + q);
    assert(Number.isFinite(x[3]) && Number.isFinite(x[4]), "RNG stream " + label + " q=" + q);
    assert(Number.isInteger(x[5]), "office " + label + " q=" + q);
    assert(x[6] === null || (typeof x[6] === "object" && !Array.isArray(x[6])), "office change " + label + " q=" + q);
    assert(Array.isArray(x[7]), "elections " + label + " q=" + q);
  }
}
function checkMemory(m, label) {
  assert(m && Number.isFinite(m.rss) && m.rss > 0, "memory receipt " + label);
  assert(Number.isFinite(m.heap) && m.heap > 0, "heap receipt " + label);
  if (m.rendererCount !== undefined) assert(Number.isInteger(m.rendererCount) && m.rendererCount >= 1, "renderer count " + label);
}
function validate(raw26, raw22) {
  assert.equal(raw26.length, 32, "missing Node 26 trial");
  assert.equal(raw22.length, 16, "missing Node 22 trial");
  const all = [...raw26, ...raw22];
  const byJob = new Map(JOBS.map((j, i) => [i, []]));
  for (const t of all) {
    const i = JOBS.findIndex(j => j.id === t.job);
    assert(i >= 0, "unknown job " + t.job);
    const job = JOBS[i];
    assert.equal(t.base, base, "base mismatch");
    assert.equal(t.st, job.st); assert.equal(t.pt, job.pt); assert.equal(t.strategy, job.strategy);
    assert.equal(t.seed, job.sd); assert.equal(t.qmax, job.q); assert.equal(t.holdout, !!job.holdout);
    assert(t.arm === "A" || t.arm === "B", "arm");
    assert.equal(t.limit, t.arm === "B" ? 4096 : 0, "cache limit");
    assert.equal(t.pass, true, "trial pass");
    assert.equal(t.directCrossHostEqual, true, "direct cross-host");
    assert.equal(t.transitionsEqual, true, "transitions");
    assert.equal(t.platform, "win32"); assert.equal(t.arch, "x64");
    assert.equal(t.playwright, "1.65.2"); assert.equal(t.browser, "160.0.8195.19");
    assert(t.runtime === "v26.14.0" || t.runtime === "v22.24.0", "runtime");
    assert(t.identity && typeof t.identity === "object", "source receipt");
    for (const [f, expected] of Object.entries(IDENTITY)) {
      assert.equal(t.identity[f].lf, expected, "source receipt " + f);
      assert.equal(t.identity[f].raw, hash(fs.readFileSync(path.join(root, f))), "raw source receipt " + f);
    }
    assert.equal(t.identity["tests/career-holdout.test.js"].lf, "742abca313e10fab4176002765be823a78c455075d105b5d35b8ebe657856550", "gate LF receipt");
    for (const host of ["node", "chrome"]) {
      const h = t[host];
      assert(h.count === job.q + 1, "checkpoint coverage " + host);
      assert(h.samples.length === job.q, "sample count " + host);
      checkTrace(h.trace, job.q, host);
      checkStats(h.stats, t.arm, host);
      checkMemory(h, host);
      for (const [step, save] of h.samples) assert(Number.isFinite(step) && step >= 0 && Number.isFinite(save) && save >= 0, "invalid timings " + host);
    }
    assert.deepEqual(t.node.trace, t.chrome.trace, "direct cross-host trace");
    for (const host of ["toNode", "toBrowser"]) {
      const h = t[host];
      assert(h.count === 4, "continuation count " + host);
      assert(h.samples.length === 3, "continuation samples " + host);
      assert(h.trace.length === 4, "continuation trace " + host);
      checkStats(h.stats, t.arm, host);
      checkMemory(h, host);
      assert.deepEqual(h.trace, t.node.trace.slice(16, 20), "continuation differs from direct " + host);
      for (const [step, save] of h.samples) assert(Number.isFinite(step) && step >= 0 && Number.isFinite(save) && save >= 0, "invalid continuation timings " + host);
    }
    if (job.gold !== undefined) {
      const g = ref.rows[job.gold];
      for (let q = 0; q <= job.q; q++) {
        assert.deepEqual(t.node.trace[q], fingerprint(g.direct[q].node), "CH32 gold node q=" + q);
        assert.deepEqual(t.chrome.trace[q], fingerprint(g.direct[q].browser), "CH32 gold chrome q=" + q);
      }
      for (let k = 0; k < 4; k++) {
        assert.deepEqual(t.toNode.trace[k], fingerprint(g.browserToNode[k]), "CH32 gold toNode q=" + (16 + k));
        assert.deepEqual(t.toBrowser.trace[k], fingerprint(g.nodeToBrowser[k]), "CH32 gold toBrowser q=" + (16 + k));
      }
    }
    byJob.get(i).push(t);
  }
  for (let i = 0; i < JOBS.length; i++) {
    const job = JOBS[i], rows = byJob.get(i);
    const r26 = rows.filter(t => t.runtime === "v26.14.0"), r22 = rows.filter(t => t.runtime === "v22.24.0");
    assert.equal(r26.length, 4, "Node 26 trial count " + job.id);
    assert.equal(r22.length, 2, "Node 22 trial count " + job.id);
    const order26 = i % 2 ? ["B", "A", "A", "B"] : ["A", "B", "B", "A"];
    const order22 = i % 2 ? ["B", "A"] : ["A", "B"];
    assert.deepEqual(r26.slice().sort((a, b) => a.at.localeCompare(b.at)).map(t => t.arm), order26, "Node 26 trial order " + job.id);
    assert.deepEqual(r22.slice().sort((a, b) => a.at.localeCompare(b.at)).map(t => t.arm), order22, "Node 22 trial order " + job.id);
    const first = rows[0];
    for (const t of rows) {
      assert.deepEqual(t.node.trace, first.node.trace, "state trace differs across arms/runtimes " + job.id);
      assert.deepEqual(t.chrome.trace, first.chrome.trace, "browser trace differs across arms/runtimes " + job.id);
      assert.deepEqual(t.toNode.trace, first.toNode.trace, "toNode trace differs " + job.id);
      assert.deepEqual(t.toBrowser.trace, first.toBrowser.trace, "toBrowser trace differs " + job.id);
    }
    for (const runtime of ["v26.14.0", "v22.24.0"]) {
      const rs = rows.filter(t => t.runtime === runtime);
      const a = rs.find(t => t.arm === "A"), b = rs.find(t => t.arm === "B");
      for (const f of FUNCS) assert.equal(a.node.stats[f].calls, b.node.stats[f].calls, "Node calls differ between arms " + job.id + " " + runtime + " " + f);
    }
  }
  return { trials: all.length, node26: raw26.length, node22: raw22.length, jobs: JOBS.length,
    original: JOBS.filter(j => j.gold !== undefined).length, holdouts: JOBS.filter(j => j.holdout).length,
    directCheckpoints: JOBS.reduce((s, j) => s + j.q + 1, 0) * 2,
    continuationCheckpoints: JOBS.length * 2 * 4 * 2 };
}
function median(a) { const s = a.slice().sort((x, y) => x - y); const n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : null; }
function p95(a) { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.ceil(0.95 * s.length) - 1)] : null; }
function round(x, d = 3) { return x == null ? null : +x.toFixed(d); }
function summarizeSamples(samples) {
  const step = samples.map(x => x[0]), save = samples.map(x => x[1]);
  return { n: step.length, stepMedian: round(median(step)), stepP95: round(p95(step)), stepMean: round(step.reduce((a, b) => a + b, 0) / step.length),
    stepSum: round(step.reduce((a, b) => a + b, 0)), saveMedian: round(median(save)), saveP95: round(p95(save)), saveSum: round(save.reduce((a, b) => a + b, 0)) };
}
function cacheTotals(stats) {
  const out = { calls: 0, hits: 0, evicted: 0 };
  for (const f of FUNCS) { out.calls += stats[f].calls; out.hits += stats[f].hits; out.evicted += stats[f].evicted; }
  out.hitRate = out.calls ? +(out.hits / out.calls).toFixed(4) : 0;
  return out;
}
function summarizeSave(samples) {
  const save = samples.map(x => x[1]);
  return { n: save.length, saveMedian: round(median(save)), saveP95: round(p95(save)), saveSum: round(save.reduce((a, b) => a + b, 0)) };
}
function groupMetrics(trials, host) {
  const pooled = trials.flatMap(t => t[host].samples);
  return {
    trials: trials.map(t => ({ at: t.at, arm: t.arm, runtime: t.runtime,
      step: summarizeSamples(t[host].samples), save: summarizeSave(t[host].samples),
      rssMiB: round(t[host].rss / 1048576, 2), heapMiB: round(t[host].heap / 1048576, 2),
      rendererSumMiB: t[host].rendererSum ? round(t[host].rendererSum / 1048576, 2) : undefined,
      stats: t[host].stats, cache: cacheTotals(t[host].stats) })),
    pooled: { step: summarizeSamples(pooled), save: summarizeSave(pooled) },
    memory: { rssMedianMiB: round(median(trials.map(t => t[host].rss / 1048576)), 2), rssMaxMiB: round(Math.max(...trials.map(t => t[host].rss / 1048576)), 2),
      heapMedianMiB: round(median(trials.map(t => t[host].heap / 1048576)), 2), heapMaxMiB: round(Math.max(...trials.map(t => t[host].heap / 1048576)), 2) },
    cache: { calls: trials.reduce((s, t) => s + cacheTotals(t[host].stats).calls, 0), hits: trials.reduce((s, t) => s + cacheTotals(t[host].stats).hits, 0),
      evicted: trials.reduce((s, t) => s + cacheTotals(t[host].stats).evicted, 0) }
  };
}
function summarize(raw26, raw22) {
  const validation = validate(raw26, raw22);
  const out = { validation, runtimes: {} };
  for (const [name, rows] of [["node26", raw26], ["node22", raw22]]) {
    const rt = { jobs: {} };
    for (let i = 0; i < JOBS.length; i++) {
      const job = JOBS[i], rs = rows.filter(t => t.job === job.id);
      const entry = { id: job.id, seed: job.sd, q: job.q, holdout: !!job.holdout, arms: {} };
      for (const arm of ["A", "B"]) {
        const ts = rs.filter(t => t.arm === arm);
        entry.arms[arm] = { node: groupMetrics(ts, "node"), chrome: groupMetrics(ts, "chrome") };
      }
      for (const host of ["node", "chrome"]) {
        const a = entry.arms.A[host], b = entry.arms.B[host];
        entry.arms[`delta_${host}`] = {
          stepMedianPct: round((b.pooled.step.stepMedian / a.pooled.step.stepMedian - 1) * 100, 2),
          stepMeanPct: round((b.pooled.step.stepMean / a.pooled.step.stepMean - 1) * 100, 2),
          stepSumPct: round((b.pooled.step.stepSum / a.pooled.step.stepSum - 1) * 100, 2),
          saveMedianPct: round((b.pooled.save.saveMedian / a.pooled.save.saveMedian - 1) * 100, 2),
          rssMedianDeltaMiB: round(b.memory.rssMedianMiB - a.memory.rssMedianMiB, 2),
          rssMaxDeltaMiB: round(b.memory.rssMaxMiB - a.memory.rssMaxMiB, 2),
          heapMedianDeltaMiB: round(b.memory.heapMedianMiB - a.memory.heapMedianMiB, 2),
          heapMaxDeltaMiB: round(b.memory.heapMaxMiB - a.memory.heapMaxMiB, 2)
        };
      }
      rt.jobs[job.id] = entry;
    }
    out.runtimes[name] = rt;
  }
  return out;
}
if (require.main === module) {
  const raw26 = loadDir(path.join(__dirname, "raw/node26"));
  const raw22 = loadDir(path.join(__dirname, "raw/node22"));
  const summary = summarize(raw26, raw22);
  const result = { meta: { task: "CH35", base, generatedAt: new Date().toISOString(), branch: "freebuff/portable-independent-qualification-1217",
    host: { platform: process.platform, arch: process.arch, release: require("node:os").release() },
    protocol: "Windows Node 26.14.0 + Node 22.24.0 + Playwright 1.65.2 Chromium 160.0.8195.19 offline; arms A=no cache, B=CH33 cache limit 4096; original five + preregistered holdouts H1-H3" },
    identity: Object.fromEntries(Object.keys(IDENTITY).map(f => [f, { lf: lfHash(f), raw: hash(fs.readFileSync(path.join(root, f))) }])),
    ...summary };
  for (const [name, file] of [["diagnostics", "diagnostics.json"], ["gate", "gate.json"]]) {
    const p = path.join(__dirname, file);
    if (fs.existsSync(p)) result[name] = JSON.parse(fs.readFileSync(p, "utf8"));
  }
  fs.writeFileSync(path.join(__dirname, "results.json"), JSON.stringify(result, null, 1) + "\n");
  console.log(JSON.stringify({ validation: summary.validation, node26: Object.fromEntries(Object.entries(summary.runtimes.node26.jobs).map(([k, v]) => [k, { node: v.arms.delta_node, chrome: v.arms.delta_chrome }])), node22: Object.fromEntries(Object.entries(summary.runtimes.node22.jobs).map(([k, v]) => [k, { node: v.arms.delta_node, chrome: v.arms.delta_chrome }])) }, null, 1));
}
module.exports = { JOBS, IDENTITY, validate, summarize, loadDir, summarizeSamples, cacheTotals, median, p95 };
