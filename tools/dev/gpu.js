"use strict";
// GPU coordination between ComfyUI, Ollama, visual QA and artwork batches on one 8 GB card.
//
//   node tools/dev/gpu.js status
//   node tools/dev/gpu.js run --job=art --ttl=3600 -- <command ...>     take the card for a command, then hand it back
//   node tools/dev/gpu.js acquire --job=qa --pid=<long-lived pid> --ttl=1200 [--wait=600]
//   node tools/dev/gpu.js release --pid=<same pid> [--unload]
//   node tools/dev/gpu.js release-models
//   node tools/dev/gpu.js sweep
//
// A lease is advisory: it stops two Federalis jobs from sharing the card. Ownership is a real, long-lived process id -
// a lease written by a one-shot CLI command would be stale the moment that command exits, so `acquire` refuses to run
// without one. The lease file is created exclusively (open with O_EXCL), so two jobs starting at once cannot both win.
// Nothing here kills a process it did not start, and nothing is taken from a card that is genuinely in use: a running
// ComfyUI whose queue cannot be read counts as in use, not as idle.
const fs = require("fs"), path = require("path"), cp = require("child_process");
const { DIRS, ensure, redact } = require("./paths");
const { snapshot, ollamaPs, run: sh } = require("./probe");

const LEASE = path.join(DIRS.locks, "gpu.json");
const COMFY_PORT = +process.env.FEDERALIS_COMFY_PORT || 8188;
const alive = pid => { try { process.kill(pid, 0); return true } catch (e) { return e.code === "EPERM" } };

function readLease() {
  let raw = null;
  try { raw = fs.readFileSync(LEASE, "utf8") } catch (e) { return null }
  try { const l = JSON.parse(raw); return Number.isFinite(l.pid) ? l : null } catch (e) { return null }
}
const leaseLive = l => !!l && alive(l.pid);

// ---- evidence -------------------------------------------------------------------------------------------------
// The driver's list on this laptop includes every process with a graphics context (dwm, explorer, browsers). Only
// entries holding real memory are users of the card; the desktop drawing itself is not.
function computeApps() {
  let out = sh("nvidia-smi", ["--query-compute-apps=pid,process_name,used_gpu_memory", "--format=csv,noheader,nounits"], 6000).trim();
  if (!out) out = sh("nvidia-smi", ["--query-compute-apps=pid,process_name,used_memory", "--format=csv,noheader,nounits"], 6000).trim();
  if (!out) return [];
  return out.split(/\r?\n/).filter(Boolean).map(l => {
    const parts = l.split(",").map(s => s.trim());
    const name = (parts.slice(1, -1).join(", ") || parts[1] || "").replace(/^.*[\\/]/, "");
    const memMB = parseInt(parts[parts.length - 1], 10);
    return { pid: parseInt(parts[0], 10), name, memMB: Number.isFinite(memMB) ? memMB : 0 };
  }).filter(a => a.pid > 0 && a.memMB >= 150);
}
// null means "could not ask", which is not the same as "nothing loaded": callers must fail closed on null.
function modelsNow() {
  const p = ollamaPs();
  return p && Array.isArray(p.models) ? p.models.map(m => m.name) : null;
}
// ComfyUI's own queue is the only honest answer to "is it working?". A reachable server with an empty queue is idle
// even while its process stays open; an unreachable one cannot be proven idle.
function comfyQueue(port = COMFY_PORT) {
  const out = sh("curl", ["-s", "--max-time", "2", `http://127.0.0.1:${port}/queue`], 4000);
  if (!out) return { reachable: false, running: 0, pending: 0 };
  try {
    const j = JSON.parse(out);
    if (!Array.isArray(j.queue_running) || !Array.isArray(j.queue_pending)) return { reachable: true, running: 0, pending: 0, unclear: true };
    return { reachable: true, running: j.queue_running.length, pending: j.queue_pending.length };
  } catch (e) { return { reachable: true, running: 0, pending: 0, unclear: true } }
}
function deps() {
  const snap = snapshot();
  return { gpu: snap.gpu, apps: computeApps(), models: modelsNow(), comfy: comfyQueue(), comfyProc: snap.jobs.filter(j => j.kind === "comfy").map(j => ({ pid: j.pid, name: j.name })) };
}
// Pure decision, so the rules can be tested without a GPU.
function evaluate(d) {
  if (d.apps && d.apps.length) return { busy: true, reason: "compute", detail: d.apps.map(a => `${a.name} ${a.memMB} MB`).join(", ") };
  if (d.models === null || d.models === undefined) return { busy: true, reason: "ollama-unknown", detail: "the Ollama model list could not be read" };
  if (d.models.length) return { busy: true, reason: "ollama", detail: d.models.join(", ") + " loaded" };
  if (d.comfy && d.comfy.reachable && ((d.comfy.running || 0) + (d.comfy.pending || 0) > 0)) return { busy: true, reason: "comfy-queue", detail: `${d.comfy.running} running, ${d.comfy.pending} pending` };
  if (d.comfy && d.comfy.unclear) return { busy: true, reason: "comfy-unknown", detail: "queue reply was unreadable" };
  if (d.comfy && !d.comfy.reachable && d.comfyProc && d.comfyProc.length) return { busy: true, reason: "comfy-unknown", detail: "ComfyUI is running but its queue is not readable" };
  if (d.gpu && d.gpu.utilPct >= 40) return { busy: true, reason: "util", detail: `${d.gpu.utilPct}% busy` };
  return { busy: false, reason: "free", detail: "" };
}
function status(d = deps()) {
  const lease = readLease();
  const e = evaluate(d);
  return { ...d, lease: leaseLive(lease) ? lease : null, staleLease: lease && !leaseLive(lease) ? lease : null, busy: e.busy || leaseLive(lease), reason: leaseLive(lease) ? "leased" : e.reason, detail: leaseLive(lease) ? `held by "${lease.job}" (pid ${lease.pid})` : e.detail };
}

// ---- lease ----------------------------------------------------------------------------------------------------
function writeLease(lease) {
  ensure();
  const fd = fs.openSync(LEASE, "wx"); // exclusive: the loser of a race gets EEXIST, never a shared card
  try { fs.writeFileSync(fd, JSON.stringify(lease, null, 1)); } finally { fs.closeSync(fd) }
}
function acquire(o = {}, d = deps()) {
  const lease = readLease();
  if (leaseLive(lease) && (lease.state === "releasing" || lease.state === "release-failed")) return { ok: false, reason: lease.state, held: lease };
  if (leaseLive(lease)) return { ok: false, reason: "leased", held: lease };
  if (lease) { try { fs.unlinkSync(LEASE) } catch (e) { } } // only reached for a dead owner's lease
  const e = evaluate(d);
  if (e.busy) return { ok: false, reason: e.reason, detail: e.detail, d };
  if (d.models === null || d.models === undefined) return { ok: false, reason: "ollama-unknown", detail: "cannot record which models were already resident" };
  const rec = { job: o.job, pid: o.pid, state: "held", since: new Date().toISOString(), expires: Date.now() + (o.ttl || 1800) * 1000, models: d.models };
  try { writeLease(rec) } catch (err) { return { ok: false, reason: err.code === "EEXIST" ? "leased" : "io", error: String(err.message) } }
  return { ok: true, lease: rec };
}
function waitThenAcquire(o, d0) {
  const waitMs = (o.wait || 0) * 1000, deadline = Date.now() + waitMs;
  for (; ;) {
    const r = acquire(o, d0);
    if (r.ok || Date.now() + 2000 > deadline) return r;
    cp.spawnSync(process.platform === "win32" ? "powershell.exe" : "sleep", process.platform === "win32" ? ["-NoProfile", "-Command", "Start-Sleep -Milliseconds 2000"] : ["2"], { windowsHide: true });
    d0 = deps();
  }
}
// Only models that appeared during our lease are ours to unload; a model already resident belongs to another job.
function unloadTargets(leaseModels, now) { return (now || []).filter(m => !(leaseModels || []).includes(m)); }
function release(o = {}) {
  const lease = readLease();
  if (!lease) return { ok: true, unloaded: [] };
  if (o.pid == null) return { ok: false, reason: "no-pid" };
  if (lease.pid !== o.pid) return { ok: false, reason: "foreign", held: lease };
  // The lease stays on disk, marked "releasing", until every step of the cleanup has succeeded. Deleting it first would
  // let the next job take the card while models are still being unloaded or a request is still in flight.
  const mark = state => { try { fs.writeFileSync(LEASE, JSON.stringify({ ...lease, state, expires: Date.now() + 120e3 }, null, 1)) } catch (e) { } };
  mark("releasing");
  const unloaded = [];
  if (o.unload) {
    const now = modelsNow();
    if (now === null) { mark("release-failed"); return { ok: false, reason: "ollama-unknown", unloaded }; }
    // Taking a model from the card is only safe when nothing else is using it: an uncoordinated job's model is not ours.
    const mine = computeApps().length ? [] : unloadTargets(lease.models || [], now);
    unloaded.push(...(mine.length ? unloadModels(mine) : []));
    if (unloaded.some(u => !u.ok)) { mark("release-failed"); return { ok: false, reason: "unload-failed", unloaded }; }
  }
  try { fs.unlinkSync(LEASE) } catch (e) { mark("release-failed"); return { ok: false, reason: "io", unloaded }; }
  return { ok: true, unloaded };
}
// Ollama keeps weights in memory for as long as keep_alive says. Unloading frees the VRAM now; the model files stay on
// disk, so the next job reloads from cache instead of downloading anything.
function unloadModels(names) {
  const done = [];
  for (const name of names) {
    const body = JSON.stringify({ model: name, keep_alive: 0, prompt: "" });
    const r = cp.spawnSync("curl", ["-s", "-o", "/dev/null", "-w", "%{http_code}", "--max-time", "20", "-X", "POST", "-H", "Content-Type: application/json", "-d", body, "http://127.0.0.1:11434/api/generate"], { encoding: "utf8", windowsHide: true });
    done.push({ model: name, ok: r.status === 0 && String(r.stdout).trim() === "200" });
  }
  return done;
}
function describe(s) {
  if (!s.gpu) return "no NVIDIA GPU reported (coordination still works via the lease)";
  const head = `${s.gpu.name}: ${s.gpu.usedMB}/${s.gpu.totalMB} MB, ${s.gpu.utilPct}% busy`;
  if (s.lease) return `${head} - leased to "${s.lease.job}" (pid ${s.lease.pid})`;
  if (s.reason === "free") return `${head} - free`;
  return `${head} - ${s.reason}${s.detail ? " (" + s.detail + ")" : ""}`;
}
function runLeased(o, argv) {
  const got = waitThenAcquire({ ...o, pid: process.pid });
  if (!got.ok) { console.error("gpu not taken: " + (got.detail || got.reason) + (got.held ? ` (held by "${got.held.job}", pid ${got.held.pid})` : "")); return 1; }
  try {
    const r = cp.spawnSync(argv[0], argv.slice(1), { stdio: "inherit", windowsHide: true });
    return r.status == null ? 1 : r.status;
  } finally {
    const rel = release({ pid: process.pid, unload: true });
    const freed = (rel.unloaded || []).map(u => u.model).join(", ");
    console.log(redact(`gpu lease released${freed ? "; unloaded " + freed + " (weights stay cached on disk)" : ""}`));
  }
}

// ---- CLI ------------------------------------------------------------------------------------------------------
function args() {
  const raw = {}, rest = [];
  const a = process.argv.slice(2);
  for (let i = 0; i < a.length; i++) {
    if (a[i] === "--") { rest.push(...a.slice(i + 1)); break; }
    if (a[i].startsWith("--")) { const [k, v] = a[i].slice(2).split("="); raw[k] = v === undefined ? true : v; }
    else if (!raw._cmd) raw._cmd = a[i];
  }
  return { raw, rest };
}
const intArg = (v, name, lo, hi, dflt) => {
  if (v === undefined || v === true) return dflt;
  const n = Number(v);
  if (!Number.isFinite(n) || n < lo || n > hi) { console.error(`--${name} must be a number between ${lo} and ${hi}`); process.exit(2); }
  return Math.round(n);
};
function main() {
  const { raw, rest } = args(), cmd = raw._cmd || "status";
  const job = typeof raw.job === "string" && raw.job.trim() ? raw.job.trim() : null;
  const ttl = intArg(raw.ttl, "ttl", 30, 86400, 1800);
  const pid = raw.pid === undefined ? null : intArg(raw.pid, "pid", 2, 2 ** 31, null);
  if (cmd === "run") {
    if (!job) { console.error("run needs --job=<name>"); process.exit(2); }
    if (!rest.length) { console.error("usage: gpu.js run --job=art --ttl=3600 -- <command ...>"); process.exit(2); }
    process.exit(runLeased({ job, ttl, wait: intArg(raw.wait, "wait", 0, 7200, 0) }, rest));
  }
  if (cmd === "acquire") {
    if (!job) { console.error("acquire needs --job=<name>"); process.exit(2); }
    if (pid == null || !alive(pid)) {
      console.error("acquire needs --pid=<a running process that will hold the card>. A one-shot command's own pid dies with it and would leave a stale lease; use `gpu.js run -- <command>` instead.");
      process.exit(2);
    }
    const r = waitThenAcquire({ job, pid, ttl, wait: intArg(raw.wait, "wait", 0, 7200, 0) });
    if (!r.ok) { console.error(`gpu not taken: ${r.detail || r.reason}${r.held ? ` (held by "${r.held.job}", pid ${r.held.pid})` : ""}`); process.exit(1); }
    console.log(`gpu lease: ${r.lease.job} (pid ${r.lease.pid}) until ${new Date(r.lease.expires).toLocaleTimeString()}`); return;
  }
  if (cmd === "release") {
    if (pid == null) { console.error("release needs --pid=<the pid that owns the lease>"); process.exit(2); }
    const r = release({ pid, unload: !!raw.unload });
    if (!r.ok) { console.error(r.reason === "foreign" ? `lease belongs to pid ${r.held.pid} ("${r.held.job}"); not releasing another job's card` : "nothing to release"); process.exit(1); }
    console.log("gpu lease released" + ((r.unloaded || []).length ? "; unloaded " + r.unloaded.map(u => u.model).join(", ") : "")); return;
  }
  if (cmd === "release-models") {
    const m = modelsNow();
    const u = m.length ? unloadModels(m) : [];
    console.log(u.length ? "unloaded: " + u.map(x => x.model).join(", ") : "no models loaded"); return;
  }
  if (cmd === "sweep") {
    const l = readLease();
    if (l && !leaseLive(l)) { try { fs.renameSync(LEASE, LEASE + ".sweep." + process.pid); try { fs.unlinkSync(LEASE + ".sweep." + process.pid) } catch (e) { } console.log(`removed a stale lease from pid ${l.pid}`); } catch (e) { console.log("sweep found nothing to remove (taken already)"); } }
    else console.log(l ? `lease is live (pid ${l.pid})` : "no lease");
    return;
  }
  if (cmd !== "status") { console.error("usage: gpu.js status|run|acquire|release|release-models|sweep"); process.exit(2); }
  const s = status();
  console.log(describe(s));
  if (s.apps && s.apps.length) console.log("compute processes: " + s.apps.map(a => `${a.name} (pid ${a.pid}, ${a.memMB} MB)`).join(", "));
  if (s.models && s.models.length) console.log("ollama holding: " + s.models.join(", "));
  if (s.comfyProc && s.comfyProc.length) console.log("comfyui: " + (s.comfy.reachable ? `${s.comfy.running} running, ${s.comfy.pending} pending` : "running, queue not readable"));
}
if (require.main === module) main();
module.exports = { status, evaluate, acquire, release, unloadModels, unloadTargets, computeApps, modelsNow, comfyQueue, describe, readLease, leaseLive, deps };
