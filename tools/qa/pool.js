"use strict";
// Small process pool: N workers, per-job timeout, failures isolated and reported as results (never thrown).
const cp = require("node:child_process"), path = require("node:path"), os = require("node:os");
function runPool(jobs, { jobs: n = Math.max(1, Math.min(8, os.cpus().length - 1)), timeoutMs = 600000, onDone } = {}) {
  return new Promise(resolve => {
    const results = new Array(jobs.length); let next = 0, active = 0, done = 0;
    if (!jobs.length) return resolve(results);
    const launch = () => {
      while (active < n && next < jobs.length) {
        const i = next++, job = jobs[i]; active++;
        const child = cp.fork(path.join(__dirname, "worker.js"), [], { stdio: ["ignore", "ignore", "pipe", "ipc"], execArgv: ["--max-old-space-size=3072"] });
        let err = "", fin = false, t0 = Date.now();
        child.stderr.on("data", d => { err += d; if (err.length > 8000) err = err.slice(-8000); });
        const end = r => { if (fin) return; fin = true; clearTimeout(timer); active--; done++; results[i] = { ...r, job, wall: Date.now() - t0 }; if (onDone) onDone(results[i], done, jobs.length); try { child.kill(); } catch (e) { } launch(); if (done === jobs.length) resolve(results); };
        const timer = setTimeout(() => end({ ok: false, error: `timed out after ${Math.round(timeoutMs / 1000)}s (possible infinite loop)` }), timeoutMs);
        child.on("message", m => end(m));
        child.on("exit", (code, sig) => end({ ok: false, error: `worker exited early (code ${code}, signal ${sig}) ${err.slice(-600)}` }));
        child.on("error", e => end({ ok: false, error: String(e) }));
        child.send(job);
      }
    };
    launch();
  });
}
module.exports = { runPool };
