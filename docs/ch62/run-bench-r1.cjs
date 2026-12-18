"use strict";
// CH62-R1 paired benchmark: legacy vs opt vs proto, fresh processes, 1 excluded warmup + 3 rounds x 2 sweeps.
const fs = require("node:fs"), path = require("node:path"), { spawnSync } = require("node:child_process"), crypto = require("node:crypto");
const ROOT = path.resolve(__dirname, "../..");
const OUT = path.join(ROOT, "docs/ch62/raw/bench-r1");
const RUNNER = path.join(ROOT, "docs/ch62/bench-run.cjs");
const JOBS = JSON.parse(fs.readFileSync(path.join(ROOT, "docs/ch62/bench-jobs.json"), "utf8")).jobs;
const ARMS = ["legacy", "opt", "proto"];
fs.mkdirSync(OUT, { recursive: true });
const progress = path.join(OUT, "progress.log"); fs.writeFileSync(progress, `CH62-R1 benchmark ${new Date().toISOString()}\n`);
function log(s) { fs.appendFileSync(progress, `${new Date().toISOString()} ${s}\n`); }
const env = { ...process.env }; delete env.NODE_OPTIONS; delete env.CH62_ARM; delete env.CH62_NO_PLIB;
function runOne(job, arm, label, outPath) {
  const t0 = Date.now();
  const r = spawnSync(process.execPath, [RUNNER, "--job", job.id, "--arm", arm, "--out", outPath], { cwd: ROOT, env, encoding: "utf8", timeout: 600000 });
  const processMs = Date.now() - t0;
  log(`${label} exit=${r.status} processMs=${processMs}`);
  if (r.status !== 0) { log((r.stderr || "").slice(0, 2000)); throw Error(label + " failed: " + (r.stderr || r.stdout).slice(0, 1500)); }
  const d = JSON.parse(fs.readFileSync(outPath, "utf8"));
  fs.appendFileSync(progress, `${label} metrics stepsMs=${d.stepsMs} totalMs=${d.totalMs}\n`);
  return { d, processMs };
}
function median(a) { const b = a.slice().sort((x, y) => x - y), n = b.length; return n % 2 ? b[(n - 1) / 2] : (b[n / 2 - 1] + b[n / 2]) / 2; }
function p95(a) { const b = a.slice().sort((x, y) => x - y); return b[Math.ceil(0.95 * b.length) - 1]; }
const evidence = { schema: "ch62-r1-bench/1", at: new Date().toISOString(), design: {
  host: "Node " + process.version + " Windows, one fresh process per run, sequential", jobs: JOBS.map(j => j.id), arms: ARMS,
  warmup: "one excluded run per arm per job", rounds: 3, sweepsPerRound: 2, samplesPerArmPerJob: 6,
  orders: "r1 forward/reverse; r2 reverse/forward; r3 forward/reverse over [legacy,opt,proto]",
  note: "proto=ch62-proto-1 (guarded double-double sine + inline twoProd split); opt=ch62-opt-1 historical candidate. Fresh paired run; historical raw/bench-summary.v2.json untouched."
}, jobs: {}, warmups: {}, samples: [], summary: {} };
const grouped = {};
for (const job of JOBS) {
  grouped[job.id] = Object.fromEntries(ARMS.map(a => [a, []]));
  evidence.jobs[job.id] = { arms: ARMS, samplesPerArm: 6, totalSamples: 18 };
  evidence.warmups[job.id] = {};
  const dir = path.join(OUT, "runs", job.id); fs.mkdirSync(dir, { recursive: true });
  for (const arm of ARMS) {
    const out = path.join(OUT, "warmup", job.id, arm + ".json"); fs.mkdirSync(path.dirname(out), { recursive: true });
    const { d, processMs } = runOne(job, arm, `warmup/${job.id}/${arm}`, out);
    evidence.warmups[job.id][arm] = { stepsMs: d.stepsMs, totalMs: d.totalMs, processMs, excluded: true };
  }
  const forward = ARMS, reverse = ARMS.slice().reverse(), orders = [[forward, reverse], [reverse, forward], [forward, reverse]];
  for (let round = 0; round < 3; round++) for (let sweep = 0; sweep < 2; sweep++) for (const arm of orders[round][sweep]) {
    const tag = `r${round + 1}s${sweep + 1}-${arm}`, out = path.join(dir, tag + ".json");
    const { d, processMs } = runOne(job, arm, `${job.id}/${tag}`, out);
    const rec = { job: job.id, arm, round: round + 1, sweep: sweep + 1, order: sweep === 0 ? "forward" : "reverse", tag,
      stepsMs: d.stepsMs, observerMs: d.observerMs, loadMs: d.loadMs, plainMs: d.plainMs, autosaveMs: d.autosaveMs, routePersistMs: d.routePersistMs,
      totalMs: d.totalMs, processMs, peakRssKb: d.peakRssKb, plainBytes: d.sizes.plainBytes, autosaveBytes: d.sizes.autosaveBytes, routePersistBytes: d.sizes.routePersistBytes,
      finalPlainSha256: d.finalPlainSha256, storedSha256: d.storedSha256, errors: d.errors, version: d.version, mode: d.mode,
      cacheStats: d.cacheStats || null, protoSinStats: d.protoSinStats || null, out: path.relative(ROOT, out) };
    evidence.samples.push(rec); grouped[job.id][arm].push(rec);
  }
}
for (const job of JOBS) for (const arm of ARMS) {
  const rs = grouped[job.id][arm], st = { samples: rs.length, raw: {}, stats: {}, errors: rs.reduce((a, x) => a + x.errors, 0), finalHashes: [...new Set(rs.map(x => x.finalPlainSha256))] };
  for (const m of ["stepsMs", "observerMs", "autosaveMs", "totalMs", "processMs", "peakRssKb"]) { const vals = rs.map(x => x[m]); st.raw[m] = vals; st.stats[m] = { median: +median(vals).toFixed(4), p95: +p95(vals).toFixed(4), min: +Math.min(...vals).toFixed(3), max: +Math.max(...vals).toFixed(3) }; }
  for (const m of ["autosaveBytes", "plainBytes"]) { const vals = rs.map(x => x[m]); st.raw[m] = vals; st.stats[m] = { median: median(vals), min: Math.min(...vals), max: Math.max(...vals) }; }
  const paired = metric => { const ratios = []; for (const s of rs) { const l = grouped[job.id].legacy.find(x => x.round === s.round && x.sweep === s.sweep); if (!l || !(l[metric] > 0)) throw Error("invalid denominator " + job.id + " " + arm + " " + metric); ratios.push(s[metric] / l[metric]); } return { ratios: ratios.map(x => +x.toFixed(4)), median: +median(ratios).toFixed(4), min: +Math.min(...ratios).toFixed(4), max: +Math.max(...ratios).toFixed(4) }; };
  st.pairedRatios = { stepsMs: paired("stepsMs"), totalMs: paired("totalMs"), autosaveMs: paired("autosaveMs"), peakRssKb: paired("peakRssKb") };
  st.stepsMedianRatioToLegacyMedian = +(st.stats.stepsMs.median / evidence.summary[job.id]?.legacy?.stats.stepsMs.median || 0);
  evidence.summary[job.id] = evidence.summary[job.id] || {};
  evidence.summary[job.id][arm] = st;
}
for (const job of JOBS) for (const arm of ARMS) {
  const st = evidence.summary[job.id][arm], legacy = evidence.summary[job.id].legacy;
  st.stepsMedianRatioToLegacyMedian = +(st.stats.stepsMs.median / legacy.stats.stepsMs.median).toFixed(4);
  st.totalMedianRatioToLegacyMedian = +(st.stats.totalMs.median / legacy.stats.totalMs.median).toFixed(4);
  st.autosaveMedianRatioToLegacyMedian = +(st.stats.autosaveMs.median / legacy.stats.autosaveMs.median).toFixed(4);
  st.target10pctMet = st.stepsMedianRatioToLegacyMedian <= 1.10 && st.totalMedianRatioToLegacyMedian <= 1.10;
}
fs.writeFileSync(path.join(OUT, "bench-summary-r1.json"), JSON.stringify(evidence, null, 1) + "\n");
for (const job of JOBS) console.log(job.id, Object.fromEntries(ARMS.map(a => [a, { stepsMedian: evidence.summary[job.id][a].stats.stepsMs.median, stepsP95: evidence.summary[job.id][a].stats.stepsMs.p95, stepsRatio: evidence.summary[job.id][a].stepsMedianRatioToLegacyMedian, totalRatio: evidence.summary[job.id][a].totalMedianRatioToLegacyMedian, peakRssKb: evidence.summary[job.id][a].stats.peakRssKb.median, errors: evidence.summary[job.id][a].errors, hashes: evidence.summary[job.id][a].finalHashes }])));
console.log("DONE samples=" + evidence.samples.length);
