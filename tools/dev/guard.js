"use strict";
// One test run at a time, and no second run of the same thing on an unchanged tree.
// Two suites running together on this machine is how memory reaches 96%: each one spawns its own workers, and both
// fight over the same CPU. The lock is advisory and self-healing (a dead owner's lock is reclaimed), and it only ever
// blocks jobs started through this tooling; it never touches a process it did not start.
const fs = require("fs"), path = require("path"), crypto = require("crypto"), cp = require("child_process");
const { DIRS, ensure, ROOT } = require("./paths");
const alive = pid => { try { process.kill(pid, 0); return true } catch (e) { return e.code === "EPERM" } };
const lockPath = label => path.join(DIRS.locks, String(label).replace(/[^\w.-]+/g, "_") + ".lock");
function readLock(label) { try { return JSON.parse(fs.readFileSync(lockPath(label), "utf8")) } catch (e) { return null } }
function acquire(label, o = {}) {
  ensure();
  const waitMs = o.waitMs == null ? 0 : o.waitMs, poll = o.pollMs || 1000, started = Date.now();
  for (; ;) {
    const cur = readLock(label);
    if (!cur || !alive(cur.pid) || (cur.expires && Date.now() > cur.expires)) {
      if (cur && !alive(cur.pid)) { try { fs.unlinkSync(lockPath(label)) } catch (e) { } }
      const lock = { label, pid: process.pid, started: new Date().toISOString(), cmd: o.cmd || "", expires: Date.now() + (o.ttlMs || 4 * 3600e3) };
      try { fs.writeFileSync(lockPath(label), JSON.stringify(lock), { flag: "wx" }); return { ok: true, lock } } catch (e) { /* raced: retry */ }
    } else if (cur.pid === process.pid) return { ok: true, lock: cur };
    else if (Date.now() - started >= waitMs) return { ok: false, held: cur };
    else cp.spawnSync(process.platform === "win32" ? "powershell.exe" : "sleep", process.platform === "win32" ? ["-NoProfile", "-Command", `Start-Sleep -Milliseconds ${poll}`] : [String(poll / 1000)], { windowsHide: true });
  }
}
function release(label) { const cur = readLock(label); if (cur && cur.pid === process.pid) { try { fs.unlinkSync(lockPath(label)) } catch (e) { } } }
function withLock(label, o, fn) {
  const got = acquire(label, o);
  if (!got.ok) return { skipped: true, held: got.held };
  try { return fn(); } finally { release(label); }
}
// Fingerprint: the exact tree state and command. A cached pass is only reused when both are unchanged, and only when
// the caller opts in (the interactive launcher does; CI never does).
function git(args) { try { return cp.execFileSync("git", args, { cwd: ROOT, encoding: "utf8", windowsHide: true }) } catch (e) { return "" } }
function fingerprint(argv) {
  const head = git(["rev-parse", "HEAD"]).trim(), status = git(["status", "--porcelain"]).replace(/\r/g, "");
  return crypto.createHash("sha1").update(head + "\n" + status + "\n" + argv.join(" ")).digest("hex").slice(0, 16);
}
const cacheFile = () => path.join(DIRS.cache, "runs.json");
function cache() { try { return JSON.parse(fs.readFileSync(cacheFile(), "utf8")) } catch (e) { return {} } }
function cacheGet(fp, maxAgeMs = 45 * 60e3) { const c = cache()[fp]; return c && Date.now() - c.at < maxAgeMs ? c : null; }
function cacheSet(fp, rec) {
  ensure(); const c = cache(); c[fp] = { ...rec, at: Date.now() };
  const keep = Object.entries(c).sort((a, b) => b[1].at - a[1].at).slice(0, 60);
  try { fs.writeFileSync(cacheFile(), JSON.stringify(Object.fromEntries(keep), null, 1)) } catch (e) { }
}
// Runs nobody started through this tooling (a leftover terminal) are reported, never killed.
function foreignRuns(ours = []) {
  if (process.platform !== "win32") { try { return cp.execFileSync("ps", ["-eo", "pid=,args="], { encoding: "utf8" }).split("\n").filter(l => /node .*--test/.test(l)).map(l => l.trim()) } catch (e) { return [] } }
  const out = (() => { try { return cp.execFileSync("powershell.exe", ["-NoProfile", "-Command", "Get-CimInstance Win32_Process | Where-Object { $_.Name -eq 'node.exe' -and $_.CommandLine -match '--test' } | ForEach-Object { \"{0}|{1}\" -f $_.ProcessId,($_.CommandLine -replace '\\|',' ') }"], { encoding: "utf8", windowsHide: true }) } catch (e) { return "" } })();
  const rows = out.split(/\r?\n/).map(l => { const i = l.indexOf("|"); return i > 0 ? { pid: +l.slice(0, i), cmd: l.slice(i + 1) } : null }).filter(Boolean);
  // a process descending from a PID we own (a bench arm, a queued run) is ours, not stray work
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
    for (const f of locks) { const l = JSON.parse(fs.readFileSync(path.join(DIRS.locks, f), "utf8")); console.log("lock " + l.label + ": pid " + l.pid + (alive(l.pid) ? " alive" : " STALE") + ", since " + l.started); }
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

module.exports = { acquire, release, withLock, fingerprint, cacheGet, cacheSet, foreignRuns, readLock, lockPath, alive };
