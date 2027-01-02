"use strict";
// The development tooling makes decisions about this machine, so its rules are tested with synthetic machines and a
// throwaway git repository. Nothing here touches the real GPU, the real lock files or the project's own git state:
// FEDERALIS_RESOURCES is redirected to a temporary folder before the modules are loaded.
const fs = require("fs"), os = require("os"), path = require("path"), cp = require("child_process");
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "federalis-devtools-"));
process.env.FEDERALIS_RESOURCES = TMP;

const { test } = require("node:test"), assert = require("node:assert");
const { chooseWorkers, PER_WORKER_MB, RESERVE_MB } = require("../tools/dev/plan");
const { redact, ROOT, BASE, DIRS } = require("../tools/dev/paths");
const guard = require("../tools/dev/guard");
const gpu = require("../tools/dev/gpu");
fs.mkdirSync(DIRS.locks, { recursive: true });

const snap = (o = {}) => ({ threads: o.threads || 16, mem: { totalMB: o.totalMB || 15805, availMB: o.availMB == null ? 8000 : o.availMB, usedPct: o.usedPct == null ? 49 : o.usedPct }, jobs: o.jobs || [], gpu: o.gpu || null });

// ---- worker planning -------------------------------------------------------------------------------------------
test("a quiet machine with plenty of memory uses up to threads-1 workers, never more", () => {
  const p = chooseWorkers(snap({ availMB: 20000, usedPct: 20 }));
  assert.equal(p.workers, 15);
  assert.ok(p.reasons.some(r => /capped at 15/.test(r)));
});

test("memory is the first limit: free memory minus the reserve, divided by the per-worker figure", () => {
  const avail = RESERVE_MB + PER_WORKER_MB * 3 + 50;
  const p = chooseWorkers(snap({ availMB: avail, usedPct: 60 }));
  assert.equal(p.workers, 3);
  assert.match(p.reasons[0], new RegExp(`${RESERVE_MB} MB reserve`));
});

test("artwork generation caps the suite at 8 workers even with 20 GB free", () => {
  // Measured 2026-12-06 on the alpha suite: 8 workers with artwork running finished in 111.9 s against 162.9 s at 4,
  // with a 2019 MB private peak. The cap exists to leave RAM for the artwork server, not to force a quarter-speed run.
  const p = chooseWorkers(snap({ availMB: 20000, usedPct: 10, jobs: [{ kind: "comfy", pid: 1 }] }));
  assert.equal(p.workers, 8);
  assert.equal(p.art, true);
  assert.ok(p.reasons.some(r => /artwork generation is running/.test(r)));
});

test("the art cap is not applied to a machine that can only afford fewer anyway", () => {
  const p = chooseWorkers(snap({ availMB: RESERVE_MB + PER_WORKER_MB * 2, usedPct: 70, jobs: [{ kind: "comfy", pid: 1 }] }));
  assert.equal(p.workers, 2);
});

test("92% memory use caps at 2, 96% forces a serial run, and the floor is 1", () => {
  assert.equal(chooseWorkers(snap({ availMB: 8000, usedPct: 92 })).workers, 2);
  assert.equal(chooseWorkers(snap({ availMB: 8000, usedPct: 96 })).workers, 1);
  assert.equal(chooseWorkers(snap({ availMB: 300, usedPct: 98 })).workers, 1);
  assert.equal(chooseWorkers(snap({ availMB: 0, usedPct: 100 })).workers, 1);
});

test("a missing measurement falls back to an estimate instead of guessing 15 workers", () => {
  const p = chooseWorkers({ threads: 8, mem: { totalMB: 8192 }, jobs: [] });
  assert.equal(p.workers, 1);
  assert.ok(p.reasons.some(r => /floor of 1/.test(r)));
});

// ---- fingerprint -----------------------------------------------------------------------------------------------
function tempRepo() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "federalis-fp-"));
  const git = (...a) => cp.execFileSync("git", a, { cwd: dir, encoding: "utf8", windowsHide: true });
  git("init", "-q"); git("config", "user.email", "t@example.com"); git("config", "user.name", "t");
  fs.writeFileSync(path.join(dir, "a.js"), "one\n"); fs.writeFileSync(path.join(dir, "b.js"), "two\n");
  git("add", "-A"); git("commit", "-qm", "init");
  return { dir, git };
}
test("fingerprint changes when a dirty file is edited again, even though git status does not", () => {
  const { dir } = tempRepo();
  const f = path.join(dir, "a.js");
  fs.writeFileSync(f, "edit one\n");
  const first = guard.fingerprint(["--test"], dir);
  fs.writeFileSync(f, "edit two that is longer\n");                 // same status: " M a.js"
  const second = guard.fingerprint(["--test"], dir);
  assert.notEqual(first, second, "two different edits to the same file must not share a cached pass");
  fs.writeFileSync(f, "edit one\n");
  assert.equal(guard.fingerprint(["--test"], dir), first, "the same content hashes to the same fingerprint");
});

test("fingerprint covers untracked files and the command, and is null outside a repository", () => {
  const { dir } = tempRepo();
  const base = guard.fingerprint(["--test"], dir);
  const extra = path.join(dir, "new.test.js");
  fs.writeFileSync(extra, "test('x', () => {})\n");
  const withNew = guard.fingerprint(["--test"], dir);
  assert.notEqual(base, withNew, "an untracked new test file changes what would run");
  fs.writeFileSync(extra, "test('y', () => {})\n");
  assert.notEqual(withNew, guard.fingerprint(["--test"], dir), "the content of an untracked file counts");
  assert.notEqual(withNew, guard.fingerprint(["--test", "--suite=quick"], dir), "a different selection counts");
  const notRepo = fs.mkdtempSync(path.join(os.tmpdir(), "federalis-norepo-"));
  assert.equal(guard.fingerprint(["--test"], notRepo), null, "outside git nothing may be cached");
});

// ---- lock recovery ---------------------------------------------------------------------------------------------
const lockFile = label => guard.lockPath(label);
const writeLock = (label, obj) => fs.writeFileSync(lockFile(label), typeof obj === "string" ? obj : JSON.stringify(obj));

test("a malformed lock fails closed within the deadline instead of spinning", () => {
  const label = "malformed-test";
  writeLock(label, "{not json");
  const t0 = Date.now();
  const r = guard.acquire(label, { waitMs: 300, pollMs: 100 });
  assert.equal(r.ok, false);
  assert.equal(r.reason, "malformed");
  assert.ok(Date.now() - t0 < 5000, "must return promptly");
  assert.equal(fs.readFileSync(lockFile(label), "utf8"), "{not json", "an unreadable lock is never deleted");
  fs.unlinkSync(lockFile(label));
});

test("a live owner past its expiry keeps the lock; a dead owner's lock is reclaimed", () => {
  const label = "expired-test";
  writeLock(label, { label, pid: process.ppid, started: "2020-01-01T00:00:00Z", expires: 1 });
  const r = guard.acquire(label, { waitMs: 100, pollMs: 50 });
  assert.equal(r.ok, false);
  assert.equal(r.reason, "expired-live");
  assert.ok(fs.existsSync(lockFile(label)), "a live lock is never stolen");
  fs.unlinkSync(lockFile(label));
  writeLock(label, { label, pid: 2 ** 30 + 7, started: "2020-01-01T00:00:00Z", expires: Date.now() + 1000 });
  const got = guard.acquire(label, { waitMs: 100, pollMs: 50 });
  assert.equal(got.ok, true);
  assert.equal(got.lock.pid, process.pid);
  assert.equal(guard.release(label).ok, true);
});

test("a lease owned by someone else cannot be released by us", () => {
  const label = "foreign-test";
  writeLock(label, { label, pid: process.ppid, started: new Date().toISOString(), expires: Date.now() + 60000 });
  const r = guard.release(label);
  assert.equal(r.ok, false);
  assert.equal(r.reason, "foreign");
  assert.ok(fs.existsSync(lockFile(label)));
  fs.unlinkSync(lockFile(label));
});

test("two processes starting at once: exactly one gets the lock", async () => {
  const label = "race-test";
  const guardPath = require.resolve("../tools/dev/guard");
  // The winner keeps running for a moment, so the loser meets a live owner rather than a lock it may reclaim.
  const code = `process.env.FEDERALIS_RESOURCES=${JSON.stringify(TMP)};const g=require(${JSON.stringify(guardPath)});const r=g.acquire(${JSON.stringify(label)},{waitMs:0});console.log(r.ok?"ok":"no");if(r.ok){setTimeout(()=>{},1200)}`;
  const runOne = () => new Promise(res => { const c = cp.spawn(process.execPath, ["-e", code], { windowsHide: true }); let out = ""; c.stdout.on("data", d => out += d); c.on("close", () => res(out.trim())) });
  const [a, b] = await Promise.all([runOne(), runOne()]);
  const wins = [a, b].filter(x => x === "ok").length;
  assert.equal(wins, 1, `exactly one starter may win, got ${a} / ${b}`);
  const held = JSON.parse(fs.readFileSync(lockFile(label), "utf8"));
  assert.ok(held.pid > 0);
  fs.unlinkSync(lockFile(label));
});

// ---- GPU evidence and lease ------------------------------------------------------------------------------------
test("GPU busy is decided from evidence, and an idle ComfyUI is free", () => {
  const idleComfy = { comfy: { reachable: true, running: 0, pending: 0 }, comfyProc: [{ pid: 5 }], apps: [], models: [], gpu: { utilPct: 0 } };
  assert.equal(gpu.evaluate(idleComfy).reason, "free", "an open but idle ComfyUI does not own the card");
  assert.equal(gpu.evaluate({ ...idleComfy, comfy: { reachable: true, running: 1, pending: 0 } }).reason, "comfy-queue");
  assert.equal(gpu.evaluate({ ...idleComfy, comfy: { reachable: true, running: 0, pending: 3 } }).reason, "comfy-queue");
  assert.equal(gpu.evaluate({ ...idleComfy, comfy: { reachable: false } }).reason, "comfy-unknown", "an unreadable queue fails closed");
  assert.equal(gpu.evaluate({ ...idleComfy, comfy: { reachable: true, unclear: true } }).reason, "comfy-unknown");
  assert.equal(gpu.evaluate({ ...idleComfy, apps: [{ name: "python.exe", memMB: 2100 }] }).reason, "compute");
  assert.equal(gpu.evaluate({ ...idleComfy, models: ["qwen:9b"] }).reason, "ollama");
  assert.equal(gpu.evaluate({ ...idleComfy, gpu: { utilPct: 55 } }).reason, "util");
  assert.equal(gpu.evaluate({ comfy: { reachable: true, running: 0, pending: 0 }, comfyProc: [], apps: [], models: [], gpu: null }).reason, "free");
});

test("the lease is exclusive, owned by a pid, and only its owner can release it", () => {
  const free = { gpu: null, apps: [], models: [], comfy: { reachable: true, running: 0, pending: 0 }, comfyProc: [] };
  const a = gpu.acquire({ job: "art", pid: process.pid, ttl: 60 }, free);
  assert.equal(a.ok, true);
  assert.equal(a.lease.job, "art");
  const again = gpu.acquire({ job: "art", pid: process.pid, ttl: 60 }, free);
  assert.equal(again.ok, false, "the same job must not share the card with itself");
  assert.equal(again.reason, "leased");
  const foreign = gpu.release({ pid: process.ppid });
  assert.equal(foreign.ok, false);
  assert.equal(foreign.reason, "foreign");
  assert.ok(gpu.readLease(), "a foreign release leaves the lease alone");
  const own = gpu.release({ pid: process.pid });
  assert.equal(own.ok, true);
  assert.equal(gpu.readLease(), null);
});

test("a busy card is refused, and a stale lease from a dead pid is replaced", () => {
  const busy = { gpu: null, apps: [{ name: "python.exe", memMB: 3000 }], models: [], comfy: { reachable: true, running: 0, pending: 0 }, comfyProc: [] };
  const r = gpu.acquire({ job: "qa", pid: process.pid, ttl: 60 }, busy);
  assert.equal(r.ok, false);
  assert.equal(r.reason, "compute");
  fs.writeFileSync(path.join(DIRS.locks, "gpu.json"), JSON.stringify({ job: "old", pid: 2 ** 30 + 9, expires: Date.now() + 60000, models: [] }));
  const free = { gpu: null, apps: [], models: [], comfy: { reachable: true, running: 0, pending: 0 }, comfyProc: [] };
  const got = gpu.acquire({ job: "art", pid: process.pid, ttl: 60 }, free);
  assert.equal(got.ok, true);
  assert.equal(gpu.readLease().job, "art");
  gpu.release({ pid: process.pid });
});

test("only models loaded during our lease are unloaded on release", () => {
  assert.deepEqual(gpu.unloadTargets(["keep:7b"], ["keep:7b"]), [], "a model that was already resident belongs to another job");
  assert.deepEqual(gpu.unloadTargets(["keep:7b"], ["keep:7b", "ours:9b"]), ["ours:9b"]);
  assert.deepEqual(gpu.unloadTargets([], ["a", "b"]), ["a", "b"]);
});

test("a one-shot acquire without a live owner pid is refused instead of leaving a dead lease", () => {
  const out = cp.spawnSync(process.execPath, [path.join(ROOT, "tools/dev/gpu.js"), "acquire", "--job=art"], { encoding: "utf8", windowsHide: true, env: { ...process.env, FEDERALIS_RESOURCES: TMP } });
  assert.equal(out.status, 2);
  assert.match(out.stderr, /--pid/);
  assert.equal(gpu.readLease(), null);
});

test("numeric arguments are validated rather than coerced into true", () => {
  const out = cp.spawnSync(process.execPath, [path.join(ROOT, "tools/dev/gpu.js"), "run", "--job=art", "--ttl=abc", "--", "node", "-e", ""], { encoding: "utf8", windowsHide: true, env: { ...process.env, FEDERALIS_RESOURCES: TMP } });
  assert.equal(out.status, 2);
  assert.match(out.stderr, /--ttl must be a number/);
});

// ---- paths, launcher and documentation -------------------------------------------------------------------------
test("paths.redact removes the project path, the home path and absolute drive paths", () => {
  const s = redact(`${ROOT}\\src\\sim.js | ${os.homedir()}\\Documents | C:\\Users\\someone\\AppData\\x | ${BASE}\\logs\\jobs.jsonl`);
  assert.ok(!s.includes(ROOT));
  assert.ok(!s.includes(os.homedir()));
  assert.ok(!/C:\\Users\\someone/.test(s));
  assert.ok(!s.includes(BASE));
  assert.match(s, /<project>/);
});

test("paths.redact leaves ordinary prose and file names alone", () => {
  const s = "776 tests passed in 96.4 s at 8 workers, peak private 2350 MB";
  assert.equal(redact(s), s);
  assert.equal(redact("tests/sim.test.js"), "tests/sim.test.js");
});

test("the existing launcher carries the development tasks, and the scripts it reads stay ASCII", () => {
  const lab = fs.readFileSync(path.join(ROOT, "scripts/windows/qa-lab.ps1"), "utf8");
  for (const task of ["status", "test", "bench", "gpu"]) assert.match(lab, new RegExp(`"${task}"\\s+\\{`), "qa-lab.ps1 must handle -Task " + task);
  assert.ok(!/Federalis\.ps1/.test(lab));
  for (const f of ["scripts/windows/qa-lab.ps1", "tools/dev/sampler.ps1"]) {
    assert.ok(!/[^\x00-\x7F]/.test(fs.readFileSync(path.join(ROOT, f), "utf8")), f + " must be plain ASCII for powershell.exe -File");
  }
  for (const f of ["QA/10 Development status.cmd", "QA/11 Run tests.cmd", "QA/12 Benchmark workers.cmd"]) {
    assert.ok(fs.existsSync(path.join(ROOT, f)), f + " is a double-click launcher");
    assert.match(fs.readFileSync(path.join(ROOT, f), "utf8"), /qa-lab\.ps1/);
  }
  const doc = fs.readFileSync(path.join(ROOT, "docs/RESOURCES.md"), "utf8");
  assert.ok(doc.length > 800);
});

test("an unreadable Ollama list is not an empty one, and a releasing lease blocks a new job", () => {
  const base = { gpu: { utilPct: 0 }, apps: [], models: [], comfy: { reachable: true, running: 0, pending: 0 }, comfyProc: [] };
  assert.equal(gpu.evaluate({ ...base, models: null }).reason, "ollama-unknown", "an unreadable model list fails closed");
  const r = gpu.acquire({ job: "art", pid: process.pid, ttl: 60 }, { ...base, models: null });
  assert.equal(r.ok, false);
  assert.equal(r.reason, "ollama-unknown");
  fs.writeFileSync(path.join(DIRS.locks, "gpu.json"), JSON.stringify({ job: "old", pid: process.ppid, state: "releasing", expires: Date.now() + 60000, models: [] }));
  const held = gpu.acquire({ job: "art", pid: process.pid, ttl: 60 }, base);
  assert.equal(held.ok, false, "the card stays held until the previous job finishes cleaning up");
  assert.equal(held.reason, "releasing");
  fs.unlinkSync(path.join(DIRS.locks, "gpu.json"));
});

test("two processes acquiring at once: one lease, and the loser is told who holds it", async () => {
  const gpuPath = require.resolve("../tools/dev/gpu");
  const free = { gpu: null, apps: [], models: [], comfy: { reachable: true, running: 0, pending: 0 }, comfyProc: [] };
  const code = `process.env.FEDERALIS_RESOURCES=${JSON.stringify(TMP)};const g=require(${JSON.stringify(gpuPath)});const free=${JSON.stringify(free)};const r=g.acquire({job:process.argv[1],pid:process.pid,ttl:60},free);console.log(r.ok?"ok":"no:"+r.reason);if(r.ok){setTimeout(()=>{},1200)}`;
  const runOne = job => new Promise(res => { const c = cp.spawn(process.execPath, ["-e", code, job], { windowsHide: true }); let out = ""; c.stdout.on("data", d => out += d); c.on("close", () => res(out.trim())) });
  let l = path.join(DIRS.locks, "gpu.json"); try { fs.unlinkSync(l) } catch (e) { }
  const [a, b] = await Promise.all([runOne("art"), runOne("qa")]);
  assert.equal([a, b].filter(x => x === "ok").length, 1, `exactly one job may hold the card: ${a} / ${b}`);
  assert.ok([a, b].some(x => x.startsWith("no:")), "the loser is told why");
  const lease = JSON.parse(fs.readFileSync(l, "utf8"));
  assert.ok(["art", "qa"].includes(lease.job));
  fs.unlinkSync(l);
});
