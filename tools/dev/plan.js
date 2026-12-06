"use strict";
// How many test workers this machine can afford right now.
// The rule is conservative on purpose: a test run that pushes the machine into paging is slower than a smaller one, and
// it also drags down whatever else is running (artwork generation, a browser QA pass, the owner's editor).
//
// Measured on the owner's machine (16 threads, 15.8 GB, RTX 5070 8 GB), 79 files / 766 tests, artwork generation
// running, 2026-12-06 (reports/bench-2026-12-06T05-07-31.json):
//   4 workers  156.2 s, peak private 1256 MB (314 MB/worker), paging peak 3342 pages/s
//   8 workers  119.7 s, peak private 1939 MB (242 MB/worker), paging peak  702 pages/s
//  15 workers   95.8 s, peak private 3017 MB (201 MB/worker), paging peak 8307 pages/s
// The last worker costs the least memory and the most paging, so the plan below sits on the flat part of the curve:
// 384 MB per worker is the measured 4-worker tail plus about a quarter, and the reserve keeps the OS, the artwork
// server and a browser alive. On a quiet 16 GB machine that gives 6 workers; with ComfyUI running it is capped at 4.
const { snapshot } = require("./probe");
const PER_WORKER_MB = 384, RESERVE_MB = 2560, ART_CAP = 4, PHONE_CAP = 2, MIN = 1, MAX = 15;
function chooseWorkers(snap, o = {}) {
  const threads = snap.threads || 8, mem = snap.mem || {};
  const avail = Number.isFinite(mem.availMB) ? mem.availMB : (mem.totalMB || 16384) * 0.35;
  const usedPct = Number.isFinite(mem.usedPct) ? mem.usedPct : 100 * (1 - avail / (mem.totalMB || 16384));
  const jobs = snap.jobs || [];
  const art = jobs.some(j => j.kind === "comfy") || !!o.art;
  const gpuBusy = art || jobs.some(j => j.kind === "ollama") || (snap.gpu && snap.gpu.utilPct > 40) || !!o.gpuBusy;
  const reasons = [];
  let n = Math.floor((avail - RESERVE_MB) / PER_WORKER_MB);
  reasons.push(`memory: ${Math.round(avail)} MB available minus ${RESERVE_MB} MB reserve, ${PER_WORKER_MB} MB per worker -> ${n}`);
  if (n > threads - 1) { n = threads - 1; reasons.push(`cpu: capped at ${threads - 1} (one thread left for the system)`); }
  if (n > 8 && o.preferQuiet) { n = 8; reasons.push("preferQuiet: capped at 8, where adding workers starts costing paging"); }
  if (art && n > ART_CAP) { n = ART_CAP; reasons.push(`artwork generation is running: capped at ${ART_CAP}`); }
  if (usedPct >= 92 && n > PHONE_CAP) { n = PHONE_CAP; reasons.push(`memory ${usedPct}% used: capped at ${PHONE_CAP}`); }
  if (usedPct >= 96 && n > 1) { n = 1; reasons.push(`memory ${usedPct}% used: serial run, the machine is nearly full`); }
  if (n < MIN) { n = MIN; reasons.push(`floor of ${MIN}`); }
  if (n > MAX) n = MAX;
  return { workers: n, art, gpuBusy, availMB: Math.round(avail), usedPct, threads, reasons };
}
function main() {
  const snap = snapshot();
  const p = chooseWorkers(snap, { art: process.argv.includes("--art"), gpuBusy: process.argv.includes("--gpu") });
  if (process.argv.includes("--json")) return console.log(JSON.stringify({ plan: p, snapshot: snap }, null, 1));
  console.log(`workers: ${p.workers}  (${p.threads} threads, ${p.availMB} MB free, ${p.usedPct}% used${p.art ? ", artwork running" : ""})`);
  for (const r of p.reasons) console.log("  - " + r);
  if (snap.gpu) console.log(`gpu: ${snap.gpu.name}, ${snap.gpu.usedMB}/${snap.gpu.totalMB} MB, ${snap.gpu.utilPct}% busy`);
  if (snap.ollama && snap.ollama.models.length) console.log(`ollama holds: ${snap.ollama.models.map(m => m.name + " (" + m.sizeGB + " GB)").join(", ")}`);
}
if (require.main === module) main();
module.exports = { chooseWorkers, PER_WORKER_MB, RESERVE_MB };
