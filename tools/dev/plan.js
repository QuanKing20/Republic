"use strict";
// How many test workers this machine can afford right now.
// The rule is conservative on purpose: a test run that pushes the machine into paging is slower than a smaller one, and
// it also drags down whatever else is running (artwork generation, a browser QA pass, the owner's editor).
//
// Measured on the owner's machine (16 threads, 15.8 GB, RTX 5070 8 GB), artwork generation running, on the current
// alpha suite (94 files / 881 tests, 2026-12-06, `node tools/dev/bench.js --workers=4,8,15`):
//   4 workers  162.9 s, peak private 1216 MB (304 MB/worker), paging peak  433 pages/s
//   8 workers  111.9 s, peak private 2019 MB (252 MB/worker), paging peak 2079 pages/s
//  15 workers  115.5 s, peak private 2941 MB (196 MB/worker), paging peak  159 pages/s
// Past 8 workers the suite gets slower while using another 900 MB, so 8 is the ceiling that buys anything. The same
// shape held on the earlier 79-file suite (4/8/15: 156.2/119.7/95.8 s). 384 MB per worker is the measured 4-worker
// tail plus a quarter; the reserve covers the OS, this tooling and a browser, while ComfyUI's own footprint is already
// excluded from "available" (it is in use, not free). An open ComfyUI no longer caps the run at 4: the 8-worker arm was
// measured with artwork running and stayed inside the same reserve. On this 16 GB laptop that gives 7 workers.
const { snapshot } = require("./probe");
const PER_WORKER_MB = 384, RESERVE_MB = 2048, ART_CAP = 8, PHONE_CAP = 2, MIN = 1, MAX = 15;
function chooseWorkers(snap, o = {}) {
  const threads = snap.threads || 8, mem = snap.mem || {};
  const measured = Number.isFinite(mem.availMB);
  const avail = measured ? mem.availMB : 0;
  const usedPct = Number.isFinite(mem.usedPct) ? mem.usedPct : 100 * (1 - avail / (mem.totalMB || 16384));
  const jobs = snap.jobs || [];
  // No measurement is not a measurement of plenty: a missing reading gets the safest answer, never a guess of 15.
  if (!measured) return { workers: MIN, art: jobs.some(j => j.kind === "comfy"), gpuBusy: !!o.gpuBusy, availMB: 0, usedPct, threads, reasons: [`no memory measurement available: floor of ${MIN} (a guess at free memory is not evidence)`] };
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
  // Local development sits on the flat part of the curve unless the caller explicitly asks for the whole machine.
  const p = chooseWorkers(snap, { art: process.argv.includes("--art"), gpuBusy: process.argv.includes("--gpu"), preferQuiet: !process.argv.includes("--full") });
  if (process.argv.includes("--json")) return console.log(JSON.stringify({ plan: p, snapshot: snap }, null, 1));
  console.log(`workers: ${p.workers}  (${p.threads} threads, ${p.availMB} MB free, ${p.usedPct}% used${p.art ? ", artwork running" : ""})`);
  for (const r of p.reasons) console.log("  - " + r);
  if (snap.gpu) console.log(`gpu: ${snap.gpu.name}, ${snap.gpu.usedMB}/${snap.gpu.totalMB} MB, ${snap.gpu.utilPct}% busy`);
  if (snap.ollama && snap.ollama.models.length) console.log(`ollama holds: ${snap.ollama.models.map(m => m.name + " (" + m.sizeGB + " GB)").join(", ")}`);
}
if (require.main === module) main();
module.exports = { chooseWorkers, PER_WORKER_MB, RESERVE_MB };
