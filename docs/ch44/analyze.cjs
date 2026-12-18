"use strict";
// CH44 bounded pilot analyzer. Validates published raw receipts and writes results.json.
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict"), { execFileSync } = require("node:child_process");
const { hash, root } = require("../../tools/qa/ch20-lib.cjs");
const base = "5a273e2bc0b168b17258a77786e16acdca7f90d5";
const jobs = ["PA", "AZ", "H44"], arms = ["L", "P", "O"], hosts = ["node", "chrome"];
const seq = ["L", "P", "O", "O", "P", "L"];
const read = f => fs.readFileSync(path.join(root, f), "utf8");
const lfHash = f => hash(Buffer.from(read(f).replace(/\r\n/g, "\n"), "utf8"));
const readJSON = f => JSON.parse(read(f));

function percentile(xs, p) {
  const a = xs.slice().sort((x, y) => x - y);
  const i = Math.max(0, Math.min(a.length - 1, Math.ceil(p * a.length) - 1));
  return a[i];
}
function median(xs) { return percentile(xs, 0.5); }
function pct(a, b) { return +(((b - a) / a) * 100).toFixed(1); }

function validateReceipt(file, data, meta) {
  const name = path.basename(file, ".json"), parts = name.split("-");
  assert.equal(parts.length, 3, "receipt name " + name);
  assert.equal(parts[0], data.job, "job mismatch " + name);
  assert.equal(parts[1], data.arm, "arm mismatch " + name);
  assert.ok(/^[1-6]$/.test(parts[2]), "position name " + name);
  assert.equal(seq[Number(parts[2]) - 1], data.arm, "sequence position mismatch " + name);
  assert.ok(hosts.includes(data.host), "host mismatch " + name);
  assert.ok(seq.includes(data.arm), "arm not in sequence");
  assert.equal(data.pass, true, "trial failed " + name);
  assert.equal(data.base, base, "base mismatch " + name);
  assert.equal(data.qmax, data.job === "H44" ? 24 : 32, "qmax mismatch");
  assert.equal(data.strategy, data.job === "PA" ? "cautious" : data.job === "AZ" ? "chaos" : "statesman");
  assert.equal(data.seed, data.job === "PA" ? 520219 : data.job === "AZ" ? 660239 : 440417);
  assert.equal(data.changedSources.length, 14, "transformed source count");
  assert.equal(data.runtime, meta.runtime || "v26.14.0");
  assert.equal(data.platform, "win32"); assert.equal(data.arch, "x64");
  const direct = data.direct, cont = data.continuation;
  assert.equal(direct.trace.length, data.qmax + 1, "direct trace length " + name);
  assert.equal(cont.trace.length, 4, "continuation trace length " + name);
  assert.deepEqual(cont.trace, direct.trace.slice(16, 20), "continuation != direct q16-19 " + name);
  assert.equal(direct.traceHash, hash(JSON.stringify(direct.trace)), "direct trace hash " + name);
  assert.equal(direct.count, direct.trace.length);
  assert.equal(direct.samples.length, data.qmax, "sample count " + name);
  for (const s of direct.samples) {
    assert.equal(s.length, 5, "sample shape");
    for (const v of s) assert.ok(Number.isFinite(v) && v >= 0, "finite sample " + name);
  }
  assert.ok(Number.isFinite(direct.heap) && direct.heap > 0);
  assert.ok(Number.isFinite(direct.rss) && direct.rss > 0);
  // Exact oracle obligations recorded by the runner.
  const l = data.arm === "L";
  if (!l) {
    assert.ok(data.oracle.kind === "ch32-gold+ch35-armB-trace" || data.oracle.kind === "fresh-portable-cross-host-reference", "portable oracle " + name);
    assert.ok(data.direct.stats, "portable cache stats " + name);
    if (data.oracle.kind === "ch32-gold+ch35-armB-trace") assert.ok(data.oracle.ch32Gold !== null && data.oracle.ch35);
  } else {
    assert.ok(data.oracle.kind === "published-ch38-legacy-trace" || data.oracle.kind === "fresh-per-host-legacy-baseline", "legacy oracle " + name);
  }
  // Cross-check identity hashes against current files when supplied.
  if (meta.identity) assert.deepEqual(data.identity, meta.identity, "source identity differs from current files " + name);
  return true;
}

function summarize(run) {
  const s = run.direct.samples;
  const steps = s.map(x => x[0]), sers = s.map(x => x[1]), routes = s.map(x => x[2]);
  return {
    stepSum: +steps.reduce((a, b) => a + b, 0).toFixed(1),
    stepMedian: +median(steps).toFixed(3),
    stepP95: +percentile(steps, 0.95).toFixed(3),
    serializeSum: +sers.reduce((a, b) => a + b, 0).toFixed(1),
    serializeMedian: +median(sers).toFixed(3),
    routerSaveSum: +routes.reduce((a, b) => a + b, 0).toFixed(1),
    routerSaveMedian: +median(routes).toFixed(3),
    heapMiB: +(run.direct.heap / 1048576).toFixed(2),
    rssMiB: +(run.direct.rss / 1048576).toFixed(2),
    stats: run.direct.stats
  };
}

function main() {
  const batch = readJSON("docs/ch44/raw/_batch.json");
  assert.equal(batch.base, base);
  assert.deepEqual(batch.sequence, seq);
  assert.equal(batch.runs.length, 36, "expected 36 runs");
  const currentIdentity = {};
  for (const f of [
    "docs/ch44/run.cjs", "docs/ch44/math-opt.cjs", "docs/ch44/cache-opt.cjs",
    "docs/ch44/power-opt.cjs", "docs/ch44/router-opt.cjs", "docs/ch44/probe.cjs",
    "docs/ch38/router.cjs", "docs/ch33/cache.cjs", "docs/ch32/careers.json",
    "tools/qa/ch32/math.cjs", "tools/qa/ch32/adapter.cjs", "tools/qa/ch23/rules.cjs",
    "tools/qa/ch23/adapter.cjs", "tests/career-holdout.test.js"
  ]) currentIdentity[f] = { lf: lfHash(f), raw: hash(fs.readFileSync(path.join(root, f))) };
  const protectedOut = execFileSync("git", ["diff", "--name-only", base, "--", "src", "assets", "index.html", "tests", "tools", "workflows", "package.json", ".github", "docs/ch32", "docs/ch33", "docs/ch35", "docs/ch38"], { cwd: root, encoding: "utf8" }).trim();
  assert.equal(protectedOut, "", "protected paths changed: " + protectedOut);

  const raw = [], rawFiles = {};
  for (const host of hosts) for (const job of jobs) for (let i = 0; i < seq.length; i++) {
    const arm = seq[i], rel = `docs/ch44/raw/${host}/${job}-${arm}-${i + 1}.json`;
    const file = path.join(root, rel), buf = fs.readFileSync(file), data = JSON.parse(buf.toString("utf8"));
    validateReceipt(rel, data, { identity: currentIdentity, runtime: "v26.14.0" });
    assert.equal(data.host, host);
    rawFiles[rel] = hash(buf);
    raw.push({ rel, data });
  }
  assert.equal(raw.length, 36);

  const groups = {}, comparisons = [];
  for (const host of hosts) for (const job of jobs) {
    for (const arm of arms) {
      const runs = raw.filter(x => x.data.host === host && x.data.job === job && x.data.arm === arm).map(x => x.data);
      assert.equal(runs.length, 2, "two runs per cell");
      const sums = runs.map(summarize);
      const pooled = runs.flatMap(r => r.direct.samples);
      const steps = pooled.map(x => x[0]), sers = pooled.map(x => x[1]), routes = pooled.map(x => x[2]);
      groups[`${host}/${job}/${arm}`] = {
        runs: sums,
        pooled: {
          quarters: pooled.length,
          stepMedian: +median(steps).toFixed(3),
          stepP95: +percentile(steps, 0.95).toFixed(3),
          stepMean: +(steps.reduce((a, b) => a + b, 0) / steps.length).toFixed(3),
          serializeMedian: +median(sers).toFixed(3),
          routerSaveMedian: +median(routes).toFixed(3),
          heapMedianMiB: +median(sums.map(s => s.heapMiB)).toFixed(2),
          rssMedianMiB: +median(sums.map(s => s.rssMiB)).toFixed(2),
          stats: sums[0].stats
        }
      };
    }
    const get = arm => groups[`${host}/${job}/${arm}`].pooled;
    const L = get("L"), P = get("P"), O = get("O");
    comparisons.push({
      host, job,
      P_vs_L: { stepMedianPct: pct(L.stepMedian, P.stepMedian), stepMeanPct: pct(L.stepMean, P.stepMean), heapPct: pct(L.heapMedianMiB, P.heapMedianMiB), rssPct: pct(L.rssMedianMiB, P.rssMedianMiB) },
      O_vs_P: { stepMedianPct: pct(P.stepMedian, O.stepMedian), stepMeanPct: pct(P.stepMean, O.stepMean), heapPct: pct(P.heapMedianMiB, O.heapMedianMiB), rssPct: pct(P.rssMedianMiB, O.rssMedianMiB) },
      O_vs_L: { stepMedianPct: pct(L.stepMedian, O.stepMedian), stepMeanPct: pct(L.stepMean, O.stepMean), heapPct: pct(L.heapMedianMiB, O.heapMedianMiB), rssPct: pct(L.rssMedianMiB, O.rssMedianMiB) }
    });
  }
  // Pooled by host across the three jobs (equal quarter weights).
  const pooledByHost = {};
  for (const host of hosts) {
    pooledByHost[host] = {};
    for (const arm of arms) {
      const samples = raw.filter(x => x.data.host === host && x.data.arm === arm).flatMap(x => x.data.direct.samples);
      const steps = samples.map(x => x[0]), sers = samples.map(x => x[1]), routes = samples.map(x => x[2]);
      pooledByHost[host][arm] = {
        stepMedian: +median(steps).toFixed(3),
        stepP95: +percentile(steps, 0.95).toFixed(3),
        stepMean: +(steps.reduce((a, b) => a + b, 0) / steps.length).toFixed(3),
        serializeMedian: +median(sers).toFixed(3),
        routerSaveMedian: +median(routes).toFixed(3)
      };
    }
  }
  // Cache aggregate from receipts.
  const cache = { P: {}, O: {} };
  for (const host of hosts) {
    const pRuns = raw.filter(x => x.data.host === host && x.data.arm === "P").map(x => x.data.direct.stats);
    const oRuns = raw.filter(x => x.data.host === host && x.data.arm === "O").map(x => x.data.direct.stats);
    const agg = (runs, arm) => {
      const perFn = {};
      for (const key of ["exp", "log", "log10", "sin", "cos", "sqrt", "tanh"]) {
        const rs = runs.map(st => arm === "P" ? st[key] : st.math[key]);
        const calls = rs.reduce((a, r) => a + r.calls, 0), hits = rs.reduce((a, r) => a + r.hits, 0);
        perFn[key] = { calls, hits, hitRate: calls ? +(hits / calls * 100).toFixed(1) : 0, evicted: rs.reduce((a, r) => a + r.evicted, 0), peak: Math.max(...rs.map(r => r.peak || 0)) };
      }
      if (arm === "O") {
        const pw = runs.map(st => st.power);
        perFn.power = { calls: pw.reduce((a, r) => a + r.calls, 0), hits: pw.reduce((a, r) => a + r.hits, 0), misses: pw.reduce((a, r) => a + r.misses, 0), evicted: pw.reduce((a, r) => a + r.evicted, 0), peak: Math.max(...pw.map(r => r.peak)), size: Math.max(...pw.map(r => r.size)) };
      }
      return perFn;
    };
    cache.P[host] = agg(pRuns, "P");
    cache.O[host] = agg(oRuns, "O");
  }
  const probe = fs.existsSync(path.join(root, "docs/ch44/probe.json")) ? readJSON("docs/ch44/probe.json") : null;
  const out = {
    meta: { base, schema: "ch44-bounded-pilot/1", sequence: seq, trials: 36, jobs, hosts, arms, at: new Date().toISOString(), notes: "Descriptive pilot timings on one shared Windows host; bounded panel, not full matrix. Heap/RSS are process peak/renderer peak measurements from the runner." },
    validation: { protectedDiff: protectedOut, exactParity: true, receiptsChecked: 36, sourceIdentityMatches: true, identity: currentIdentity },
    rawReceipts: rawFiles,
    groups, comparisons, pooledByHost, cache,
    probe: probe ? { runtime: probe.runtime, jobs: probe.jobs } : null
  };
  fs.writeFileSync(path.join(root, "docs/ch44/results.json"), JSON.stringify(out, null, 1) + "\n");
  console.log(JSON.stringify({ trials: 36, comparisons, pooledByHost }, null, 1));
}
if (require.main === module) main();
module.exports = { validateReceipt, summarize, median, percentile, pct, seq, base };
