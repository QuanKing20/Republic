"use strict";
// Aggregate existing CH60 benchmark run receipts (used after a summary-only failure; no reruns).
const fs = require("node:fs"), path = require("node:path");
const ROOT = path.resolve(__dirname, "../..");
const OUT = path.join(ROOT, "docs/ch60/raw/bench");
const JOBS = JSON.parse(fs.readFileSync(path.join(ROOT, "docs/ch60/bench-jobs.json"), "utf8")).jobs;
const ARMS = ["legacy", "c", "ct", "p"];
const progress = fs.readFileSync(path.join(OUT, "progress.log"), "utf8").split(/\r?\n/);
const procMs = {};
for (const line of progress) {
  const m = line.match(/^\S+ (\S+) exit=0 processMs=(\d+)$/);
  if (m) procMs[m[1]] = +m[2];
}
function median(arr) { const a = arr.slice().sort((x, y) => x - y), n = a.length; return n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2; }
function p95(arr) { const a = arr.slice().sort((x, y) => x - y); return a[Math.ceil(0.95 * a.length) - 1]; }
const evidence = { schema: "ch60-bench/1", at: new Date().toISOString(), aggregateSource: "reconstructed from docs/ch60/raw/bench/runs/** and progress.log after summary-only bug; all 56 run receipts unchanged", design: {
  host: "Node " + process.version + " Windows one process per run, sequential",
  jobs: JOBS.map(j => j.id), arms: ARMS, warmup: "one excluded run per arm per job",
  rounds: 3, sweepsPerRound: 2, samplesPerArmPerJob: 6,
  orders: "round 1 forward/reverse; round 2 reverse/forward; round 3 forward/reverse over [legacy,c,ct,p]",
  note: "stepsMs = strategy.quarter + game tick only (observer after() measured separately); autosaveMs/bytes = saveStored() last quarter (route-aware packed in candidate, packed plain in legacy); plainMs/bytes = saveText(); routePersist = explicit route envelope before packing; totalMs = in-process run from harness load through measurements."
}, jobs: {}, warmups: {}, samples: [], summary: {} };
const byJobArm = {};
for (const job of JOBS) {
  byJobArm[job.id] = Object.fromEntries(ARMS.map(a => [a, []]));
  evidence.warmups[job.id] = {};
  for (const arm of ARMS) {
    const f = path.join(OUT, "warmup", job.id, arm + ".json");
    const w = JSON.parse(fs.readFileSync(f, "utf8"));
    evidence.warmups[job.id][arm] = { stepsMs: w.stepsMs, autosaveMs: w.autosaveMs, totalMs: w.totalMs, processMs: procMs[`warmup/${job.id}/${arm}`], excluded: true };
  }
  const dir = path.join(OUT, "runs", job.id);
  for (const name of fs.readdirSync(dir).filter(n => n.endsWith(".json"))) {
    const tag = name.slice(0, -5), m = tag.match(/^r(\d+)s(\d+)-(legacy|c|ct|p)$/);
    if (!m) continue;
    const round = +m[1], sweep = +m[2], arm = m[3];
    const doc = JSON.parse(fs.readFileSync(path.join(dir, name), "utf8"));
    const rec = { job: job.id, arm, round, sweep, order: sweep === 1 ? "forward" : "reverse", tag,
      stepsMs: doc.stepsMs, observerMs: doc.observerMs, loadMs: doc.loadMs, plainMs: doc.plainMs, autosaveMs: doc.autosaveMs,
      routePersistMs: doc.routePersistMs, totalMs: doc.totalMs, processMs: procMs[`${job.id}/${tag}`],
      plainBytes: doc.sizes.plainBytes, autosaveBytes: doc.sizes.autosaveBytes, routePersistBytes: doc.sizes.routePersistBytes,
      finalPlainSha256: doc.finalPlainSha256, storedSha256: doc.storedSha256, errors: doc.errors, out: path.relative(ROOT, path.join(dir, name)) };
    evidence.samples.push(rec); byJobArm[job.id][arm].push(rec);
  }
  for (const arm of ARMS) byJobArm[job.id][arm].sort((a, b) => a.round - b.round || a.sweep - b.sweep);
  if (!ARMS.every(a => byJobArm[job.id][a].length === 6)) throw Error("missing samples for " + job.id);
}
if (evidence.samples.length !== 48) throw Error("expected 48 samples, got " + evidence.samples.length);
function ratioToPairedLegacy(jobId, arm, metric) {
  const samples = evidence.samples.filter(s => s.job === jobId && s.arm === arm);
  const ratios = [];
  for (const s of samples) {
    const l = evidence.samples.find(x => x.job === jobId && x.arm === "legacy" && x.round === s.round && x.sweep === s.sweep);
    if (l && l[metric] > 0) ratios.push(s[metric] / l[metric]);
  }
  return { ratios: ratios.map(x => +x.toFixed(4)), median: +median(ratios).toFixed(4), min: +Math.min(...ratios).toFixed(4), max: +Math.max(...ratios).toFixed(4) };
}
// First pass: raw/stat values for all arms.
for (const job of JOBS) {
  evidence.summary[job.id] = {};
  for (const arm of ARMS) {
    const rs = byJobArm[job.id][arm];
    const metrics = ["stepsMs", "observerMs", "plainMs", "autosaveMs", "routePersistMs", "totalMs", "processMs", "loadMs"];
    const st = { samples: rs.length, raw: {}, stats: {} };
    for (const m of metrics) {
      const vals = rs.map(x => x[m]);
      st.raw[m] = vals;
      st.stats[m] = { median: +median(vals).toFixed(3), p95: +p95(vals).toFixed(3), min: +Math.min(...vals).toFixed(3), max: +Math.max(...vals).toFixed(3) };
    }
    for (const m of ["plainBytes", "autosaveBytes", "routePersistBytes"]) { const vals = rs.map(x => x[m]); st.raw[m] = vals; st.stats[m] = { median: median(vals), max: Math.max(...vals), min: Math.min(...vals) }; }
    evidence.summary[job.id][arm] = st;
  }
}
// Second pass: ratios/targets/hashes.
for (const job of JOBS) for (const arm of ARMS) {
  const st = evidence.summary[job.id][arm], rs = byJobArm[job.id][arm], legacy = evidence.summary[job.id].legacy;
  st.pairedRatios = { stepsMs: ratioToPairedLegacy(job.id, arm, "stepsMs"), autosaveMs: ratioToPairedLegacy(job.id, arm, "autosaveMs"), totalMs: ratioToPairedLegacy(job.id, arm, "totalMs"), autosaveBytes: ratioToPairedLegacy(job.id, arm, "autosaveBytes") };
  st.stepsMedianRatioToLegacyMedian = +(st.stats.stepsMs.median / legacy.stats.stepsMs.median).toFixed(4);
  st.autosaveMedianRatioToLegacyMedian = +(st.stats.autosaveMs.median / legacy.stats.autosaveMs.median).toFixed(4);
  st.totalMedianRatioToLegacyMedian = +(st.stats.totalMs.median / legacy.stats.totalMs.median).toFixed(4);
  st.target10pctMet = st.stepsMedianRatioToLegacyMedian <= 1.10 && st.totalMedianRatioToLegacyMedian <= 1.10;
  st.finalHashes = [...new Set(rs.map(x => x.finalPlainSha256))];
  st.errors = rs.reduce((a, x) => a + x.errors, 0);
}
fs.writeFileSync(path.join(ROOT, "docs/ch60/raw/bench-summary.json"), JSON.stringify(evidence, null, 1) + "\n");
const compact = {};
for (const job of JOBS) compact[job.id] = Object.fromEntries(ARMS.map(a => [a, { stepsMedian: evidence.summary[job.id][a].stats.stepsMs.median, stepsP95: evidence.summary[job.id][a].stats.stepsMs.p95, stepsRatio: evidence.summary[job.id][a].stepsMedianRatioToLegacyMedian, pairedStepsRatio: evidence.summary[job.id][a].pairedRatios.stepsMs.median, autosaveMedian: evidence.summary[job.id][a].stats.autosaveMs.median, autoBytes: evidence.summary[job.id][a].stats.autosaveBytes.median, totalMedian: evidence.summary[job.id][a].stats.totalMs.median, totalRatio: evidence.summary[job.id][a].totalMedianRatioToLegacyMedian, target: evidence.summary[job.id][a].target10pctMet }]));
console.log(JSON.stringify(compact, null, 1)); console.log("DONE samples=" + evidence.samples.length);
