"use strict";
// Provenance: what exactly was tested, by what, where and when. A report is only trustworthy if it can say which source it saw,
// and a publisher must be able to tell that the source has changed since (stale report). Hashes ignore line endings, so Windows
// (CRLF) and Linux (LF) checkouts of the same commit agree.
const fs = require("node:fs"), path = require("node:path"), os = require("node:os"), cp = require("node:child_process"), crypto = require("node:crypto");
const ROOT = path.resolve(__dirname, "../../..");
const TOOL_VERSION = 4; // bump when the meaning of a report changes (4: binary-safe hash, assets/tests/lockfiles in scope, missing paths recorded)

// Line endings are normalised only for files that are text; everything else (WebP portraits, scenes, PNG) is hashed as raw bytes.
// Decoding binary as UTF-8 maps every invalid byte sequence to U+FFFD, so two different images could produce the same hash.
const TEXT = /\.(?:js|cjs|mjs|json|html|css|md|txt|py|ya?ml|ps1|cmd|bat|svg|toml|lock)$/i;

function walk(dir, out, skip) {
  let ents; try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { out.push({ path: dir, problem: "unreadable-directory" }); return; }
  for (const e of ents.sort((a, b) => (a.name < b.name ? -1 : 1))) {
    if (skip && skip.test(e.name)) continue; const p = path.join(dir, e.name);
    if (e.isSymbolicLink()) out.push({ path: p, problem: "symlink" });
    else if (e.isDirectory()) walk(p, out, skip); else out.push({ path: p });
  }
}
/** every file a hash covers, in order, with a problem marker for anything that could not be read as a regular file */
function listFiles(parts, skip) {
  const files = [];
  for (const p of parts) {
    const a = path.isAbsolute(p) ? p : path.join(ROOT, p); let st;
    try { st = fs.lstatSync(a); } catch (e) { files.push({ path: a, problem: "missing" }); continue; }
    if (st.isSymbolicLink()) files.push({ path: a, problem: "symlink" }); else if (st.isDirectory()) walk(a, files, skip); else files.push({ path: a });
  }
  return files;
}
/**
 * content hash of a set of files/directories (relative to the repository root).
 * Absolute paths (the tests hash a temporary directory, which can be on another drive) are used as given.
 * Each entry is length-prefixed so file boundaries cannot be confused, and a missing, unreadable or symbolic-link path is
 * recorded in the hash instead of being skipped: a scope that silently shrinks must change the hash, not preserve it.
 */
function hashOf(parts, skip) {
  const h = crypto.createHash("sha256");
  for (const f of listFiles(parts, skip)) {
    const rel = path.relative(ROOT, f.path).replace(/\\/g, "/");
    let body, tag = "f";
    if (f.problem) { tag = f.problem; body = Buffer.alloc(0); }
    else { try { body = fs.readFileSync(f.path); } catch (e) { tag = "unreadable"; body = Buffer.alloc(0); } }
    if (tag === "f" && TEXT.test(rel)) body = Buffer.from(body.toString("utf8").replace(/\r\n/g, "\n"), "utf8");
    h.update(tag + ":" + Buffer.byteLength(rel) + ":" + rel + ":" + body.length + ":"); h.update(body); h.update("\n");
  }
  return h.digest("hex").slice(0, 16);
}
// the game itself (code, shipped art, the harness every test uses), and the QA tools and tests that judge it
// (a change in either makes an older report stale). assets/portraits_wip holds unshipped candidates and is not part of the game.
const GAME = ["src", "index.html", "assets/portraits", "assets/scenes", "tests/harness.js", "package.json"];
const QA = ["tools/qa", "tools/fuzz.js", "tools/soak.js", "tools/ci", "tools/orchestrator", "tests"];
const SKIP = /^(node_modules|\.git|qa-report|screens?|screenshots?|baselines|corpus-cache)$/;
const gameHash = () => hashOf(GAME, SKIP), qaHash = () => hashOf(QA, SKIP);
/** what each hash covers right now: file counts and any path that could not be hashed as a regular file */
function scope() {
  const one = parts => { const l = listFiles(parts, SKIP); return { paths: parts.slice(), files: l.filter(x => !x.problem).length, problems: l.filter(x => x.problem).map(x => path.relative(ROOT, x.path).replace(/\\/g, "/") + " (" + x.problem + ")") }; };
  return { game: one(GAME), qa: one(QA) };
}

function git(args) { try { return cp.execFileSync("git", args, { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch (e) { return ""; } }
function machine() {
  const host = crypto.createHash("sha256").update(os.hostname() + "|" + os.userInfo().username).digest("hex").slice(0, 8), c = os.cpus();
  return { id: host, os: os.platform() + " " + os.release(), arch: os.arch(), cpu: (c[0] && c[0].model || "?").replace(/\s+/g, " ").trim(), cores: c.length, ramGB: +(os.totalmem() / 2 ** 30).toFixed(1), node: process.version };
}
/** versions of the tools that drive the browser; a report made with another Playwright or Chromium is not the same experiment */
function toolVersions() {
  const v = {};
  for (const n of ["playwright", "playwright-core", "axe-core", "pngjs", "pixelmatch"]) { try { v[n] = require(n + "/package.json").version; } catch (e) { v[n] = null; } }
  return v;
}
/** snapshot of the tested tree; call once at the START of a run so a later edit cannot be mistaken for what was tested */
function capture(command) {
  const status = git(["status", "--porcelain", "--", ...GAME, ...QA]), head = git(["rev-parse", "HEAD"]);
  // git() answers "" when git fails or is missing. That used to read as "no changes" (dirty 0) next to commit "unknown": a run with no source control
  // claimed to be a clean checkout. With no commit the tree cannot be shown clean, so it counts as dirty (1) and says why.
  return { v: TOOL_VERSION, commit: head || "unknown", gitUnavailable: head ? undefined : true, short: git(["rev-parse", "--short", "HEAD"]) || "unknown", branch: git(["rev-parse", "--abbrev-ref", "HEAD"]) || "?",
    dirty: head ? (status ? status.split("\n").length : 0) : 1, gameHash: gameHash(), qaHash: qaHash(), tools: toolVersions(), machine: machine(), startedAt: new Date().toISOString(), command: command || process.argv.slice(1).join(" ") };
}
/** is a report still about the code in the working tree? */
function staleness(prov, now) {
  if (!prov || !prov.gameHash) return { stale: true, why: "the report carries no provenance (made by an older tool); run QA again" };
  const g = gameHash(), q = qaHash(), why = [];
  if (prov.v !== TOOL_VERSION) why.push(`the report was made by provenance version ${prov.v || "?"}, which hashed a different scope (now ${TOOL_VERSION})`);
  if (prov.gameHash !== g) why.push("the game source or shipped art (src/, index.html, assets/) changed after this report was made");
  if (prov.qaHash !== q) why.push("the QA tools or tests changed after this report was made");
  const age = (now || Date.now()) - Date.parse(prov.startedAt || 0); if (age > 24 * 3600e3) why.push(`the report is ${Math.round(age / 3600e3)} hours old`);
  return { stale: why.length > 0, why: why.join("; "), gameHash: g, qaHash: q };
}
module.exports = { capture, staleness, gameHash, qaHash, hashOf, scope, toolVersions, machine, git, ROOT, TOOL_VERSION, GAME, QA, SKIP };
