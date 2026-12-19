"use strict";
// CH84: interruption-safe scratch worktree for historical packaging.
// Historical builds run in a disposable detached worktree created outside the active checkout, never by
// rewriting tracked production sources in place. A SIGKILL leaves only the scratch directory and worktree
// metadata; the next prepare run removes stale scratch entries (dead owner pid) before creating a new one.
const fs = require("fs"), os = require("os"), path = require("path"), cp = require("child_process");
const SCRATCH_PREFIX = "republic-ch76-hist-";
const MARKER = ".republic-ch76-scratch.json";
const WT_SUBDIR = "worktree";
// Historical Python builders hash these files with raw read_bytes(); they must be checked out with LF on every
// platform (a CRLF checkout changes the recorded overlay hashes and therefore the ZIP bytes).
const HISTORICAL_RAW_FILES = [
  "tools/qa/comparison-v8_4_2/chamber-ch58.css", "tools/qa/comparison-v8_4_2/chamber-ch58.js",
  "tools/qa/comparison-v8_4_3/chamber-ch59.css", "tools/qa/comparison-v8_4_3/chamber-ch59.js",
  "tools/qa/comparison-v8_4_4/ch52-status-patch.py", "tools/qa/comparison-v8_4_4/chamber-ch63.css",
  "tools/qa/comparison-v8_4_4/chamber-ch63.js",
  "tools/qa/comparison-v8_4_5/chamber-ch67.css", "tools/qa/comparison-v8_4_5/chamber-ch67.js"
];
const baseEnv = { ...process.env, GIT_NO_LAZY_FETCH: "1", GIT_TERMINAL_PROMPT: "0", GIT_ASKPASS: "echo" };
const fetchEnv = { ...process.env, GIT_TERMINAL_PROMPT: "0", GIT_ASKPASS: "echo" };
delete fetchEnv.GIT_NO_LAZY_FETCH;
const sleep = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

function git(args, cwd, env) {
  return cp.execFileSync("git", args, { cwd, env: env || baseEnv, stdio: "ignore", timeout: 60000, maxBuffer: 16 * 1024 * 1024 });
}
function pidAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  if (pid === process.pid) return true;
  try { process.kill(pid, 0); return true; }
  catch (e) { return e && e.code === "EPERM"; }
}
function readMarker(root) {
  try { return JSON.parse(fs.readFileSync(path.join(root, MARKER), "utf8")); } catch (e) { return null; }
}
function isScratchRoot(dir) {
  return path.basename(dir).startsWith(SCRATCH_PREFIX) && fs.existsSync(path.join(dir, MARKER));
}
function listWorktrees(root) {
  let out = "";
  try { out = cp.execFileSync("git", ["worktree", "list", "--porcelain"], { cwd: root, env: baseEnv, encoding: "utf8", timeout: 30000, maxBuffer: 16 * 1024 * 1024 }); }
  catch (e) { return []; }
  return out.split(/\r?\n/).filter(l => l.startsWith("worktree ")).map(l => path.resolve(l.slice("worktree ".length).trim()));
}
function scratchDirs(root) {
  const found = new Set(), tmp = os.tmpdir(), repo = path.resolve(root);
  try {
    for (const e of fs.readdirSync(tmp, { withFileTypes: true })) if (e.isDirectory() && e.name.startsWith(SCRATCH_PREFIX)) {
      const dir = path.join(tmp, e.name), marker = readMarker(dir);
      if (isScratchRoot(dir) && marker && path.resolve(marker.repo || "") === repo) found.add(dir);
    }
  } catch (e) {}
  for (const wt of listWorktrees(root)) {
    const parent = path.dirname(wt);
    if (path.basename(wt) === WT_SUBDIR && isScratchRoot(parent)) {
      const marker = readMarker(parent);
      if (!marker || path.resolve(marker.repo || "") === repo) found.add(parent);
    }
  }
  return [...found];
}
function removeScratch(root, dir, wtPath) {
  const rid = wtPath || path.join(dir, WT_SUBDIR);
  for (let attempt = 1; attempt <= 5; attempt++) {
    let removedWt = false;
    if (fs.existsSync(rid)) {
      try { git(["worktree", "remove", "--force", rid], root, baseEnv); removedWt = true; } catch (e) {}
      if (!removedWt || fs.existsSync(rid)) { try { fs.rmSync(rid, { recursive: true, force: true }); removedWt = true; } catch (e) {} }
    } else removedWt = true;
    try { git(["worktree", "prune"], root, baseEnv); } catch (e) {}
    if (fs.existsSync(dir)) { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) {} }
    if (removedWt && !fs.existsSync(rid) && !fs.existsSync(dir)) return true;
    if (attempt < 5) sleep(300);
  }
  return !fs.existsSync(dir) && !fs.existsSync(rid);
}
/** Remove stale scratch worktrees/directories whose owner process is no longer alive. Never touches live runs. */
function cleanupStale(root, opt = {}) {
  const removed = [], skipped = [], failed = [];
  for (const dir of scratchDirs(root)) {
    const marker = readMarker(dir);
    if (!marker) continue;
    if (path.resolve(marker.repo || "") !== path.resolve(root)) continue;
    if (!opt.force && pidAlive(marker.pid)) { skipped.push({ dir, pid: marker.pid }); continue; }
    const wt = marker.worktree ? path.resolve(marker.worktree) : path.join(dir, WT_SUBDIR);
    if (removeScratch(root, dir, wt)) removed.push({ dir, worktree: wt, pid: marker.pid });
    else failed.push({ dir, worktree: wt, pid: marker.pid });
  }
  try { git(["worktree", "prune"], root, baseEnv); } catch (e) {}
  return { removed, skipped, failed };
}
function hasObject(root, oid) {
  try { git(["cat-file", "-e", oid], root, baseEnv); return true; } catch (e) { return false; }
}
/**
 * Acquire the base-commit blobs that differ from HEAD so a full worktree checkout of the base tree can run with
 * lazy fetching disabled on a blob:none partial clone. Explicit bounded object fetches only; never weakens pins.
 */
function ensureBaseTreeBlobs(root, baseCommit) {
  const diff = cp.execFileSync("git", ["diff", "--name-only", baseCommit, "HEAD"], { cwd: root, env: baseEnv, encoding: "utf8", timeout: 60000, maxBuffer: 16 * 1024 * 1024 });
  const paths = diff.split(/\r?\n/).filter(Boolean), oids = [];
  for (const p of paths) {
    let oid = null;
    try { oid = cp.execFileSync("git", ["rev-parse", "--verify", baseCommit + ":" + p], { cwd: root, env: baseEnv, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 30000 }).trim(); } catch (e) {}
    if (oid && /^[0-9a-f]{40}$/.test(oid) && !oids.includes(oid) && !hasObject(root, oid)) oids.push(oid);
  }
  let last = "";
  for (let i = 0; i < oids.length; i += 32) {
    const chunk = oids.slice(i, i + 32);
    for (let a = 1; a <= 2; a++) {
      try {
        cp.execFileSync("git", ["fetch", "--no-tags", "--no-write-fetch-head", "--no-filter", "origin", ...chunk], { cwd: root, env: fetchEnv, stdio: ["ignore", "pipe", "pipe"], timeout: 90000, maxBuffer: 32 * 1024 * 1024 });
        break;
      } catch (e) {
        const msg = String((e.stderr && e.stderr.toString()) || e.message || e).split(/\r?\n/).filter(Boolean).slice(-2).join(" | ");
        last = "base-tree blob fetch attempt " + a + "/2 failed after " + (e.status === null ? "timeout/90000ms" : "exit " + e.status) + ": " + msg;
      }
    }
  }
  const still = oids.filter(oid => !hasObject(root, oid));
  if (still.length) throw new Error("could not acquire base-tree checkout blobs (" + still.length + "): " + (last || still.map(x => x.slice(0, 12)).join(", ")));
  return { changedPaths: paths.length, fetched: oids.length };
}
function verifyLfFiles(root, files) {
  const bad = [];
  for (const rel of files || HISTORICAL_RAW_FILES) {
    const p = path.join(root, rel);
    if (!fs.existsSync(p)) { bad.push(rel + " (missing)"); continue; }
    if (fs.readFileSync(p).includes(Buffer.from("\r\n"))) bad.push(rel + " (CRLF)");
  }
  if (bad.length) throw new Error("scratch worktree has non-LF historical inputs: " + bad.join(", "));
  return true;
}
/**
 * Create a detached disposable worktree for historical builds. The checkout is forced to LF (independent of the
 * host core.autocrlf setting); if any raw-hashed historical input is still CRLF the build fails closed.
 */
function createScratch(root, opts = {}) {
  const baseCommit = opts.baseCommit;
  if (!/^[0-9a-f]{40}$/.test(String(baseCommit || ""))) throw new Error("createScratch: invalid base commit " + baseCommit);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), SCRATCH_PREFIX));
  const worktree = path.join(dir, WT_SUBDIR);
  const marker = { schema: "republic-ch84-scratch/1", pid: process.pid, repo: path.resolve(root), created: new Date().toISOString(), baseCommit, worktree };
  fs.writeFileSync(path.join(dir, MARKER), JSON.stringify(marker, null, 2) + "\n");
  let cleaned = false;
  const handle = {
    dir, worktree, marker,
    cleanup() {
      if (cleaned) return { removed: true, already: true };
      cleaned = true;
      const ok = removeScratch(root, dir, worktree);
      return { removed: ok };
    }
  };
  try {
    cp.execFileSync("git", ["-c", "core.autocrlf=false", "-c", "core.eol=lf", "worktree", "add", "--detach", "--quiet", worktree, baseCommit], { cwd: root, env: baseEnv, stdio: ["ignore", "pipe", "pipe"], timeout: 120000, maxBuffer: 16 * 1024 * 1024 });
    verifyLfFiles(worktree, opts.lfFiles);
    return handle;
  } catch (e) {
    try { handle.cleanup(); } catch (e2) {}
    throw new Error("scratch worktree setup failed: " + String((e.stderr && e.stderr.toString()) || e.message || e).trim());
  }
}
module.exports = { SCRATCH_PREFIX, MARKER, WT_SUBDIR, HISTORICAL_RAW_FILES, cleanupStale, createScratch, verifyLfFiles, listWorktrees, pidAlive, ensureBaseTreeBlobs };
