"use strict";
// One test run at a time, and no second run of the same thing on an unchanged tree.
// Two suites running together is how this machine reached 96% memory: each spawns its own workers and both fight over
// the same CPU. The lock is advisory and self-healing, and it only ever blocks jobs started through this tooling; it
// never touches a process it did not start.
const fs = require("fs"), path = require("path"), crypto = require("crypto"), cp = require("child_process");
const { DIRS, ensure, ROOT } = require("./paths");

const alive = pid => { try { process.kill(pid, 0); return true } catch (e) { return e.code === "EPERM" } };
const lockPath = label => path.join(DIRS.locks, String(label).replace(/[^\w.-]+/g, "_") + ".lock");
const readRaw = label => { try { return fs.readFileSync(lockPath(label), "utf8") } catch (e) { return null } };
function readLock(label) { const raw = readRaw(label); if (raw == null) return null; try { return JSON.parse(raw) } catch (e) { return { malformed: true, raw } } }
const sleep = ms => cp.spawnSync(process.platform === "win32" ? "powershell.exe" : "sleep", process.platform === "win32" ? ["-NoProfile", "-Command", `Start-Sleep -Milliseconds ${Math.max(50, ms)}`] : [String(Math.max(1, ms / 1000))], { windowsHide: true });

// Exclusive creation is the only atomic step available on every platform, so a lock is claimed by creating the file and
// nothing else. Every path below is bounded by the caller's deadline: a malformed or half-written lock can never spin.
function acquire(label, o = {}) {
  ensure();
  const waitMs = Number.isFinite(o.waitMs) ? o.waitMs : 0, poll = o.pollMs || 1000, ttlMs = o.ttlMs || 4 * 3600e3;
  const deadline = Date.now() + waitMs;
  let lastReason = "unknown";
  for (; ;) {
    const raw = readRaw(label);
    if (raw == null) {
      const lock = { label, pid: process.pid, started: new Date().toISOString(), cmd: o.cmd || "", expires: Date.now() + ttlMs };
      try { fs.writeFileSync(lockPath(label), JSON.stringify(lock), { flag: "wx" }); return { ok: true, lock } } catch (e) {
        if (e.code !== "EEXIST") return { ok: false, reason: "io", error: String(e.message) }; // fail closed
      }
      lastReason = "raced"; // another process created it between the read and the write
    } else {
      let held = null; try { held = JSON.parse(raw) } catch (e) { held = null }
      if (!held || !Number.isFinite(held.pid)) { lastReason = "malformed"; }
      else if (held.pid === process.pid) return { ok: true, lock: held };
      else if (!alive(held.pid)) {
        // Renaming the dead lock is atomic: one contender wins the move, everyone else sees it gone and retries the
        // exclusive create. The moved file is deleted by its winner, so a fresh lock is never touched.
        const tomb = lockPath(label) + ".reclaim." + process.pid + "." + Math.random().toString(36).slice(2, 8);
        try { fs.renameSync(lockPath(label), tomb); try { fs.unlinkSync(tomb) } catch (e) { } lastReason = "reclaimed"; }
        catch (e) { lastReason = "reclaim-failed"; }
      } else if (held.expires && Date.now() > held.expires) {
        // A live owner past its expiry is still working: report it instead of stealing the lock.
        return { ok: false, reason: "expired-live", held };
      } else return { ok: false, reason: "held", held };
    }
    if (Date.now() + poll > deadline) return { ok: false, reason: lastReason };
    sleep(Math.min(poll, Math.max(50, deadline - Date.now())));
  }
}
function release(label) {
  const held = readLock(label);
  if (!held) return { ok: true };
  if (held.pid !== process.pid) return { ok: false, reason: "foreign", held };
  try { fs.unlinkSync(lockPath(label)) } catch (e) { }
  return { ok: true };
}
function withLock(label, o, fn) {
  const got = acquire(label, o);
  if (!got.ok) return { skipped: true, got };
  try { return fn(); } finally { release(label); }
}

// Fingerprint: the exact tree state and command. Status alone is not enough - two different edits to the same
// already-modified file have the same status - so the hash covers the tracked diff against HEAD (staged and unstaged)
// and the contents of untracked, non-ignored files. If git is unavailable nothing is cacheable.
function git(args, opts = {}) {
  const cwd = opts.root || ROOT;
  try { const r = cp.spawnSync("git", args, { cwd, encoding: opts.buffer ? "buffer" : "utf8", windowsHide: true, maxBuffer: 1 << 28 }); return r.status === 0 ? r.stdout : null } catch (e) { return null }
}
function gitOk(root = ROOT) { return git(["rev-parse", "--git-dir"], { root }) != null }
function fingerprint(argv, root = ROOT) {
  const head = git(["rev-parse", "HEAD"], { root });
  if (head == null) return null; // not a repository (or git missing): callers must not cache
  const diff = git(["diff", "HEAD", "--binary", "--no-color", "--no-ext-diff"], { buffer: true, root });
  const uRaw = git(["ls-files", "-z", "--others", "--exclude-standard"], { buffer: true, root });
  if (diff == null || uRaw == null) return null; // a failed command would otherwise look like an unchanged tree
  const untracked = String(uRaw).split("\0").filter(Boolean).sort();
  const h = crypto.createHash("sha1").update(head).update(diff);
  for (const f of untracked) {
    h.update("\0" + f);
    try {
      const st = fs.statSync(path.join(root, f));
      if (st.size > 8 * 2 ** 20) return null; // size and mtime are not content: refuse to cache rather than guess
      h.update(":" + st.size + ":");
      h.update(fs.readFileSync(path.join(root, f)));
    } catch (e) { h.update("missing"); }
  }
  h.update("\0" + JSON.stringify(argv));
  return h.digest("hex").slice(0, 16);
}

const cacheFile = () => path.join(DIRS.cache, "runs.json");
function cache() { try { return JSON.parse(fs.readFileSync(cacheFile(), "utf8")) } catch (e) { return {} } }
function cacheGet(fp, maxAgeMs = 45 * 60e3) { if (!fp) return null; const c = cache()[fp]; return c && Date.now() - c.at < maxAgeMs ? c : null; }
function cacheSet(fp, rec) {
  if (!fp) return;
  ensure(); const c = cache(); c[fp] = { ...rec, at: Date.now() };
  const keep = Object.entries(c).sort((a, b) => b[1].at - a[1].at).slice(0, 60);
  try { fs.writeFileSync(cacheFile(), JSON.stringify(Object.fromEntries(keep), null, 1)) } catch (e) { }
}

// Runs nobody started through this tooling (a leftover terminal) are reported, never killed.
function foreignRuns(ours = []) {
  if (process.platform !== "win32") {
    const out = (() => { try { return cp.execFileSync("ps", ["-eo", "pid=,args="], { encoding: "utf8" }) } catch (e) { return "" } })();
    return out.split("\n").filter(l => /node .*--test/.test(l)).map(l => l.trim());
  }
  const out = (() => { try { return cp.execFileSync("powershell.exe", ["-NoProfile", "-Command", "Get-CimInstance Win32_Process | Where-Object { $_.Name -eq 'node.exe' -and $_.CommandLine -match '--test' } | ForEach-Object { \"{0}|{1}\" -f $_.ProcessId,($_.CommandLine -replace '\\|',' ') }"], { encoding: "utf8", windowsHide: true }) } catch (e) { return "" } })();
  const rows = out.split(/\r?\n/).map(l => { const i = l.indexOf("|"); return i > 0 ? { pid: +l.slice(0, i), cmd: l.slice(i + 1) } : null }).filter(Boolean);
  if (!ours.length) return rows;
  const parent = {};
  try {
    const map = cp.execFileSync("powershell.exe", ["-NoProfile", "-Command", "Get-CimInstance Win32_Process | ForEach-Object { $_.ProcessId.ToString() + '|' + $_.ParentProcessId }"], { encoding: "utf8", windowsHide: true });
    for (const line of map.split(/\r?\n/)) { const [a, b] = line.split("|"); if (a) parent[+a] = +b }
  } catch (e) { }
  const mine = new Set(ours);
  const isOurs = pid => { for (let i = 0, p = pid; p && i < 40; i++, p = parent[p]) if (mine.has(p)) return true; return false };
  return rows.filter(r => !isOurs(r.pid));
}

// CLI: report held locks and any node --test process this tooling did not start. It never kills a process.
function cliMain() {
  const cmd = process.argv[2] || "status";
  if (cmd === "status") {
    const runs = foreignRuns();
    const locks = fs.existsSync(DIRS.locks) ? fs.readdirSync(DIRS.locks).filter(f => f.endsWith(".lock")) : [];
    for (const f of locks) {
      const l = readLock(f.replace(/\.lock$/, ""));
      if (l && l.malformed) { console.log("lock " + f + ": unreadable, treat as busy"); continue }
      console.log("lock " + f + ": pid " + l.pid + (alive(l.pid) ? " alive" : " STALE") + ", since " + l.started);
    }
    if (!locks.length) console.log("no tooling locks held");
    console.log(runs.length ? runs.length + " node --test process(es) running outside this tooling (left untouched)" : "no stray test processes");
    for (const r of runs) console.log("  pid " + r.pid + ": " + String(r.cmd).slice(0, 90));
    return;
  }
  if (cmd === "foreign") { for (const r of foreignRuns()) console.log(r.pid + "\t" + r.cmd); return; }
  console.error("usage: guard.js status|foreign");
  process.exitCode = 2;
}
if (require.main === module) cliMain();
module.exports = { acquire, release, withLock, fingerprint, gitOk, cacheGet, cacheSet, foreignRuns, readLock, lockPath, alive };
