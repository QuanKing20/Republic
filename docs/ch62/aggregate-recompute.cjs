"use strict";
// CH62-R1: independently recompute benchmark medians/p95/ratios from untouched raw sample receipts.
// This module never reads the historical docs/ch62/raw/bench-summary.json summary.
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const ROOT = path.resolve(__dirname, "../..");
const JOBS_PATH = path.join(ROOT, "docs/ch62/bench-jobs.json");
const ARMS = ["legacy", "ct", "opt"];
const VERSIONS = { legacy: null, ct: "ch60-ct-1", opt: "ch62-opt-1" };
const METRICS = ["stepsMs", "observerMs", "loadMs", "plainMs", "autosaveMs", "routePersistMs", "totalMs", "peakRssKb"];
const BYTE_METRICS = ["plainBytes", "autosaveBytes", "routePersistBytes"];
const EXPECTED_ROUNDS = 3, EXPECTED_SWEEPS = 2;
const ORDER = { 1: { 1: ["legacy", "ct", "opt"], 2: ["opt", "ct", "legacy"] }, 2: { 1: ["opt", "ct", "legacy"], 2: ["legacy", "ct", "opt"] }, 3: { 1: ["legacy", "ct", "opt"], 2: ["opt", "ct", "legacy"] } };
const sha = x => crypto.createHash("sha256").update(x).digest("hex");
class AggregateError extends Error { constructor(code, message) { super(code + ": " + message); this.code = code; } }
function fail(code, msg) { throw new AggregateError(code, msg); }
function finiteMetric(v, label) { if (typeof v !== "number" || !Number.isFinite(v)) fail("INVALID_METRIC", label + " is missing or non-finite"); return v; }
function median(arr) { const a = arr.slice().sort((x, y) => x - y), n = a.length; if (!n) fail("NO_SAMPLES", "cannot take median of empty samples"); return n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2; }
function p95(arr) { const a = arr.slice().sort((x, y) => x - y); if (!a.length) fail("NO_SAMPLES", "cannot take p95 of empty samples"); return a[Math.ceil(0.95 * a.length) - 1]; }
function validateSamples(samples, expectedJobs, expectedArms = ARMS) {
  if (!Array.isArray(expectedJobs) || !expectedJobs.length) fail("MISSING_JOBS", "expected jobs list is empty");
  if (!Array.isArray(expectedArms) || !expectedArms.length) fail("MISSING_ARMS", "expected arms list is empty");
  if (!Array.isArray(samples)) fail("MISSING_SAMPLES", "sample list is not an array");
  const seen = new Set();
  const grouped = {};
  for (const job of expectedJobs) grouped[job] = Object.fromEntries(expectedArms.map(a => [a, []]));
  for (let i = 0; i < samples.length; i++) {
    const s = samples[i];
    if (!s || typeof s !== "object") fail("INVALID_SAMPLE", "sample " + i + " is not an object");
    if (!expectedJobs.includes(s.job)) fail("MISSING_JOB", "unexpected or missing job " + String(s.job));
    if (!expectedArms.includes(s.arm)) fail("MISSING_ARM", "unexpected or missing arm " + String(s.arm));
    if (!Number.isInteger(s.round) || s.round < 1 || s.round > EXPECTED_ROUNDS) fail("INVALID_ROUND", "bad round " + String(s.round));
    if (!Number.isInteger(s.sweep) || s.sweep < 1 || s.sweep > EXPECTED_SWEEPS) fail("INVALID_SWEEP", "bad sweep " + String(s.sweep));
    const key = [s.job, s.arm, s.round, s.sweep].join("|");
    if (seen.has(key)) fail("DUPLICATE_SAMPLE", "duplicate sample " + key);
    seen.add(key);
    if (!ORDER[s.round] || !ORDER[s.round][s.sweep] || !ORDER[s.round][s.sweep].includes(s.arm)) fail("ORDER_MISMATCH", "unexpected arm order for " + key);
    for (const m of METRICS) finiteMetric(s[m], key + " " + m);
    if (!s.sizes || typeof s.sizes !== "object") fail("INVALID_METRIC", key + " sizes missing");
    for (const m of BYTE_METRICS) finiteMetric(s.sizes[m], key + " sizes." + m);
    if (!Number.isInteger(s.errors) || s.errors < 0) fail("INVALID_METRIC", key + " errors invalid");
    if (typeof s.finalPlainSha256 !== "string" || !/^[0-9a-f]{64}$/.test(s.finalPlainSha256)) fail("INVALID_METRIC", key + " finalPlainSha256 invalid");
    if (s.arm === "legacy" && s.mode !== "legacy") fail("INVALID_ARM_MODE", key + " legacy mode mismatch");
    if (s.arm !== "legacy" && s.mode !== "candidate") fail("INVALID_ARM_MODE", key + " candidate mode mismatch");
    const ver = VERSIONS[s.arm];
    if (ver !== null && s.version !== ver) fail("INVALID_VERSION", key + " version " + String(s.version) + " != " + ver);
    grouped[s.job][s.arm].push(s);
  }
  for (const job of expectedJobs) for (const arm of expectedArms) {
    const rows = grouped[job][arm];
    if (rows.length === 0) fail("MISSING_ARM", `job ${job} is missing arm ${arm}`);
    if (rows.length !== EXPECTED_ROUNDS * EXPECTED_SWEEPS) fail("MISSING_SAMPLES", `job ${job} arm ${arm} has ${rows.length} samples, expected ${EXPECTED_ROUNDS * EXPECTED_SWEEPS}`);
  }
  return grouped;
}
function metricValue(s, metric) { return metric === "autosaveBytes" ? s.sizes.autosaveBytes : metric === "peakRssKb" ? s.peakRssKb : s[metric]; }
function pairedRatio(grouped, job, arm, metric, denominatorMetric = metric) {
  if (arm === "legacy") {
    const samples = grouped[job][arm];
    return { ratios: samples.map(() => 1), median: 1, min: 1, max: 1 };
  }
  const samples = grouped[job][arm], legacy = grouped[job].legacy;
  const ratios = [];
  for (const s of samples) {
    const l = legacy.find(x => x.round === s.round && x.sweep === s.sweep);
    if (!l) fail("MISSING_PAIRED_SAMPLE", `${job} ${arm} ${s.round}/${s.sweep} has no legacy pair`);
    const den = finiteMetric(metricValue(l, denominatorMetric), `legacy ${metric} denominator`);
    if (!(den > 0)) fail("INVALID_DENOMINATOR", `${job} legacy ${denominatorMetric} <= 0 at ${s.round}/${s.sweep}`);
    const num = metricValue(s, metric);
    ratios.push(finiteMetric(num, `${job} ${arm} ${metric}`) / den);
  }
  if (!ratios.length) fail("NO_SAMPLES", `${job} ${arm} has no ratios`);
  return { ratios: ratios.map(x => +x.toFixed(4)), median: +median(ratios).toFixed(4), min: +Math.min(...ratios).toFixed(4), max: +Math.max(...ratios).toFixed(4) };
}
function recomputeFromRaw(root = ROOT) {
  const jobsDoc = JSON.parse(fs.readFileSync(path.join(root, "docs/ch62/bench-jobs.json"), "utf8"));
  const jobIds = jobsDoc.jobs.map(j => j.id);
  const samples = [], sources = [];
  for (const job of jobsDoc.jobs) {
    for (let r = 1; r <= EXPECTED_ROUNDS; r++) for (let sw = 1; sw <= EXPECTED_SWEEPS; sw++) for (const arm of ORDER[r][sw]) {
      const rel = `docs/ch62/raw/bench/runs/${job.id}/r${r}s${sw}-${arm}.json`;
      const file = path.join(root, rel);
      if (!fs.existsSync(file)) fail("MISSING_SAMPLE_FILE", rel);
      const text = fs.readFileSync(file, "utf8");
      let d; try { d = JSON.parse(text); } catch { fail("INVALID_JSON", rel); }
      if (d.schema !== "ch62-bench-sample/1") fail("INVALID_SCHEMA", rel);
      if (!d.job || d.job.id !== job.id) fail("JOB_MISMATCH", rel);
      if (d.arm !== arm) fail("ARM_MISMATCH", rel);
      const rec = { job: job.id, arm, round: r, sweep: sw, tag: `r${r}s${sw}-${arm}`, mode: d.mode, version: d.version, runtime: d.runtime, v8: d.v8,
        stepsMs: d.stepsMs, observerMs: d.observerMs, loadMs: d.loadMs, plainMs: d.plainMs, autosaveMs: d.autosaveMs, routePersistMs: d.routePersistMs,
        totalMs: d.totalMs, peakRssKb: d.peakRssKb, sizes: { plainBytes: d.sizes && d.sizes.plainBytes, autosaveBytes: d.sizes && d.sizes.autosaveBytes, routePersistBytes: d.sizes && d.sizes.routePersistBytes },
        errors: d.errors, finalPlainSha256: d.finalPlainSha256, storedSha256: d.storedSha256, cacheStats: d.cacheStats || null, fastSinStats: d.fastSinStats || null };
      samples.push(rec);
      sources.push({ path: rel, sha256: sha(text), bytes: Buffer.byteLength(text), job: job.id, arm, round: r, sweep: sw });
    }
  }
  const grouped = validateSamples(samples, jobIds, ARMS);
  const report = {
    schema: "ch62-bench/2", version: "ch62-bench-v2", at: new Date().toISOString(),
    correction: "Independent recomputation from the 36 untouched raw run receipts under docs/ch62/raw/bench/runs/. Historical docs/ch62/raw/bench-summary.json and raw samples were not modified; the historical summary had jobs={} and README ratios were rendered from a wrong field name. This report uses no values from the historical summary.",
    design: { host: "Node " + process.version + " Windows, one fresh process per run, sequential", jobs: jobIds, arms: ARMS, warmup: "one excluded run per map arm per job; raw warm-up receipts retained under raw/bench/warmup/", rounds: EXPECTED_ROUNDS, sweepsPerRound: EXPECTED_SWEEPS, samplesPerArmPerJob: EXPECTED_ROUNDS * EXPECTED_SWEEPS, orders: "r1 forward/reverse; r2 reverse/forward; r3 forward/reverse over [legacy,ct,opt]", metrics: METRICS, processMsUnavailable: "raw sample receipts do not contain processMs; recomputation does not invent it" },
    jobs: {}, warmups: {}, samples, summary: {}, sources,
    sourceManifestSha256: sha(JSON.stringify(sources))
  };
  for (const job of jobIds) {
    report.jobs[job] = { arms: ARMS, samplesPerArm: EXPECTED_ROUNDS * EXPECTED_SWEEPS, totalSamples: ARMS.length * EXPECTED_ROUNDS * EXPECTED_SWEEPS, rawDir: `docs/ch62/raw/bench/runs/${job}` };
    report.warmups[job] = {};
    for (const arm of ARMS) {
      const rel = `docs/ch62/raw/bench/warmup/${job}/${arm}.json`, file = path.join(root, rel);
      if (!fs.existsSync(file)) fail("MISSING_WARMUP", rel);
      const d = JSON.parse(fs.readFileSync(file, "utf8"));
      report.warmups[job][arm] = { stepsMs: d.stepsMs, autosaveMs: d.autosaveMs, totalMs: d.totalMs, excluded: true, source: rel };
    }
    report.summary[job] = {};
    for (const arm of ARMS) {
      const rows = grouped[job][arm];
      const st = { samples: rows.length, raw: {}, stats: {} };
      for (const m of METRICS) {
        const vals = rows.map(x => x[m]);
        st.raw[m] = vals;
        st.stats[m] = { median: +median(vals).toFixed(4), p95: +p95(vals).toFixed(4), min: +Math.min(...vals).toFixed(3), max: +Math.max(...vals).toFixed(3) };
      }
      for (const m of BYTE_METRICS) {
        const vals = rows.map(x => x.sizes[m]);
        st.raw[m] = vals;
        st.stats[m] = { median: median(vals), max: Math.max(...vals), min: Math.min(...vals) };
      }
      report.summary[job][arm] = st;
    }
    for (const arm of ARMS) {
      const st = report.summary[job][arm], rows = grouped[job][arm], legacySt = report.summary[job].legacy;
      st.pairedRatios = {
        stepsMs: pairedRatio(grouped, job, arm, "stepsMs"), autosaveMs: pairedRatio(grouped, job, arm, "autosaveMs"),
        totalMs: pairedRatio(grouped, job, arm, "totalMs"), autosaveBytes: pairedRatio(grouped, job, arm, "autosaveBytes"), peakRssKb: pairedRatio(grouped, job, arm, "peakRssKb")
      };
      st.stepsMedianRatioToLegacyMedian = +(st.stats.stepsMs.median / legacySt.stats.stepsMs.median).toFixed(4);
      st.autosaveMedianRatioToLegacyMedian = +(st.stats.autosaveMs.median / legacySt.stats.autosaveMs.median).toFixed(4);
      st.totalMedianRatioToLegacyMedian = +(st.stats.totalMs.median / legacySt.stats.totalMs.median).toFixed(4);
      st.target10pctMet = st.stepsMedianRatioToLegacyMedian <= 1.10 && st.totalMedianRatioToLegacyMedian <= 1.10;
      st.finalHashes = [...new Set(rows.map(x => x.finalPlainSha256))];
      st.errors = rows.reduce((a, x) => a + x.errors, 0);
    }
  }
  return report;
}
module.exports = { AggregateError, ARMS, METRICS, validateSamples, pairedRatio, recomputeFromRaw, median, p95, sha };
if (require.main === module) {
  const outPath = process.argv[2] || path.join(ROOT, "docs/ch62/raw/bench-summary.v2.json");
  const report = recomputeFromRaw(ROOT);
  fs.writeFileSync(outPath, JSON.stringify(report, null, 1) + "\n");
  console.log(JSON.stringify({ schema: report.schema, jobs: Object.keys(report.jobs), samples: report.samples.length, sourceManifestSha256: report.sourceManifestSha256, B62_1_optStepsRatio: report.summary["B62-1"].opt.stepsMedianRatioToLegacyMedian, B62_2_optStepsRatio: report.summary["B62-2"].opt.stepsMedianRatioToLegacyMedian, targetMet: report.summary["B62-1"].opt.target10pctMet || report.summary["B62-2"].opt.target10pctMet }, null, 1));
}
