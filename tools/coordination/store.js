"use strict";
// Where the registry lives. A store only reads and writes text with an optimistic version; the Registry class decides what is allowed.
//   FileStore  a JSON file on this computer. Authority "local": fine for trying things out, never for acceptance.
//   GitStore   one file on a dedicated branch of the shared remote (an orphan branch with no game code). Every environment that can `git push` can use it.
//              The write is a normal (never forced) push of one new commit on top of the commit that was read, so Git itself is the compare-and-swap:
//              if anyone else pushed first, the push is rejected, nothing is lost, and the caller re-reads and re-applies its change against the new state.
//              Each update is one commit, so the branch history is also the audit log.
const fs = require("node:fs"), path = require("node:path"), os = require("node:os"), cp = require("node:child_process"), crypto = require("node:crypto");
const { Registry, CoordError } = require("./registry"), { redact } = require("../qa/lab/redact");
/** Per-user data directory (cache of the shared registry, hook spool): %LOCALAPPDATA% on Windows, ~/.cache elsewhere. Never inside the repository. */
const dataDir = () => path.join(process.env.REPUBLIC_COORD_HOME || process.env.LOCALAPPDATA || path.join(os.homedir(), ".cache"), "republic-coordination");
/** `origin` -> the URL configured in the working repository; anything that looks like a URL or path is used as given. */
function resolveRemote(name, cwd, git = "git") {
  if (!/^[A-Za-z0-9._-]+$/.test(name || "")) return name;
  try { const u = cp.execFileSync(git, ["config", "--get", `remote.${name}.url`], { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], windowsHide: true }).trim(); if (u) return u; } catch (e) { }
  fail("NO_REMOTE", `this repository has no remote named "${name}"; use --store=git:<url>#<branch>`);
}
/** `scheme://user[:password]@host`: a credential in a URL ends up in process lists, git config, error text and logs. */
const CRED_URL = /^[a-z][a-z0-9+.-]*:\/\/[^/?#@\s]+@/i;
/** HTTP authentication for git without a credential in the URL or arguments: a per-host extra header supplied through git's environment (GIT_CONFIG_COUNT/KEY/VALUE, git 2.31+).
 *  Only https remotes get it, and only for their own host, so the token cannot be sent anywhere else. */
function authEnv(remote, token) {
  const m = /^https:\/\/([^/?#@\s:]+)(?::\d+)?\//i.exec(String(remote || "")); if (!token || !m) return {};
  return { GIT_CONFIG_COUNT: "1", GIT_CONFIG_KEY_0: `http.https://${m[1].toLowerCase()}/.extraheader`, GIT_CONFIG_VALUE_0: "AUTHORIZATION: basic " + Buffer.from("x-access-token:" + token).toString("base64") };
}
const fail = (code, msg, d) => { throw new CoordError(code, msg, d); };
const sha = s => crypto.createHash("sha1").update(s).digest("hex");
const sleepSync = ms => { if (ms > 0) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); };

class FileStore {
  constructor(file, o = {}) { this.file = path.resolve(file); this.desc = "file:" + path.basename(file); this.clock = o.clock || Date.now; }
  authority(r) { return { kind: "local", store: this.desc, version: r.version }; }
  read() { let text; try { text = fs.readFileSync(this.file, "utf8"); } catch (e) { fail("NO_STORE", "no registry file at " + path.basename(this.file)); } return { text, version: sha(text), fetchedAt: new Date(this.clock()).toISOString() }; }
  write(text, expected) {
    const lock = this.file + ".lock"; try { fs.writeFileSync(lock, String(process.pid), { flag: "wx" }); } catch (e) { if (e.code !== "EEXIST") throw e; let age = 0; try { age = Date.now() - fs.statSync(lock).mtimeMs; } catch (x) { } if (age < 30000) fail("LOCKED", "the registry file is being written by another process; retry"); fs.rmSync(lock, { force: true }); return this.write(text, expected); }
    try { const cur = fs.existsSync(this.file) ? sha(fs.readFileSync(this.file, "utf8")) : null; if (expected && cur !== expected) fail("REV_CONFLICT", "the registry file changed since it was read"); const tmp = this.file + "." + process.pid + ".tmp"; fs.writeFileSync(tmp, text); fs.renameSync(tmp, this.file); return { version: sha(text) }; }
    finally { fs.rmSync(lock, { force: true }); }
  }
}

/** Why a git command failed. A lost race is a CONFLICT (retry); a refusal that will never succeed is DENIED (do not retry). Phrases, not bare numbers: commit ids contain "403". */
const DENIED = /permission denied|access denied|denied by|protected branch|not allowed to push|authentication failed|could not read username|unauthorized|\bHTTP 40[13]\b|\berror: 40[13]\b|\b403 forbidden|insufficient permission|forbidden/i;
function classify(err) {
  if (/cannot lock ref|failed to update ref|non-fast-forward|fetch first|stale info|\[rejected\]|\[remote rejected\].*(failed to update|fetch first)/i.test(err) && !DENIED.test(err)) return "REV_CONFLICT";
  if (/Unable to create .*\.lock|shallow file has changed|another git process/i.test(err)) return "LOCKED";
  if (/couldn't find remote ref|no such ref|does not match any|unknown revision|not a valid object/i.test(err)) return "NO_STORE";
  if (DENIED.test(err)) return "PUSH_DENIED"; if (/rejected/i.test(err)) return "REV_CONFLICT"; return "UNREACHABLE";
}
class GitStore {
  /** remote: a git remote name or URL. branch: the dedicated registry branch. cacheDir: a private bare repository used only to speak to the remote. */
  constructor(o) {
    this.remote = o.remote; if (CRED_URL.test(String(o.remote || ""))) fail("CREDENTIAL_IN_URL", "the remote URL contains a user name or token; remove it and give the token through REPUBLIC_COORD_TOKEN instead (it is passed to git in its environment, never in the URL or the command line)");
    this.lockWaitMs = o.lockWaitMs == null ? 25000 : o.lockWaitMs; this.token = o.token || process.env.REPUBLIC_COORD_TOKEN || ""; this.branch = o.branch || "coordination/registry"; this.file = o.file || "registry.json"; this.git = o.git || "git"; this.timeout = o.timeoutMs || 30000; this.clock = o.clock || Date.now;
    this.cache = path.resolve(o.cacheDir || path.join(dataDir(), sha(this.remote + "#" + this.branch).slice(0, 12)));
    this.ref = "refs/remotes/coord/" + this.branch; this.author = o.author || { name: "republic-coordination", email: "coordination@users.noreply.github.com" };
    this.desc = "git:" + redact(this.remote) + "#" + this.branch + ":" + this.file; this.remoteDirect = !!o.cwdRemote;
  }
  authority(r) { return { kind: r.stale ? "cache" : "remote", store: this.desc, version: r.version, fetchedAt: r.fetchedAt }; }
  _run(args, o = {}) {
    try { return cp.execFileSync(this.git, ["--git-dir=" + this.cache, ...args], { encoding: "utf8", input: o.input, maxBuffer: 64 << 20, timeout: this.timeout, windowsHide: true, stdio: ["pipe", "pipe", "pipe"], env: { ...process.env, GIT_TERMINAL_PROMPT: "0", GIT_AUTHOR_NAME: this.author.name, GIT_AUTHOR_EMAIL: this.author.email, GIT_COMMITTER_NAME: this.author.name, GIT_COMMITTER_EMAIL: this.author.email, ...authEnv(this.remote, this.token), ...(o.env || {}) } }).trim(); }
    catch (e) { const err = redact(String(e.stderr || e.message)).trim(), x = new CoordError(classify(err), err.split("\n")[0].slice(0, 200) || "git failed", { stderr: err.slice(0, 400) }); throw x; }
  }
  /** Several commands on one computer (two sessions, a scheduled task, a hook) share this private cache repository. Git's own locks then fail with confusing errors
   *  ("shallow file has changed", "Unable to create ...lock"), so cache operations take turns through one lock file (created exclusively; a lock older than 60 s is a crashed
   *  process and is removed). This guards the local cache only; correctness across computers still comes from the non-forced push. */
  _locked(fn) {
    fs.mkdirSync(this.cache, { recursive: true }); const lock = path.join(this.cache, "coord.lock"), t0 = Date.now(); let fd, n = 0;
    for (;;) {
      try { fd = fs.openSync(lock, "wx"); fs.writeSync(fd, `${process.pid} ${Date.now()}`); break; }
      catch (e) { if (e.code !== "EEXIST") throw e; try { if (Date.now() - fs.statSync(lock).mtimeMs > 60000) { fs.unlinkSync(lock); continue; } } catch (x) { continue; }
        if (Date.now() - t0 > this.lockWaitMs) fail("LOCKED", "another coordination command on this computer is using the cache; try again in a moment"); sleepSync(15 + parseInt(sha(process.pid + ":" + n++).slice(0, 3), 16) % 60); }
    }
    try { return fn(); } finally { try { fs.closeSync(fd); } catch (e) { } try { fs.unlinkSync(lock); } catch (e) { } }
  }
  _ensure() { if (!fs.existsSync(path.join(this.cache, "HEAD"))) { fs.mkdirSync(this.cache, { recursive: true }); cp.execFileSync(this.git, ["init", "--bare", "-q", this.cache], { stdio: "ignore", windowsHide: true }); } }
  _stamp(at) { try { fs.writeFileSync(path.join(this.cache, "coord-fetched.json"), JSON.stringify({ at })); } catch (e) { } }
  _stamped() { try { return JSON.parse(fs.readFileSync(path.join(this.cache, "coord-fetched.json"), "utf8")).at; } catch (e) { return null; } }
  /** Fetch the branch tip and return the file. With offlineOk, a failed fetch falls back to the last copy (marked stale; it can never accept anything). */
  read(o = {}) { return this._locked(() => this._read(o)); }
  _read(o = {}) {
    this._ensure();
    if (o.cacheOnly) { let v; try { v = this._run(["rev-parse", "--verify", "-q", this.ref]); } catch (e) { fail("NO_STORE", "no cached copy of the shared registry yet; run sync once"); } return { text: this._run(["show", `${v}:${this.file}`]), version: v, fetchedAt: this._stamped(), stale: true }; }
    try { this._run(["fetch", "-q", "--no-tags", "--depth=1", this.remote, `+refs/heads/${this.branch}:${this.ref}`]); }
    catch (e) { if (e.code === "NO_STORE") fail("NO_STORE", `the shared registry branch "${this.branch}" does not exist yet; an owner creates it once with: store-init --confirm`); if (!o.offlineOk) throw e; let v; try { v = this._run(["rev-parse", "--verify", "-q", this.ref]); } catch (x) { throw e; } return { text: this._run(["show", `${v}:${this.file}`]), version: v, fetchedAt: this._stamped(), stale: true }; }
    const at = new Date(this.clock()).toISOString(), v = this._run(["rev-parse", "--verify", this.ref]); this._stamp(at);
    let text; try { text = this._run(["show", `${v}:${this.file}`]); } catch (e) { fail("NO_STORE", `${this.file} is missing on branch ${this.branch}`); }
    return { text: text.endsWith("\n") ? text : text + "\n", version: v, fetchedAt: at, stale: false };
  }
  _commit(text, parent, message, at) {
    const blob = this._run(["hash-object", "-w", "--stdin"], { input: text }), idx = path.join(this.cache, "idx." + process.pid + "." + Date.now()), env = { GIT_INDEX_FILE: idx };
    try { if (parent) this._run(["read-tree", parent], { env }); this._run(["update-index", "--add", "--cacheinfo", `100644,${blob},${this.file}`], { env }); const tree = this._run(["write-tree"], { env });
      const d = new Date(at || this.clock()).toISOString(); return this._run(["commit-tree", tree, ...(parent ? ["-p", parent] : []), "-m", String(message || "update").slice(0, 200)], { env: { GIT_AUTHOR_DATE: d, GIT_COMMITTER_DATE: d } }); }
    finally { fs.rmSync(idx, { force: true }); }
  }
  write(text, expected, message, at) { return this._locked(() => this._write(text, expected, message, at)); }
  _write(text, expected, message, at) {
    this._ensure(); if (!expected) fail("NO_STORE", "write needs the version that was read"); const c = this._commit(text, expected, message, at);
    this._run(["push", "-q", this.remote, `${c}:refs/heads/${this.branch}`]); try { this._run(["update-ref", this.ref, c]); } catch (e) { } return { version: c };
  }
  /** One-time creation of the branch. Refuses if it exists (the push is not a force). */
  init(text, message) { return this._locked(() => this._init(text, message)); }
  _init(text, message) { this._ensure(); if (this._run(["ls-remote", "--heads", this.remote, `refs/heads/${this.branch}`])) fail("STORE_EXISTS", `branch ${this.branch} already exists; nothing was changed`); const c = this._commit(text, null, message || "initialise coordination registry"); try { this._run(["push", "-q", this.remote, `${c}:refs/heads/${this.branch}`]); } catch (e) { if (e.code === "REV_CONFLICT") fail("STORE_EXISTS", `branch ${this.branch} already exists; nothing was changed`); throw e; } return { version: c }; }
}

/** Read, apply `fn` to the fresh registry, write back. If another writer got in first the change is re-applied to the NEW state (so a lost race becomes a normal refusal such as LEASE_HELD). */
function update(store, fn, o = {}) {
  const retries = o.retries == null ? 8 : o.retries; let attempt = 0;
  for (;;) {
    const r = store.read(o), reg = Registry.parse(r.text, { authority: store.authority(r), ...(o.registryOpts || {}) }), before = reg.rev;
    const result = fn(reg); if (reg.rev === before) return { result, written: false, rev: before, attempts: attempt + 1 };
    try { const w = store.write(reg.text(), r.version, o.message || lastEvent(reg), o.at); return { result, written: true, rev: reg.rev, version: w.version, attempts: attempt + 1 }; }
    catch (e) { if (e.code !== "REV_CONFLICT" && e.code !== "LOCKED" || attempt >= retries) throw e; attempt++; sleepSync(Math.min(1000, 40 * 2 ** attempt) + (parseInt(sha(process.pid + ":" + attempt).slice(0, 4), 16) % 60)); }
  }
}
const lastEvent = reg => { const e = reg.toJSON().events.slice(-1)[0]; return e ? `${e.type} ${e.task || ""} ${e.actor ? "by " + e.actor : ""}`.trim() : "update"; };
/** Read-only view with the same authority labelling (never writes). */
function view(store, o = {}) { const r = store.read({ offlineOk: true, ...o }); return Registry.parse(r.text, { authority: store.authority(r) }); }
module.exports = { authEnv, CRED_URL, FileStore, GitStore, update, view, classify, dataDir, resolveRemote };
