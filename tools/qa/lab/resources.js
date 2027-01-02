"use strict";
// Resource governor: decide how many QA workers the machine can afford right now, and keep deciding while a run is going.
// Inputs are what a person would look at: CPU load, free RAM, and whether the GPU is busy (the owner generates portraits on the same PC;
// that job must never be starved). Everything is optional and local: nvidia-smi if it exists, the process list otherwise. No network, no installs.
const os = require("node:os"), cp = require("node:child_process");
const MB = 1024 * 1024, IS_WIN = process.platform === "win32";

function cpuSample() { return os.cpus().map(c => ({ idle: c.times.idle, total: Object.values(c.times).reduce((a, b) => a + b, 0) })); }
/** CPU busy fraction over `ms` (blocking wait kept short so a governor tick stays cheap) */
function cpuLoad(ms = 250) {
  const a = cpuSample();
  // Sleep rather than spin a CPU core and contaminate our own measurement.
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, Math.max(0, ms));
  const b = cpuSample(); let idle = 0, total = 0; for (let i = 0; i < a.length; i++) { idle += b[i].idle - a[i].idle; total += b[i].total - a[i].total; }
  return total > 0 ? +(1 - idle / total).toFixed(3) : 0;
}
function run(cmd, args, ms = 4000) { try { return cp.execFileSync(cmd, args, { encoding: "utf8", timeout: ms, stdio: ["ignore", "pipe", "ignore"], windowsHide: true }); } catch (e) { return null; } }
/** NVIDIA GPU state through nvidia-smi (ships with the driver); null when absent */
function gpu() {
  const q = run("nvidia-smi", ["--query-gpu=name,utilization.gpu,memory.used,memory.total", "--format=csv,noheader,nounits"]); if (!q) return null;
  const [name, util, used, total] = q.trim().split("\n")[0].split(",").map(s => s.trim());
  const apps = (run("nvidia-smi", ["--query-compute-apps=pid,process_name,used_memory", "--format=csv,noheader,nounits"]) || "").trim().split("\n").filter(Boolean).map(l => { const [pid, pn, mem] = l.split(",").map(s => s.trim()); return { pid: +pid, name: pn, mb: +mem }; });
  return { name, util: +util, usedMB: +used, totalMB: +total, apps };
}
/** is a portrait-generation job running? (python with the portrait tools on its command line, or any python using the GPU) */
function portraitJobs(g) {
  let lines = [];
  if (IS_WIN) { const o = run("powershell", ["-NoProfile", "-NonInteractive", "-Command", "Get-CimInstance Win32_Process -Filter \"Name like 'python%'\" | ForEach-Object { $_.ProcessId.ToString() + ' ' + $_.CommandLine }"], 6000); lines = (o || "").split("\n"); }
  else lines = (run("ps", ["-eo", "pid,args"]) || "").split("\n");
  lines = lines.filter(l => /^\s*\d+\s+"?[^\s"]*python[\w.]*"?(\s|$)/i.test(l)); // the executable itself must be python
  const hits = lines.filter(l => /portraits_ai|Federalis-Portrait-Factory\.py|Run-Portraits\.py|tools[\\/]gpu|gen\.py|finish2?\.py|build_lib|diffusers|comfy|stable|sdxl|flux/i.test(l)).map(l => l.trim().slice(0, 100));
  const onGpu = g ? g.apps.filter(a => /python|comfy|invoke|torch/i.test(a.name)) : [];
  return { running: hits.length > 0 || onGpu.length > 0, processes: hits.slice(0, 3), gpuApps: onGpu.map(a => a.name + " " + a.mb + "MB").slice(0, 3) };
}
function probe({ gpuToo = true } = {}) {
  const g = gpuToo ? gpu() : null, pj = gpuToo ? portraitJobs(g) : { running: false, processes: [], gpuApps: [] };
  return { at: Date.now(), cores: os.cpus().length, load: cpuLoad(), freeMB: Math.round(os.freemem() / MB), totalMB: Math.round(os.totalmem() / MB), gpu: g, portrait: pj, platform: process.platform };
}
/** how many workers fit now. perWorkerMB: typical RSS of one simulation worker (measured by `perf`, default 700; browser jobs need ~1000) */
function budget(p, { perWorkerMB = 700, reserveMB = 1500, max = 8, want, own = 0 } = {}) {
  const why = []; let n = Math.max(1, Math.min(max, p.cores - 1)); const base = n;
  // our own workers each keep about one core busy: only the rest of the load is "other work"
  const ext = Math.max(0, Math.min(1, (p.load * p.cores - own) / p.cores)), idleCores = Math.max(0, Math.floor(p.cores * (1 - ext)));
  if (ext > 0.35 && idleCores - 1 < n) { n = Math.max(1, idleCores - 1); why.push(`other programs use ${Math.round(ext * 100)}% of the CPU (${idleCores} cores idle)`); }
  p = { ...p, ext };
  const memFit = Math.max(0, Math.floor((p.freeMB - reserveMB) / perWorkerMB));
  // Free RAM already excludes the active workers; budget new workers separately.
  const totalFit = own + memFit;
  if (totalFit < n) { n = Math.max(0, totalFit); why.push(`only ${p.freeMB} MB RAM free (each worker needs about ${perWorkerMB} MB, ${reserveMB} MB stays free)`); }
  const gpuBusy = p.portrait.running || (p.gpu && p.gpu.util >= 25);
  if (gpuBusy) { const cap = Math.max(1, Math.min(n, Math.ceil(p.cores / 3))); if (cap < n) { n = cap; why.push(`portrait generation is using the GPU (${p.portrait.processes[0] || p.portrait.gpuApps[0] || "GPU " + (p.gpu && p.gpu.util) + "% busy"}); QA yields CPU to it`); } }
  if (want && want < n) { n = want; why.push(`limited to ${want} by request`); }
  const pause = memFit === 0; if (pause) why.push(`RAM cannot fit another worker while preserving ${reserveMB} MB reserve (${p.freeMB} MB free): pausing new jobs`);
  return { workers: n, base, pause, why, niceness: gpuBusy || p.load > 0.5 ? "low" : "normal" };
}
/** a governor for the pool: re-probes (cheaply) at most every `everyMs` and returns the current budget */
function governor(opts = {}) {
  let last = null, lastAt = 0, lastGpuAt = 0, gpuState = null; const every = opts.everyMs || 6000;
  return function govern(force, own) {
    const t = Date.now(); if (!force && last && t - lastAt < every) return last;
    const heavy = !gpuState || t - lastGpuAt > 20000; const p = probe({ gpuToo: heavy && opts.gpu !== false }); if (heavy && opts.gpu !== false) { gpuState = { gpu: p.gpu, portrait: p.portrait }; lastGpuAt = t; } else { p.gpu = gpuState && gpuState.gpu; p.portrait = gpuState ? gpuState.portrait : p.portrait; }
    lastAt = t; last = { ...budget(p, { ...opts, own: own || 0 }), probe: p }; return last;
  };
}
const describe = b => `workers ${b.workers}/${b.base} (${b.probe.cores} cores ${Math.round((b.probe.ext != null ? b.probe.ext : b.probe.load) * 100)}% busy elsewhere, ${b.probe.freeMB} MB free${b.probe.gpu ? `, GPU ${b.probe.gpu.util}% ${b.probe.gpu.usedMB}/${b.probe.gpu.totalMB} MB` : ", no NVIDIA GPU seen"}${b.probe.portrait.running ? ", portrait job running" : ""})${b.why.length ? " — " + b.why.join("; ") : ""}`;
module.exports = { probe, budget, governor, describe, cpuLoad, gpu, portraitJobs };
