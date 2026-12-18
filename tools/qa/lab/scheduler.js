"use strict";
// Dev-work scheduler on top of the existing resource governor (resources.js). It coordinates four kinds of local work
// that compete for the same PC — regression tests, browser automation, a local Ollama model and ComfyUI image
// generation — with the owner's portrait jobs still taking priority through the governor.
//
// Properties, in the order they matter:
//  1. Safe: a GPU image job runs alone; browser automation never runs two at once; a paused governor dispatches nothing.
//  2. Recoverable: a journal is written atomically after every job, so a crash or a closed terminal loses at most the
//     job that was running; the next start re-queues interrupted work once, not forever.
//  3. No duplicate work: a finished key is skipped (cached), and the same key submitted twice while pending shares one run.
//  4. Adaptive: per-class concurrency rises while jobs finish quickly and falls on failure or when the governor reports
//     less room. Concurrency never exceeds the governor's worker budget.
const fs = require("node:fs"), path = require("node:path"), cp = require("node:child_process"), crypto = require("node:crypto");
const resources = require("./resources");

const PROFILES = {
  test: { memMB: 700, cores: 1, gpu: false, max: 8 },
  browser: { memMB: 1100, cores: 2, gpu: "shared", max: 1 },
  ollama: { memMB: 2500, cores: 2, gpu: "shared", max: 1 },
  comfyui: { memMB: 4000, cores: 2, gpu: "exclusive", max: 1 },
};
const CLASSES = Object.keys(PROFILES);

function keyOf(job) { return String(job.key || job.id); }
function inputHash(job) { return crypto.createHash("sha1").update(JSON.stringify({ cmd: job.cmd, args: job.args, http: job.http, input: job.input })).digest("hex").slice(0, 12); }

function readJournal(file) {
  if (!fs.existsSync(file)) return { version: 1, entries: {} };
  try {
    const j = JSON.parse(fs.readFileSync(file, "utf8"));
    if (!j || j.version !== 1 || typeof j.entries !== "object") throw new Error("bad journal shape");
    return j;
  } catch (e) {
    // A corrupt journal must not stop the queue: keep the broken file next to it for inspection and start clean.
    try { fs.renameSync(file, file + ".corrupt-" + Date.now()); } catch (_) {}
    return { version: 1, entries: {}, recoveredFrom: "corrupt journal set aside" };
  }
}
function writeJournal(file, journal) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = file + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(journal, null, 1) + "\n");
  fs.renameSync(tmp, file);
}

// Runs a command; resolves with the result object, never throws for a non-zero exit.
function execRunner(job, { timeoutMs = 600000, cwd } = {}) {
  return new Promise(resolve => {
    if (!job.cmd) return resolve({ ok: false, error: "no command", code: "NO_COMMAND" });
    const t0 = Date.now();
    // A shell is used only when the caller asks for one (npm/npx on Windows). Passing args through a shell would break a
    // quoted path such as C:\Program Files\nodejs\node.exe.
    const child = cp.spawn(job.cmd, job.args || [], { cwd: job.cwd || cwd, shell: !!job.shell, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
    let out = "", err = "", done = false;
    const fin = r => { if (done) return; done = true; clearTimeout(timer); resolve({ ...r, ms: Date.now() - t0, stdout: out.slice(-4000), stderr: err.slice(-4000) }); };
    const timer = setTimeout(() => { try { child.kill(); } catch (_) {} fin({ ok: false, error: `timed out after ${Math.round(timeoutMs / 1000)}s` }); }, timeoutMs);
    child.stdout.on("data", d => out += d);
    child.stderr.on("data", d => err += d);
    child.on("error", e => fin({ ok: false, error: String(e) }));
    child.on("close", code => fin({ ok: code === 0, code }));
  });
}

// Local-service work (Ollama, ComfyUI) is a request to a service the owner starts; the scheduler never starts or installs
// a service. A missing service is a clear, non-retried failure, not a crash.
async function httpRunner(job) {
  const h = job.http || {};
  const url = h.url || job.url;
  if (!url) return { ok: false, error: "no url" };
  const t0 = Date.now(), ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), h.timeoutMs || 10000);
  try {
    const res = await fetch(url, { method: h.method || "GET", headers: h.headers, body: h.body, signal: ctrl.signal });
    const text = await res.text();
    return { ok: res.ok, status: res.status, body: text.slice(0, 4000), ms: Date.now() - t0 };
  } catch (e) {
    const why = e && e.name === "AbortError" ? "service did not answer in time" : /fetch failed|ECONNREFUSED/i.test(String(e && e.message)) ? "service is not running" : String(e && e.message || e);
    return { ok: false, error: why, ms: Date.now() - t0 };
  } finally { clearTimeout(timer); }
}

class Scheduler {
  // opts: journal (file), gov (function like resources.governor), runner (async job => result), now, concurrency overrides,
  // maxAttempts (default 2), probe (function returning a probe record; used when no governor is given).
  constructor(opts = {}) {
    this.journalFile = opts.journal || path.join(process.cwd(), ".qa-cache", "scheduler-journal.json");
    this.journal = readJournal(this.journalFile);
    this.gov = opts.gov || null;
    this.runner = opts.runner || (job => job.http || job.url ? httpRunner(job) : execRunner(job, { cwd: opts.cwd }));
    this.now = opts.now || Date.now;
    this.maxAttempts = opts.maxAttempts || 2;
    this.base = { test: 4, browser: 1, ollama: 1, comfyui: 1, ...(opts.concurrency || {}) };
    this.cap = { ...this.base };
    this.jobs = [], this.active = [], this.results = new Map(), this.duplicates = 0, this.skipped = 0, this.interrupted = 0;
    this.durations = {}, this.failures = { test: 0, browser: 0, ollama: 0, comfyui: 0 }, this.runningKeys = new Set();
    // Interrupted work from a previous process is queued again once; a second interruption is reported as failed.
    for (const [key, e] of Object.entries(this.journal.entries)) {
      if (e.status === "running") {
        this.interrupted++;
        if ((e.attempts || 1) < this.maxAttempts) { e.status = "interrupted"; e.attempts = (e.attempts || 1) + 1; }
        else { e.status = "failed"; e.error = "interrupted twice; not retried automatically"; }
      }
    }
    writeJournal(this.journalFile, this.journal);
  }

  add(job) {
    if (!job || !job.id) throw new Error("a job needs an id");
    const kind = job.class || job.kind || "test";
    if (!PROFILES[kind]) throw new Error(`unknown job class: ${kind}`);
    const key = keyOf(job), hash = inputHash(job), j = { ...job, class: kind, key, hash };
    const done = this.journal.entries[key];
    if (done && done.status === "done" && done.hash === hash) { this.skipped++; return { key, cached: true, result: done.result }; }
    // Work that was interrupted twice needs a person (or an explicit retry); it is not started again automatically.
    if (done && done.status === "failed" && (done.attempts || 0) >= this.maxAttempts && !job.retry) return { key, blocked: true, reason: done.error || "interrupted twice" };
    const twin = this.jobs.find(x => x.key === key && x.hash === hash);
    if (twin) { this.duplicates++; twin.waiters++; return { key, duplicate: true }; }
    if (this.runningKeys.has(key + "|" + hash)) { this.duplicates++; return { key, duplicate: true }; }
    j.waiters = 1; j.attempts = done && done.status === "interrupted" ? done.attempts : 0; j.seq = this.jobs.length;
    this.jobs.push(j);
    return { key, queued: true };
  }

  // How many jobs of a class may run now. The governor (real machine state) is the outer bound; the observed failure
  // rate and duration of that class move the class cap between 1 and its base value.
  capacity(state) {
    const budget = state && state.pause ? 0 : Math.max(0, state ? state.workers : Infinity);
    let left = budget;
    const cap = {};
    for (const k of CLASSES) {
      const f = this.failures[k] >= 3 ? 0.25 : this.failures[k] ? 0.5 : 1;
      cap[k] = Math.max(1, Math.min(this.base[k], PROFILES[k].max, Math.floor(this.cap[k] * f) || 1));
    }
    const act = k => this.active.filter(a => a.class === k).length;
    // One GPU image job at a time, alone; local model work yields while an image job waits or runs.
    const comfyActive = act("comfyui") > 0, comfyQueued = this.jobs.some(j => j.class === "comfyui");
    const out = {};
    for (const k of CLASSES) {
      let n = Math.min(cap[k] - act(k), left);
      if (k === "comfyui") n = comfyQueued && this.active.length === 0 ? Math.min(1, left) : 0;
      // An image job is exclusive and never starved: while one waits or runs, no other class starts.
      if (k !== "comfyui" && (comfyActive || comfyQueued)) n = 0;
      out[k] = Math.max(0, n);
      left -= Math.max(0, n);
    }
    if (comfyActive) for (const k of CLASSES) out[k] = 0;
    out._budget = budget;
    return out;
  }

  // Record a finished job and let the class cap follow reality: faster, successful work earns more room; failures and
  // slow work lose it. Bounded by the base value, so it cannot grow without limit.
  observe(job, result) {
    if (result.ok) { this.failures[job.class] = Math.max(0, this.failures[job.class] - 1); }
    else { this.failures[job.class]++; }
    const d = result.ms || 0, prev = this.durations[job.class];
    this.durations[job.class] = prev == null ? d : prev * 0.7 + d * 0.3;
    if (!result.ok) this.cap[job.class] = 1;
    else {
      const quick = this.durations[job.class] < 3000;
      this.cap[job.class] = Math.max(1, Math.min(this.base[job.class], (quick ? this.cap[job.class] + 0.25 : this.cap[job.class]) - (this.durations[job.class] > 60000 ? 0.5 : 0)));
    }
  }

  pick(k) {
    let best = -1, bestP = -Infinity, bestSeq = Infinity;
    this.jobs.forEach((j, i) => {
      if (j.class !== k) return;
      const p = j.priority || 0;
      if (p > bestP || (p === bestP && j.seq < bestSeq)) { bestP = p; bestSeq = j.seq; best = i; }
    });
    return best;
  }

  async run() {
    let pausedSince = 0;
    while (this.jobs.length || this.active.length) {
      const state = this.gov ? this.gov(false, this.active.length) : { workers: this.base.test, pause: false };
      if (state && state.pause) {
        // A pause is not a cancellation: wait briefly, then report what is left instead of spinning.
        pausedSince = pausedSince || Date.now();
        await new Promise(r => setTimeout(r, 50));
        if (Date.now() - pausedSince > (state.waitMs || 3000)) break;
        continue;
      }
      pausedSince = 0;
      const room = this.capacity(state);
      let launched = false;
      for (const k of CLASSES) {
        while (room[k] > 0) {
          const idx = this.pick(k);
          if (idx < 0) break;
          const job = this.jobs.splice(idx, 1)[0];
          this.launch(job);
          room[k]--; launched = true;
          if (k === "comfyui") break;
        }
        if (k === "comfyui" && this.active.some(a => a.class === "comfyui")) break;
      }
      if (launched) continue;
      if (!this.active.length) {
        // Nothing can start now (for example a paused budget for good). Report the rest as deferred, never silently lost.
        for (const job of this.jobs.splice(0)) this.finish(job, { ok: false, deferred: true, error: "no resource budget available" });
        break;
      }
      await this.next();
    }
    // Whatever the reason for stopping (a budget that stayed paused), the rest is reported as deferred, never dropped.
    for (const job of this.jobs.splice(0)) this.finish(job, { ok: false, deferred: true, error: "resource budget remained paused" });
    const results = [...this.results.values()];
    return { results, skipped: this.skipped, duplicates: this.duplicates, interrupted: this.interrupted };
  }

  next() { return new Promise(resolve => { const done = () => resolve(); for (const a of this.active) a.promise.then(done, done); }); }

  launch(job) {
    const t0 = this.now();
    const entry = { key: job.key, hash: job.hash, class: job.class, status: "running", attempts: (job.attempts || 0) + 1, at: new Date().toISOString() };
    this.journal.entries[job.key] = entry; writeJournal(this.journalFile, this.journal);
    const rec = { class: job.class };
    const rk = job.key + "|" + job.hash; this.runningKeys.add(rk);
    const promise = Promise.resolve().then(() => this.runner(job)).then(result => ({ ok: !!result.ok, ...result }), e => ({ ok: false, error: String(e && e.message || e) }))
      .then(result => { rec.ms = this.now() - t0; this.active.splice(this.active.indexOf(rec), 1); this.runningKeys.delete(rk); this.observe(job, { ...result, ms: rec.ms }); this.finish(job, result); });
    rec.promise = promise;
    this.active.push(rec);
  }

  finish(job, result) {
    const list = this.results.get(job.key) || { key: job.key, class: job.class, result, waiters: job.waiters || 1 };
    this.results.set(job.key, list);
    const entry = { key: job.key, hash: job.hash, class: job.class, status: result.ok ? "done" : result.deferred ? "pending" : "failed", attempts: (job.attempts || 0) + 1, at: new Date().toISOString(), result: result.ok ? { ok: true, ms: result.ms || null, summary: String(result.summary || result.stdout || "").slice(0, 200) } : { ok: false, ms: result.ms || null, error: String(result.error || "").slice(0, 200) } };
    this.journal.entries[job.key] = entry; writeJournal(this.journalFile, this.journal);
  }

  status() { return { pending: this.jobs.length, running: this.active.length, skipped: this.skipped, duplicates: this.duplicates, interrupted: this.interrupted, cap: { ...this.cap }, failures: { ...this.failures } }; }
}

module.exports = { Scheduler, PROFILES, CLASSES, execRunner, httpRunner, readJournal, writeJournal, keyOf, inputHash, resources };
