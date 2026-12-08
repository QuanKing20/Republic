"use strict";
// Process pool: N workers, per-job timeout, failures isolated and reported as results (never thrown).
// N may be a number or a function returning {workers, pause, why} (see lab/resources.js): it is re-read before every dispatch, so a run backs off
// while the owner generates portraits or the RAM runs low, and speeds up again afterwards. Finished jobs are saved to a JobStore when one is given
// (resume after a crash), and workers run at below-normal priority so the PC stays usable.
const cp = require("node:child_process"), path = require("node:path"), os = require("node:os");
function runPool(jobs, { jobs: n = Math.max(1, Math.min(8, os.cpus().length - 1)), timeoutMs = 600000, pauseTimeoutMs = 300000, onDone, store, resume, onGovern, lowPriority = true, execArgv } = {}) {
  return new Promise(resolve => {
    const results = new Array(jobs.length); let next = 0, active = 0, done = 0, lastW = -1, pausedSince = 0, timer = null;
    if (!jobs.length) return resolve(results);
    const target = () => {
      if (typeof n !== "function") return { workers: n, pause: false };
      const b = n(false, active); if (onGovern && b.workers !== lastW) { lastW = b.workers; onGovern(b); } return b;
    };
    const finish = (i, r, dispatch = true) => { results[i] = r; done++; if (onDone) onDone(r, done, jobs.length); if (done === jobs.length) { clearInterval(timer); resolve(results); } else if(dispatch) launch(); };
    const launch = () => {
      const b = target();
      if (b.pause || b.workers < 1) {
        if (active > 0) return;
        pausedSince = pausedSince || Date.now();
        if (Date.now() - pausedSince < pauseTimeoutMs) return;
        // Never override the governor after a timeout. Keep successful cached work
        // and report undispatched jobs as deferred; a later run can resume safely.
        while (next < jobs.length) {
          const i=next++,job=jobs[i],hit=resume&&store?store.get(job):null;
          finish(i,hit?{ok:true,job,res:hit.res,ms:hit.ms,wall:0,resumed:true}:{ok:false,job,deferred:true,wall:0,error:"Resource budget remained paused; retry when RAM is available"},false);
        }
        return;
      }
      pausedSince = 0;
      while (active < b.workers && next < jobs.length) {
        const i = next++, job = jobs[i];
        if (resume && store) { const hit = store.get(job); if (hit) { finish(i, { ok: true, job, res: hit.res, ms: hit.ms, wall: 0, resumed: true }, false); if (next >= jobs.length) return; continue; } }
        active++;
        const child = cp.fork(path.join(__dirname, "worker.js"), [], { stdio: ["ignore", "ignore", "pipe", "ipc"], execArgv: execArgv || ["--max-old-space-size=3072"] });
        if (lowPriority) { try { os.setPriority(child.pid, os.constants.priority.PRIORITY_BELOW_NORMAL); } catch (e) { } }
        let err = "", fin = false, t0 = Date.now();
        child.stderr.on("data", d => { err += d; if (err.length > 8000) err = err.slice(-8000); });
        const end = r => { if (fin) return; fin = true; clearTimeout(tm); active--; const full = { ...r, job, wall: Date.now() - t0 }; if (store) { try { store.put(job, full); } catch (e) { } } try { child.kill(); } catch (e) { } finish(i, full); };
        const tm = setTimeout(() => end({ ok: false, error: `timed out after ${Math.round(timeoutMs / 1000)}s (possible infinite loop)` }), timeoutMs);
        child.on("message", m => end(m));
        child.on("exit", (code, sig) => end({ ok: false, error: `worker exited early (code ${code}, signal ${sig}) ${err.slice(-600)}` }));
        child.on("error", e => end({ ok: false, error: String(e) }));
        child.send(job);
      }
    };
    if (typeof n === "function") timer = setInterval(launch, 3000);
    launch();
  });
}
module.exports = { runPool };
