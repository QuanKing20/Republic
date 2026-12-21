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
// Use a bounded in-process wait instead of starting a PowerShell or sleep
// command per poll (which rounded Linux subsecond delays up to one second).
const sleepWord = new Int32Array(new SharedArrayBuffer(4));
const sleep = ms => Atomics.wait(sleepWord, 0, 0, Math.max(0, ms));
const mono = () => require("perf_hooks").performance.now();
const goodPid = pid => Number.isSafeInteger(pid) && pid > 0;

// Serialize stale-lock recovery. Without the recovery mutex, two contenders
// may read a dead lock, then the second may rename the first's newly created
// live lock. An orphaned recovery mutex fails closed rather than stealing.
function reclaim(label, raw, held) {
  const mutex = lockPath(label) + ".reclaiming";
  try { fs.writeFileSync(mutex, String(process.pid), {flag:"wx"}); }
  catch(e) { return e.code === "EEXIST" ? "reclaim-busy" : "reclaim-io"; }
  try {
    if (readRaw(label) !== raw || alive(held.pid)) return "reclaim-raced";
    const tomb = lockPath(label) + ".reclaim." + process.pid + "." + crypto.randomBytes(8).toString("hex");
    fs.renameSync(lockPath(label), tomb);
    try { fs.unlinkSync(tomb) } catch(e) {}
    return "reclaimed";
  } catch(e) { return "reclaim-failed"; }
  finally { try { fs.unlinkSync(mutex) } catch(e) {} }
}

function acquire(label, o = {}) {
  ensure();
  const waitMs = Number.isFinite(o.waitMs) ? Math.max(0, o.waitMs) : 0;
  const poll = Number.isFinite(o.pollMs) && o.pollMs > 0 ? o.pollMs : 1000;
  const ttlMs = Number.isFinite(o.ttlMs) && o.ttlMs > 0 ? o.ttlMs : 4*3600e3;
  const deadline = mono() + waitMs;
  const claim = () => {
    const lock = { label, pid: process.pid, started: new Date().toISOString(), cmd: o.cmd || "", expires: Date.now() + ttlMs };
    try { fs.writeFileSync(lockPath(label), JSON.stringify(lock), {flag:"wx"}); return {ok:true,lock}; }
    catch(e) { return e.code === "EEXIST" ? {ok:false,reason:"raced"} : {ok:false,reason:"io",error:String(e.message)}; }
  };
  let last = {ok:false,reason:"unknown"};
  for (;;) {
    const raw = readRaw(label);
    if (raw == null) {
      last = claim();
      if (last.ok || last.reason === "io") return last;
    } else {
      let held = null; try { held=JSON.parse(raw) } catch(e) {}
      if (!held || !goodPid(held.pid)) last={ok:false,reason:"malformed"};
      else if (held.pid === process.pid) return {ok:true,lock:held};
      else if (!alive(held.pid)) {
        const reason = reclaim(label,raw,held);
        if (reason === "reclaimed") {
          // A zero-wait caller still gets one immediate exclusive attempt.
          last=claim();if(last.ok||last.reason==="io")return last;
        } else last={ok:false,reason};
      } else last={ok:false,reason:held.expires&&Date.now()>held.expires?"expired-live":"held",held};
    }
    const remaining=deadline-mono();
    if (remaining <= 0) return last;
    sleep(Math.min(poll,remaining));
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

// Local cache evidence v3. This is a convenience, not a release result. Bound the Git
// snapshot to its actual checkout, runtime and inherited environment. Ignored files can
// be inputs (e.g. node_modules), so hash a bounded inventory or decline reuse.
const CACHE_SCHEMA = 3;
const MAX_EXTRA_FILES = 4096, MAX_EXTRA_BYTES = 64 * 2 ** 20;
const MAX_EXTRA_FILE_BYTES = 8 * 2 ** 20;
const MAX_TRACKED_FILES = 20000, MAX_TRACKED_BYTES = 1536 * 2 ** 20, MAX_TRACKED_FILE_BYTES = 16 * 2 ** 20;
function git(args, opts = {}) {
  const cwd = opts.root || ROOT;
  try {
    const r = cp.spawnSync("git", args, {
      cwd, encoding: opts.buffer ? "buffer" : "utf8", windowsHide: true,
      timeout: 30000, maxBuffer: 1 << 28
    });
    return r.status === 0 ? r.stdout : null;
  } catch (e) { return null; }
}
function gitOk(root = ROOT) { return git(["rev-parse", "--git-dir"], { root }) != null }
function decodeNul(raw) {
  if (!Buffer.isBuffer(raw)) return null;
  const text = raw.toString("utf8");
  // Replacing an undecodable path with U+FFFD can alias another file.
  if (!Buffer.from(text, "utf8").equals(raw) || (text && !text.endsWith("\0"))) return null;
  return text.split("\0").filter(Boolean);
}
function fingerprint(argv, root = ROOT) {
  try {
    root = fs.realpathSync(root);
    const gitRoot = git(["rev-parse", "--show-toplevel"], { root });
    if (gitRoot == null || fs.realpathSync(gitRoot.trim()) !== root) return null;
    const head = git(["rev-parse", "HEAD"], { root });
    if (head == null || !/^[0-9a-f]{40}(?:[0-9a-f]{24})?$/.test(head.trim())) return null;
    const g = args => git(args, { buffer: true, root });
    const flags = decodeNul(g(["ls-files", "-v", "-z"]));
    const index = decodeNul(g(["ls-files", "--stage", "-z"]));
    // Git may omit assume-unchanged/skip-worktree bytes. Gitlinks, symlinks and
    // unmerged rows are not a complete, ordinary-file inventory either.
    if (!flags || !index || flags.length !== index.length ||
        flags.some(s => !s.startsWith("H ")) ||
        index.some(s => !/^100(?:644|755) [0-9a-f]+ 0\t/.test(s))) return null;
    const diffArgs = ["diff", "--no-renames", "--no-textconv", "--no-ext-diff", "--ignore-submodules=none"];
    const diff = g([...diffArgs, "--binary", "--no-color", "HEAD", "--"]);
    const changed = decodeNul(g([...diffArgs, "--name-only", "-z", "HEAD", "--"]));
    const untracked = decodeNul(g(["ls-files", "-z", "--others", "--exclude-standard"]));
    const ignored = decodeNul(g(["ls-files", "-z", "--others", "--ignored", "--exclude-standard"]));
    if (!diff || !changed || !untracked || !ignored) return null;
    const resolve = f => {
      const p = path.resolve(root, f);
      if (!p.startsWith(root + path.sep)) throw Error("path outside checkout");
      return p;
    };
    for (const f of changed) {
      // A tracked regular path replaced by a symlink has a Git diff, but its
      // target bytes may change without changing that diff.
      try { if (!fs.lstatSync(resolve(f)).isFile()) return null; }
      catch (e) { if (e.code !== "ENOENT") return null; }
    }
    const tracked = index.map(row => row.slice(row.indexOf("\t") + 1));
    if (tracked.length > MAX_TRACKED_FILES || new Set(tracked).size !== tracked.length) return null;
    // Only exclude this runner's own untracked metadata, not arbitrary
    // generated reports, resources or test fixtures. If a metadata path is
    // tracked it still participates in the exact tracked-byte inventory.
    const ownOutput = f => {
      const p = resolve(f);
      const fixed = [lockPath("tests"), path.join(DIRS.cache,"runs.json"), path.join(DIRS.logs,"jobs.jsonl")].map(x => path.resolve(x));
      const sampler = path.dirname(p) === path.resolve(DIRS.logs) && /^job-\d+\.jsonl$/.test(path.basename(p));
      if (!fixed.includes(p) && !sampler) return false;
      if (!fs.lstatSync(p).isFile()) throw Error("runner metadata is not a regular file");
      return true;
    };
    const untrackedInputs = untracked.filter(f => !ownOutput(f)).sort();
    const ignoredInputs = ignored.filter(f => !ownOutput(f)).sort();
    const extra = [...new Set([...untrackedInputs, ...ignoredInputs])].sort();
    if (extra.length > MAX_EXTRA_FILES) return null;
    const h = crypto.createHash("sha256");
    const add = value => {
      const bytes = Buffer.isBuffer(value) ? value : Buffer.from(JSON.stringify(value));
      h.update(String(bytes.length)).update(":").update(bytes);
    };
    // Persist only the final digest, never environment names or values.
    add({ schema: CACHE_SCHEMA, root, execPath: process.execPath,
      versions: process.versions, execArgv: process.execArgv,
      platform: process.platform, arch: process.arch, osRelease: require("os").release(),
      uid:process.getuid?.(),gid:process.getgid?.(),euid:process.geteuid?.(),egid:process.getegid?.(),groups:process.getgroups?.().sort((a,b)=>a-b),
      env: Object.entries(process.env).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0) });
    add(head.trim()); add(index); add(diff); add(untrackedInputs); add(ignoredInputs);
    // Git diff is not a raw-byte inventory: line-ending conversions/filters
    // can hide differences from tests that inspect bytes. Hash tracked files,
    // including unchanged files, within a separate bounded work budget.
    const changedSet = new Set(changed);
    function scan(files, maxBytes, maxFileBytes, allowDeleted) {
      let total = 0;
      for (const f of files) {
        const p = resolve(f);
        let before;
        try { before = fs.lstatSync(p); }
        catch (e) {
          if (allowDeleted && e.code === "ENOENT" && changedSet.has(f)) { add(f); add({deleted:true}); continue; }
          throw e;
        }
        if (!before.isFile() || before.size > maxFileBytes || total + before.size > maxBytes ||
            !fs.realpathSync(p).startsWith(root + path.sep)) return false;
        const bytes = fs.readFileSync(p), after = fs.lstatSync(p);
        if (!after.isFile() || bytes.length !== before.size || after.size !== before.size ||
            after.mtimeMs !== before.mtimeMs || after.ctimeMs !== before.ctimeMs ||
            after.ino !== before.ino || after.dev !== before.dev || after.mode !== before.mode || after.uid !== before.uid || after.gid !== before.gid) return false;
        total += bytes.length;
        add(f); add({mode:before.mode,uid:before.uid,gid:before.gid}); add(bytes);
      }
      return true;
    }
    add("tracked");
    if (!scan(tracked,MAX_TRACKED_BYTES,MAX_TRACKED_FILE_BYTES,true)) return null;
    add("extra");
    if (!scan(extra,MAX_EXTRA_BYTES,MAX_EXTRA_FILE_BYTES,false)) return null;
    add(argv);
    return "v3-" + h.digest("hex");
  } catch (e) { return null; } // partial inventory is not evidence
}

const cacheFile = () => path.join(DIRS.cache, "runs.json");
const validKey = fp => typeof fp === "string" && /^v3-[a-f0-9]{64}$/.test(fp);
function cache() {
  try {
    const c = JSON.parse(fs.readFileSync(cacheFile(), "utf8"));
    return c && typeof c === "object" && !Array.isArray(c) ? c : {};
  } catch (e) { return {}; }
}
function validRecord(c, now, maxAgeMs) {
  return !!c && c.schema === CACHE_SCHEMA && c.exit === 0 &&
    Number.isSafeInteger(c.at) && c.at > 0 && c.at <= now && now - c.at < maxAgeMs &&
    Number.isSafeInteger(c.workers) && c.workers > 0 &&
    Number.isFinite(c.wallMs) && c.wallMs >= 0;
}
function cacheGet(fp, maxAgeMs = 45 * 60e3) {
  if (!validKey(fp)) return null;
  const c = cache()[fp];
  return validRecord(c, Date.now(), maxAgeMs) ? c : null;
}
function cacheSet(fp, rec) {
  if (!validKey(fp) || !rec || rec.exit !== 0) return;
  const now = Date.now(), next = {...rec, schema: CACHE_SCHEMA, at: now};
  if (!validRecord(next, now, Infinity)) return;
  let temp;
  try {
    ensure();
    const c = cache(); c[fp] = next;
    const keep = Object.entries(c).filter(([k,v]) => validKey(k) && validRecord(v, now, 45*60e3))
      .sort((a,b) => b[1].at-a[1].at).slice(0,60);
    temp = cacheFile() + "." + process.pid + "." + crypto.randomBytes(8).toString("hex") + ".tmp";
    fs.writeFileSync(temp, JSON.stringify(Object.fromEntries(keep), null, 1), {flag:"wx"});
    fs.renameSync(temp, cacheFile()); // an interrupted write cannot leave half a receipt
  } catch (e) { /* local cache persistence is optional */ }
  finally { if (temp) { try { fs.unlinkSync(temp) } catch (e) {} } }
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
