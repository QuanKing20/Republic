"use strict";
// CH73 package gate helpers: exact pin acquisition and genuine package verification, fail-closed.
const fs = require("fs"), path = require("path"), cp = require("child_process"), crypto = require("crypto");
const sha256 = b => crypto.createHash("sha256").update(b).digest("hex");
const gitEnv = { ...process.env, GIT_NO_LAZY_FETCH: "1", GIT_TERMINAL_PROMPT: "0", GIT_ASKPASS: "echo" };
const fetchEnv = { ...process.env, GIT_TERMINAL_PROMPT: "0", GIT_ASKPASS: "echo" };
delete fetchEnv.GIT_NO_LAZY_FETCH;

function requirePin(repo, sha, opt = {}) {
  if (!/^[0-9a-f]{40}$/.test(String(sha || ""))) throw new Error("PIN-PREFLIGHT SOURCE: invalid commit pin " + sha);
  const has = () => { try { cp.execFileSync("git", ["cat-file", "-e", sha + "^{commit}"], { cwd: repo, env: gitEnv, stdio: "ignore", timeout: 30000 }); return true; } catch (e) { return false; } };
  if (has()) return { ok: true, present: true, sha };
  if (!opt.fetch) throw new Error("PIN-PREFLIGHT SOURCE: missing pinned commit " + sha + " (explicit fetch required)");
  let last = "";
  for (let i = 1; i <= 2; i++) {
    try {
      cp.execFileSync("git", ["fetch", "--no-tags", "--no-write-fetch-head", "--no-filter", "--depth=1", "origin", sha], { cwd: repo, env: fetchEnv, stdio: ["ignore", "pipe", "pipe"], timeout: 90000, maxBuffer: 16 * 1024 * 1024 });
      if (has()) return { ok: true, present: true, fetched: true, sha };
      last = "fetch completed but commit is still absent";
    } catch (e) { last = String((e.stderr && e.stderr.toString()) || e.message || e).split(/\r?\n/).filter(Boolean).slice(-2).join(" | "); }
  }
  throw new Error("PIN-PREFLIGHT INFRA: could not fetch pinned commit " + sha + ": " + last);
}

function verifyPackage(repo, zipRel, expectedSha, expectedBytes) {
  const p = path.resolve(repo, zipRel);
  if (!fs.existsSync(p) || !fs.statSync(p).isFile()) throw new Error("PACKAGE GATE: missing package ZIP " + zipRel + " (run node tools/qa/ch73/ci-package-gate.js --prepare)");
  const b = fs.readFileSync(p), got = sha256(b);
  if (!b.length) throw new Error("PACKAGE GATE: empty package ZIP " + zipRel);
  if (!/^[0-9a-f]{64}$/.test(String(expectedSha || ""))) throw new Error("PACKAGE GATE: invalid expected SHA-256 for " + zipRel);
  if (got !== expectedSha) throw new Error("PACKAGE GATE: corrupt package ZIP " + zipRel + " sha256 " + got + " != " + expectedSha);
  if (expectedBytes != null && b.length !== expectedBytes) throw new Error("PACKAGE GATE: package size mismatch for " + zipRel + " (" + b.length + " != " + expectedBytes + ")");
  return { ok: true, zip: zipRel, bytes: b.length, sha256: got };
}

// Shallow checkouts give fetched pins objects but no ancestry path, which breaks merge-base --is-ancestor in the
// build chain. Unshallow explicitly and fail closed with bounded retries; a complete clone is a no-op.
function ensureAncestry(repo, opt = {}) {
  let shallow = false;
  try { shallow = cp.execFileSync("git", ["rev-parse", "--is-shallow-repository"], { cwd: repo, env: gitEnv, encoding: "utf8", timeout: 30000 }).trim() === "true"; } catch (e) { throw new Error("PIN-PREFLIGHT SOURCE: cannot inspect repository history: " + e.message); }
  if (!shallow) return { ok: true, shallow: false, unshallowed: false };
  if (opt.fetch === false) throw new Error("PIN-PREFLIGHT SOURCE: shallow checkout needs full ancestry (run explicit fetch)");
  let last = "";
  for (let i = 1; i <= 2; i++) {
    try {
      cp.execFileSync("git", ["fetch", "--no-tags", "--unshallow", "origin"], { cwd: repo, env: fetchEnv, stdio: ["ignore", "pipe", "pipe"], timeout: opt.timeout || 180000, maxBuffer: 16 * 1024 * 1024 });
      const now = cp.execFileSync("git", ["rev-parse", "--is-shallow-repository"], { cwd: repo, env: gitEnv, encoding: "utf8", timeout: 30000 }).trim();
      if (now === "false") return { ok: true, shallow: false, unshallowed: true };
      last = "repository is still shallow after fetch";
    } catch (e) { last = String((e.stderr && e.stderr.toString()) || e.message || e).split(/\r?\n/).filter(Boolean).slice(-2).join(" | "); }
  }
  throw new Error("PIN-PREFLIGHT INFRA: could not fetch full ancestry from origin: " + last);
}

module.exports = { sha256, requirePin, verifyPackage, ensureAncestry };
