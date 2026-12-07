"use strict";
// Provenance: what exactly was tested, by what, where and when. A report is only trustworthy if it can say which source it saw,
// and a publisher must be able to tell that the source has changed since (stale report). Hashes ignore line endings, so Windows
// (CRLF) and Linux (LF) checkouts of the same commit agree.
const fs = require("node:fs"), path = require("node:path"), os = require("node:os"), cp = require("node:child_process"), crypto = require("node:crypto");
const ROOT = path.resolve(__dirname, "../../..");
const TOOL_VERSION = 3; // bump when the meaning of a report changes

function walk(dir, out, skip) {
  let ents; try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { return; }
  for (const e of ents.sort((a, b) => (a.name < b.name ? -1 : 1))) {
    if (skip && skip.test(e.name)) continue; const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out, skip); else out.push(p);
  }
}
/** content hash of a set of files/directories (relative to the repository root) */
function hashOf(parts, skip) {
  // Absolute paths (the tests hash a temporary directory, which can be on another drive) are used as given;
  // path.join would glue them onto the repository root and silently hash nothing.
  const files = []; for (const p of parts) { const a = path.isAbsolute(p) ? p : path.join(ROOT, p); try { fs.statSync(a).isDirectory() ? walk(a, files, skip) : files.push(a); } catch (e) { } }
  const h = crypto.createHash("sha256");
  for (const f of files) { h.update(path.relative(ROOT, f).replace(/\\/g, "/") + "\0"); h.update(fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n")); h.update("\0"); }
  return h.digest("hex").slice(0, 16);
}
// the game itself, and the QA tools that judge it (a change in either makes an older report stale)
const GAME = ["src", "index.html", "tests/harness.js"], QA = ["tools/qa", "tools/fuzz.js", "tools/soak.js"];
const SKIP = /^(node_modules|\.git|qa-report|screens?|screenshots?|baselines|corpus-cache)$/;
const gameHash = () => hashOf(GAME, SKIP), qaHash = () => hashOf(QA, SKIP);

function git(args) { try { return cp.execFileSync("git", args, { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch (e) { return ""; } }
function machine() {
  const host = crypto.createHash("sha256").update(os.hostname() + "|" + os.userInfo().username).digest("hex").slice(0, 8), c = os.cpus();
  return { id: host, os: os.platform() + " " + os.release(), arch: os.arch(), cpu: (c[0] && c[0].model || "?").replace(/\s+/g, " ").trim(), cores: c.length, ramGB: +(os.totalmem() / 2 ** 30).toFixed(1), node: process.version };
}
/** snapshot of the tested tree; call once at the START of a run so a later edit cannot be mistaken for what was tested */
function capture(command) {
  const status = git(["status", "--porcelain", "--", "src", "index.html", "tests/harness.js", "tools/qa"]);
  return { v: TOOL_VERSION, commit: git(["rev-parse", "HEAD"]) || "unknown", short: git(["rev-parse", "--short", "HEAD"]) || "unknown", branch: git(["rev-parse", "--abbrev-ref", "HEAD"]) || "?",
    dirty: status ? status.split("\n").length : 0, gameHash: gameHash(), qaHash: qaHash(), machine: machine(), startedAt: new Date().toISOString(), command: command || process.argv.slice(1).join(" ") };
}
/** is a report still about the code in the working tree? */
function staleness(prov, now) {
  if (!prov || !prov.gameHash) return { stale: true, why: "the report carries no provenance (made by an older tool); run QA again" };
  const g = gameHash(), q = qaHash(), why = [];
  if (prov.gameHash !== g) why.push("the game source (src/, index.html) changed after this report was made");
  if (prov.qaHash !== q) why.push("the QA tools changed after this report was made");
  const age = (now || Date.now()) - Date.parse(prov.startedAt || 0); if (age > 24 * 3600e3) why.push(`the report is ${Math.round(age / 3600e3)} hours old`);
  return { stale: why.length > 0, why: why.join("; "), gameHash: g, qaHash: q };
}
module.exports = { capture, staleness, gameHash, qaHash, hashOf, machine, git, ROOT, TOOL_VERSION };
