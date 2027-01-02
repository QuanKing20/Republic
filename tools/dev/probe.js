"use strict";
// One snapshot of what this machine is doing right now: memory, CPU, GPU, and the jobs that matter to Federalis
// (test workers, ComfyUI, Ollama, headless browsers). Windows uses CIM through PowerShell; other platforms report
// what os/ps can give so the same tools keep working in CI.
const cp = require("child_process"), os = require("os");
const PS = "powershell.exe";
function run(cmd, args, timeout = 8000) {
  try { const r = cp.spawnSync(cmd, args, { encoding: "utf8", timeout, windowsHide: true }); return r.status === 0 ? (r.stdout || "") : ""; } catch (e) { return ""; }
}
function ps(script, timeout) {
  if (process.platform !== "win32") return "";
  return run(PS, ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-Command", script], timeout);
}
const WIN_MEM = `$m=Get-CimInstance Win32_PerfFormattedData_PerfOS_Memory;
$o=Get-CimInstance Win32_OperatingSystem;
"{0}|{1}|{2}|{3}|{4}" -f [int64]$m.CommittedBytes,[int64]$m.AvailableMBytes,[int64]$m.PagesPerSec,[int64]$m.PageFaultsPerSec,[int64]$o.TotalVisibleMemorySize`;
const WIN_PROCS = `Get-CimInstance Win32_Process | ForEach-Object { "{0}|{1}|{2}|{3}|{4}" -f $_.ProcessId,$_.ParentProcessId,$_.WorkingSetSize,$_.PageFileUsage,($_.Name -replace '\\|',' ') }`;
// Anything whose name or command line marks it as a Federalis-relevant job. Kept narrow on purpose: this is used to
// decide test concurrency and GPU ownership, not to inventory the machine.
const KINDS = [
  ["test", /node(\.exe)?\s+--test|node(\.exe)?\s+"?[^"]*node_modules[\\/](mocha|jest)/i],
  ["comfy", /comfyui|comfy/i],
  ["ollama", /ollama/i],
  ["browser", /(chrome|msedge|chromium)(\.exe)?.*--(headless|remote-debugging)/i],
  ["qa", /(audit-m16|playtest|perf-browser|qa\.js)/i],
];
function classify(name, cmd) {
  const line = (cmd || name || "");
  for (const [kind, re] of KINDS) if (re.test(line)) return kind;
  return null;
}
function snapshot() {
  const totalMB = Math.round(os.totalmem() / 2 ** 20);
  const snap = { at: new Date().toISOString(), threads: os.cpus().length, mem: { totalMB, availMB: null, commitMB: null, usedPct: null, pagesPerSec: null, pageFaultsPerSec: null }, jobs: [], gpu: null, ollama: null };
  if (process.platform === "win32") {
    const m = ps(WIN_MEM).trim().split("|");
    if (m.length >= 5) {
      const commit = +m[0] || 0, avail = +m[1] || 0;
      snap.mem = { totalMB, availMB: avail, commitMB: Math.round(commit / 2 ** 20), usedPct: Math.round((1 - avail / totalMB) * 1000) / 10, pagesPerSec: +m[2] || 0, pageFaultsPerSec: +m[3] || 0 };
    }
    const rows = ps(WIN_PROCS, 15000).trim().split(/\r?\n/).filter(Boolean);
    const procs = rows.map(r => { const [pid, ppid, ws, priv, name] = r.split("|"); return { pid: +pid, ppid: +ppid, wsMB: Math.round((+ws || 0) / 2 ** 20), privMB: Math.round((+priv || 0) / 2 ** 20), name: (name || "").trim() }; });
    // command lines are only needed for the handful of candidates, so they are fetched for those names alone
    const cmds = {};
    const named = procs.filter(p => /node|python|ollama|chrome|msedge|chromium|powershell/i.test(p.name));
    if (named.length) {
      const out = ps(`Get-CimInstance Win32_Process | Where-Object { $_.Name -match 'node|python|ollama|chrome|msedge|chromium' } | ForEach-Object { "{0}|{1}" -f $_.ProcessId,($_.CommandLine -replace '\\|',' ') }`, 15000);
      for (const line of out.trim().split(/\r?\n/)) { const i = line.indexOf("|"); if (i > 0) cmds[+line.slice(0, i)] = line.slice(i + 1); }
    }
    for (const p of procs) { const kind = classify(p.name, cmds[p.pid]); if (kind) snap.jobs.push({ kind, pid: p.pid, name: p.name, wsMB: p.wsMB, privMB: p.privMB }); }
  } else {
    const avail = (() => { try { return Math.round(require("fs").readFileSync("/proc/meminfo", "utf8").match(/MemAvailable:\s+(\d+)/)[1] / 1024); } catch (e) { return null; } })();
    snap.mem.availMB = avail; snap.mem.usedPct = avail == null ? null : Math.round((1 - avail / totalMB) * 1000) / 10;
    const out = run("ps", ["-eo", "pid=,rss=,comm=,args="]);
    for (const line of out.trim().split(/\r?\n/)) {
      const m = line.trim().match(/^(\d+)\s+(\d+)\s+(\S+)\s*(.*)$/); if (!m) continue;
      const kind = classify(m[3], m[4]); if (kind) snap.jobs.push({ kind, pid: +m[1], name: m[3], wsMB: Math.round(+m[2] / 1024), privMB: null });
    }
  }
  // GPU: only the model name, total and current use. No serials, no UUIDs.
  const g = run("nvidia-smi", ["--query-gpu=name,memory.total,memory.used,utilization.gpu", "--format=csv,noheader,nounits"], 6000).trim().split(/\r?\n/)[0];
  if (g) { const [name, total, used, util] = g.split(",").map(s => s.trim()); snap.gpu = { name, totalMB: +total, usedMB: +used, utilPct: +util }; }
  // Ollama's loaded models are the part that holds VRAM between jobs.
  snap.ollama = ollamaPs();
  return snap;
}
function ollamaPs() {
  const out = run("curl", ["-s", "--max-time", "2", "http://127.0.0.1:11434/api/ps"], 4000);
  if (!out) return null;
  try { const j = JSON.parse(out); return { models: (j.models || []).map(m => ({ name: m.name, sizeGB: Math.round((m.size || 0) / 2 ** 30 * 10) / 10, until: m.expires_at || null })) }; } catch (e) { return null; }
}
module.exports = { snapshot, ollamaPs, classify, run, ps };
