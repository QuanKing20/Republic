"use strict";
// GPU coordination between ComfyUI, Ollama, visual QA and artwork batches on one 8 GB card.
//   node tools/dev/gpu.js status                 what holds the card now
//   node tools/dev/gpu.js acquire --job=art --need=6 --ttl=1800 [--wait=600]
//   node tools/dev/gpu.js release [--unload]     hand the card back; --unload asks Ollama to let go of models
//   node tools/dev/gpu.js release-models         Ollama only: unload loaded models, keep the weights cached on disk
// A lease is advisory: it stops two Republic jobs from sharing the card. It never touches a process it did not start,
// and it refuses to take the card from a job that is genuinely using it.
const fs = require("fs"), path = require("path"), cp = require("child_process");
const { DIRS, ensure } = require("./paths");
const { snapshot, run } = require("./probe");
const LEASE = path.join(DIRS.locks, "gpu.json");
const alive = pid => { try { process.kill(pid, 0); return true } catch (e) { return e.code === "EPERM" } };
const now = () => Date.now();
function read() { try { return JSON.parse(fs.readFileSync(LEASE, "utf8")) } catch (e) { return null } }
function write(o) { ensure(); fs.writeFileSync(LEASE, JSON.stringify(o, null, 1)); }
function live(l) { return l && alive(l.pid) && (!l.expires || l.expires > now()); }
// External GPU users come from the driver, not from guesswork: every compute process shows up here with its memory.
// On this laptop nvidia-smi also lists every process with a graphics context (dwm, explorer, browsers). Only entries
// holding real memory are users of the card for our purposes; the rest are the desktop drawing itself.
function computeApps() {
  let out = run("nvidia-smi", ["--query-compute-apps=pid,process_name,used_gpu_memory", "--format=csv,noheader,nounits"], 6000).trim();
  if (!out) out = run("nvidia-smi", ["--query-compute-apps=pid,process_name,used_memory", "--format=csv,noheader,nounits"], 6000).trim();
  if (!out) return [];
  return out.split(/\r?\n/).filter(Boolean).map(l => {
    const parts = l.split(",").map(s => s.trim());
    const name = parts.slice(1, -1).join(", ") || parts[1] || "";
    const memMB = parseInt(parts[parts.length - 1], 10);
    return { pid: parseInt(parts[0], 10), name: name.replace(/^.*[\\/]/, ""), memMB: Number.isFinite(memMB) ? memMB : 0 };
  }).filter(a => a.pid > 0 && a.memMB >= 150);
}
function status() {
  const snap = snapshot(), lease = read(), apps = computeApps();
  const loaded = (snap.ollama && snap.ollama.models) || [];
  const comfy = snap.jobs.filter(j => j.kind === "comfy");
  return {
    gpu: snap.gpu, lease: live(lease) ? lease : null, staleLease: lease && !live(lease) ? lease : null,
    comfy: comfy.map(j => ({ pid: j.pid, name: j.name, wsMB: j.wsMB })), ollama: loaded, computeApps: apps,
    busy: !!(apps.length || comfy.length || loaded.length || (snap.gpu && snap.gpu.utilPct >= 40)),
  };
}
function acquire(o) {
  const waitMs = (o.wait || 0) * 1000, started = now();
  for (; ;) {
    const s = status();
    if (!s.busy && !s.lease) {
      const lease = { job: o.job || "job", pid: process.pid, needMB: o.need || null, since: new Date().toISOString(), expires: now() + (o.ttl || 1800) * 1000 };
      write(lease); return { ok: true, lease };
    }
    if (s.lease && s.lease.job === (o.job || "job")) return { ok: true, lease: s.lease, shared: true };
    if (now() - started >= waitMs) return { ok: false, status: s };
    cp.spawnSync(process.platform === "win32" ? "powershell.exe" : "sleep", process.platform === "win32" ? ["-NoProfile", "-Command", "Start-Sleep -Milliseconds 2000"] : ["2"], { windowsHide: true });
  }
}
function release(o) {
  const l = read();
  if (l && l.pid !== process.pid && alive(l.pid)) return { ok: false, held: l };
  try { fs.unlinkSync(LEASE) } catch (e) { }
  const unloaded = o.unload ? unloadModels() : null;
  return { ok: true, unloaded };
}
// Ollama keeps weights in memory between requests for as long as keep_alive says. Unloading frees the VRAM now; the
// model files stay on disk, so the next job reloads from cache instead of downloading anything.
function unloadModels() {
  const ps = (() => { const out = run("curl", ["-s", "--max-time", "2", "http://127.0.0.1:11434/api/ps"]); try { return JSON.parse(out).models || [] } catch (e) { return [] } })();
  const done = [];
  for (const m of ps) {
    const body = JSON.stringify({ model: m.name, keep_alive: 0, prompt: "" });
    const r = cp.spawnSync("curl", ["-s", "--max-time", "20", "-X", "POST", "-H", "Content-Type: application/json", "-d", body, "http://127.0.0.1:11434/api/generate"], { encoding: "utf8", windowsHide: true });
    done.push({ model: m.name, ok: r.status === 0 });
  }
  return done;
}
function main() {
  const args = process.argv.slice(2), cmd = args.find(a => !a.startsWith("--")) || "status";
  const opt = Object.fromEntries(args.filter(a => a.startsWith("--")).map(a => { const [k, v] = a.slice(2).split("="); return [k, v === undefined ? true : +v || true] }));
  if (cmd === "acquire") {
    const r = acquire(opt);
    if (!r.ok) { console.error("gpu busy: " + describe(r.status)); process.exit(1); }
    console.log(`gpu lease: ${r.lease.job} until ${new Date(r.lease.expires).toLocaleTimeString()}`); return;
  }
  if (cmd === "release") { const r = release(opt); if (!r.ok) { console.error("lease owned by pid " + r.held.pid); process.exit(1); } console.log("gpu lease released" + (r.unloaded ? `; unloaded ${r.unloaded.map(x => x.model).join(", ") || "none"}` : "")); return; }
  if (cmd === "release-models") { const u = unloadModels(); console.log(u.length ? "unloaded: " + u.map(x => x.model).join(", ") : "no models loaded"); return; }
  if (cmd === "sweep") { const s = status(); if (s.staleLease) { try { fs.unlinkSync(LEASE) } catch (e) { } console.log("removed a stale lease from pid " + s.staleLease.pid); } else console.log("no stale lease"); return; }
  const s = status();
  console.log(describe(s));
  if (s.computeApps.length) console.log("compute processes: " + s.computeApps.map(a => `${a.name} (pid ${a.pid}, ${a.memMB} MB)`).join(", "));
  if (s.ollama.length) console.log("ollama holding: " + s.ollama.map(m => `${m.name} ${m.sizeGB} GB`).join(", "));
}
function describe(s) {
  if (!s.gpu) return "no NVIDIA GPU reported (coordination still works via the lease)";
  const head = `${s.gpu.name}: ${s.gpu.usedMB}/${s.gpu.totalMB} MB, ${s.gpu.utilPct}% busy`;
  if (s.lease && s.lease.job) return `${head} — leased to "${s.lease.job}" (pid ${s.lease.pid})`;
  if (s.comfy.length) return `${head} — ComfyUI running (pid ${s.comfy[0].pid})`;
  if (s.ollama.length) return `${head} — Ollama holds ${s.ollama.map(m => m.name).join(", ")}`;
  return `${head} — free`;
}
if (require.main === module) main();
module.exports = { status, acquire, release, unloadModels, computeApps, describe };
