"use strict";
// CH62 fixed paired benchmark orchestrator: sequential fresh processes, warm-up excluded,
// 3 paired rounds x 2 mirrored sweeps = 6 samples per arm per job.
const fs = require("node:fs"), path = require("node:path"), { spawnSync } = require("node:child_process");
const ROOT = path.resolve(__dirname, "../..");
const OUT = path.join(ROOT, "docs/ch62/raw/bench");
const RUNNER = path.join(ROOT, "docs/ch62/bench-run.cjs");
const JOBS = JSON.parse(fs.readFileSync(path.join(ROOT, "docs/ch62/bench-jobs.json"), "utf8")).jobs;
const ARMS = ["legacy", "ct", "opt"];
fs.mkdirSync(OUT, { recursive: true });
const logPath = path.join(OUT, "progress.log"); fs.writeFileSync(logPath, `CH62 benchmark ${new Date().toISOString()}\n`);
function log(s) { fs.appendFileSync(logPath, `${new Date().toISOString()} ${s}\n`); }
const env = { ...process.env }; delete env.NODE_OPTIONS; delete env.CH62_ARM; delete env.CH62_NO_PLIB;
function runOne(job, arm, label, outPath) {
  const t0 = Date.now();
  const r = spawnSync(process.execPath, [RUNNER, "--job", job.id, "--arm", arm, "--out", outPath], { cwd: ROOT, env, encoding: "utf8", timeout: 600000 });
  const processMs = Date.now() - t0;
  log(`${label} exit=${r.status} processMs=${processMs}`);
  if (r.status !== 0) { log((r.stderr || "").slice(0, 2000)); throw Error(label + " failed: " + (r.stderr || r.stdout).slice(0, 1500)); }
  const doc = JSON.parse(fs.readFileSync(outPath, "utf8"));
  doc.processMs = processMs;
  return doc;
}
function median(arr) { const a = arr.slice().sort((x, y) => x - y), n = a.length; return n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2; }
function p95(arr) { const a = arr.slice().sort((x, y) => x - y); return a[Math.ceil(0.95 * a.length) - 1]; }
const evidence = { schema: "ch62-bench/1", at: new Date().toISOString(), design: {
  host: "Node " + process.version + " Windows one process per run, sequential",
  jobs: JOBS.map(j => j.id), arms: ARMS, warmup: "one excluded run per map arm per job",
  rounds: 3, sweepsPerRound: 2, samplesPerArmPerJob: 6,
  orders: "round 1 forward/reverse; round 2 reverse/forward; round 3 forward/reverse over [legacy,ct,opt]",
  note: "stepsMs = strategy.quarter + game tick only (observer after() measured separately); autosaveMs/bytes = saveStored() last quarter (route-aware packed in candidate, packed plain in legacy); plainMs/bytes = saveText(); routePersist = explicit route envelope before packing; totalMs = in-process run from harness load through measurements."
}, jobs: {}, warmups: {}, samples: [], summary: {} };
const byJobArm = {};
for (const job of JOBS) {
  const dir = path.join(OUT, "runs", job.id); fs.mkdirSync(dir, { recursive: true });
  byJobArm[job.id] = Object.fromEntries(ARMS.map(a => [a, []]));
  evidence.warmups[job.id] = {};
  for (const arm of ARMS) {
    const out = path.join(OUT, "warmup", job.id, arm + ".json"); fs.mkdirSync(path.dirname(out), { recursive: true });
    const w = runOne(job, arm, `warmup/${job.id}/${arm}`, out);
    evidence.warmups[job.id][arm] = { stepsMs: w.stepsMs, autosaveMs: w.autosaveMs, totalMs: w.totalMs, processMs: w.processMs, excluded: true };
  }
  const forward = ["legacy", "ct", "opt"], reverse = forward.slice().reverse();
  const roundOrders = [[forward, reverse], [reverse, forward], [forward, reverse]];
  let sampleIndex = 0;
  for (let round = 0; round < 3; round++) {
    for (let sweep = 0; sweep < 2; sweep++) {
      for (const arm of roundOrders[round][sweep]) {
        const tag = `r${round + 1}s${sweep + 1}-${arm}`;
        const out = path.join(dir, `${tag}.json`);
        const doc = runOne(job, arm, `${job.id}/${tag}`, out);
        const rec = { job: job.id, arm, round: round + 1, sweep: sweep + 1, order: sweep === 0 ? "forward" : "reverse", tag,
          stepsMs: doc.stepsMs, observerMs: doc.observerMs, loadMs: doc.loadMs, plainMs: doc.plainMs, autosaveMs: doc.autosaveMs,
          routePersistMs: doc.routePersistMs, totalMs: doc.totalMs, processMs: doc.processMs, peakRssKb: doc.peakRssKb,
          plainBytes: doc.sizes.plainBytes, autosaveBytes: doc.sizes.autosaveBytes, routePersistBytes: doc.sizes.routePersistBytes,
          finalPlainSha256: doc.finalPlainSha256, storedSha256: doc.storedSha256, errors: doc.errors, out: path.relative(ROOT, out) };
        evidence.samples.push(rec); byJobArm[job.id][arm].push(rec); sampleIndex++;
      }
    }
  }
}
function ratioToPairedLegacy(jobId, arm, metric) {
  const samples = evidence.samples.filter(s => s.job === jobId && s.arm === arm);
  const ratios = [];
  for (const s of samples) {
    const l = evidence.samples.find(x => x.job === jobId && x.arm === "legacy" && x.round === s.round && x.sweep === s.sweep);
    if (l && l[metric] > 0) ratios.push(s[metric] / l[metric]);
  }
  return { ratios: ratios.map(x => +x.toFixed(4)), median: +median(ratios).toFixed(4), min: +Math.min(...ratios).toFixed(4), max: +Math.max(...ratios).toFixed(4) };
}
// First pass: raw/stat values for all arms (legacy baseline must exist before ratios).
for (const job of JOBS) {
  evidence.summary[job.id] = {};
  for (const arm of ARMS) {
    const rs = byJobArm[job.id][arm];
    const metrics = ["stepsMs", "observerMs", "plainMs", "autosaveMs", "routePersistMs", "totalMs", "processMs", "loadMs", "peakRssKb"];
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
  st.pairedRatios = { stepsMs: ratioToPairedLegacy(job.id, arm, "stepsMs"), autosaveMs: ratioToPairedLegacy(job.id, arm, "autosaveMs"), totalMs: ratioToPairedLegacy(job.id, arm, "totalMs"), autosaveBytes: ratioToPairedLegacy(job.id, arm, "autosaveBytes"), peakRssKb: ratioToPairedLegacy(job.id, arm, "peakRssKb") };
  st.stepsMedianRatioToLegacyMedian = +(st.stats.stepsMs.median / legacy.stats.stepsMs.median).toFixed(4);
  st.autosaveMedianRatioToLegacyMedian = +(st.stats.autosaveMs.median / legacy.stats.autosaveMs.median).toFixed(4);
  st.totalMedianRatioToLegacyMedian = +(st.stats.totalMs.median / legacy.stats.totalMs.median).toFixed(4);
  st.target10pctMet = st.stepsMedianRatioToLegacyMedian <= 1.10 && st.totalMedianRatioToLegacyMedian <= 1.10;
  st.finalHashes = [...new Set(rs.map(x => x.finalPlainSha256))];
  st.errors = rs.reduce((a, x) => a + x.errors, 0);
}
fs.writeFileSync(path.join(ROOT, "docs/ch62/raw/bench-summary.json"), JSON.stringify(evidence, null, 1) + "\n");
console.log(JSON.stringify(evidence.summary, null, 1).slice(0, 6000));
console.log("DONE samples=" + evidence.samples.length);
