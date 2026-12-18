"use strict";
// CH71 package reliability: fail-closed pinned object preflight.
//
// Usage: node tools/qa/ch71/pin-preflight.js [--fetch]
//
// Git partial clones (actions/checkout filter: blob:none) hold commit/tree objects but not historical blobs. A build
// command such as `git show <pin>:<path>` then lazily asks the promisor remote for the blob; when the remote stalls,
// Git waits its own timeout (300s) and dies deep inside a build script. This preflight checks every pin the CH71
// build chain needs with lazy fetching disabled (GIT_NO_LAZY_FETCH=1). With --fetch it acquires a missing pinned
// commit/blob explicitly with a bounded, non-interactive fetch and then verifies the exact blob and content hash.
//
// Exit codes: 0 ok; 2 PIN-PREFLIGHT INFRA (fetch/network failure, still missing after an explicit fetch);
//             3 PIN-PREFLIGHT SOURCE (pinned commit/path/hash does not match the recorded pin). Never prints or stores
//             credentials; it uses the existing origin URL without adding auth to output.
const cp = require("child_process"), crypto = require("crypto");
const ROOT = require("path").join(__dirname, "..", "..", "..");
const FETCH = process.argv.includes("--fetch");
const RETRIES = 2, FETCH_TIMEOUT_MS = 90000;

// Commits pinned by the build chain (CH65 -> CH68 -> CH71 plus the historical layers they verify).
const COMMITS = {
  ch71baseCh68: "37e070bf14bc53ca61661eef3a16fde43b0700d5",
  ch70: "19a50c7c9c4f1849e65e666b36108f87f7e4c0a3",
  ch68BaseCh65: "45343068927caf75cd3f88b5952b7fbe9fad7aa0",
  ch67: "54a32f6c80e8f57573a4ba5810e571878ca22ff5",
  ch66: "a0131f98988112475cf1d1e230192e51ea3d0f32",
  ch63: "1a05550fe7d56157602e775a67295b3f81260a7a",
  ch61R1: "bcaaafd0f857ba99747239e6de187e2673faaf83",
  ch34: "7329462a4ae9f49b53a0fddbab5cd71c6bc6f83a"
};
// Blobs read directly by the build scripts (`git show <pin>:<path>`), with expected git blob id and LF-normalized sha256.
const BLOBS = [
  { label: "CH34 office overlay CSS", commit: "ch34", path: "tools/qa/comparison-v8/chamber-office-national.css", gitBlob: "cd0bce41f575679b5d64921d6681357894346e43", sha256: "230b8e6d0b35e69ab693b63602df8987f79b08545729fbe7742e71a1247feab8" },
  { label: "CH34 office overlay JS", commit: "ch34", path: "tools/qa/comparison-v8/chamber-office-national.js", gitBlob: null, sha256: "e0c011c32b584a4915c247da06b983ad08a5f0cde57590593a3a9617a2f2fe49" },
  { label: "CH67 Stories/Laws CSS", commit: "ch67", path: "tools/qa/comparison-v8_4_5/chamber-ch67.css", sha256: null },
  { label: "CH67 Stories/Laws JS", commit: "ch67", path: "tools/qa/comparison-v8_4_5/chamber-ch67.js", sha256: null },
  { label: "CH70 Chamber/History CSS", commit: "ch70", path: "tools/qa/comparison-v8_4_6/chamber-ch70.css", sha256: "e841d2cd7538b4dfc8b38487b89d0cf3a04ae99649ab53ea3b9d18600efe2e66" },
  { label: "CH70 Chamber/History JS", commit: "ch70", path: "tools/qa/comparison-v8_4_6/chamber-ch70.js", sha256: "41d36b46c1783d5389d670cd5b6bf52e1378ac5b720578f468273c533994bc30" }
];
// CH67 CSS/JS are hash-verified against the pin by the CH68 build; preflight only needs those blobs present.

const env = { ...process.env, GIT_NO_LAZY_FETCH: "1", GIT_TERMINAL_PROMPT: "0", GIT_ASKPASS: "echo" };
const run = (args, opts = {}) => cp.execFileSync("git", args, { cwd: ROOT, env, stdio: opts.stdio || ["ignore", "pipe", "pipe"], maxBuffer: 64 * 1024 * 1024, timeout: opts.timeout });
const has = args => { try { run(args, { stdio: "ignore" }); return true; } catch (e) { return false; } };
const quietEnv = { ...process.env, GIT_TERMINAL_PROMPT: "0", GIT_ASKPASS: "echo" };
delete quietEnv.GIT_NO_LAZY_FETCH;

function fetchPin(name, sha) {
  if (!FETCH) return { ok: false, why: "missing and --fetch was not given" };
  let last = "";
  for (let i = 1; i <= RETRIES; i++) {
    try {
      cp.execFileSync("git", ["fetch", "--no-tags", "--no-write-fetch-head", "--no-filter", "--depth=1", "origin", sha], { cwd: ROOT, env: quietEnv, stdio: ["ignore", "pipe", "pipe"], timeout: FETCH_TIMEOUT_MS, maxBuffer: 16 * 1024 * 1024 });
      return { ok: true, why: "fetched " + name + " (attempt " + i + ")" };
    } catch (e) {
      const msg = String((e.stderr && e.stderr.toString()) || e.message || e).split(/\r?\n/).filter(Boolean).slice(-2).join(" | ");
      last = "fetch attempt " + i + "/" + RETRIES + " for " + name + " failed after " + (e.status === null ? "timeout/" + FETCH_TIMEOUT_MS + "ms" : "exit " + e.status) + ": " + msg;
      if (e.code === "ETIMEDOUT") last = "fetch attempt " + i + "/" + RETRIES + " for " + name + " timed out after " + FETCH_TIMEOUT_MS + "ms";
    }
  }
  return { ok: false, why: last };
}
// A commit fetch is a no-op when the commit/tree already exist (partial clone), so missing content must be requested by
// its own object id. The tree entry is readable locally; `git cat-file blob <oid>` then asks the promisor remote for
// exactly that pinned blob (bounded), with lazy fetching disabled for every other command.
function fetchBlob(label, oid) {
  if (!FETCH) return { ok: false, why: "blob content missing and --fetch was not given" };
  let last = "";
  for (let i = 1; i <= RETRIES; i++) {
    try {
      cp.execFileSync("git", ["cat-file", "blob", oid], { cwd: ROOT, env: quietEnv, stdio: ["ignore", "ignore", "pipe"], timeout: FETCH_TIMEOUT_MS, maxBuffer: 16 * 1024 * 1024 });
      if (has(["cat-file", "-e", oid])) return { ok: true, why: "fetched blob " + oid.slice(0, 12) + " for " + label + " (attempt " + i + ")" };
    } catch (e) {
      const msg = String((e.stderr && e.stderr.toString()) || e.message || e).split(/\r?\n/).filter(Boolean).slice(-2).join(" | ");
      last = "blob fetch attempt " + i + "/" + RETRIES + " for " + label + " (" + oid.slice(0, 12) + ") " + (e.code === "ETIMEDOUT" ? "timed out after " + FETCH_TIMEOUT_MS + "ms" : "failed after exit " + e.status + ": " + msg);
    }
  }
  return { ok: false, why: last || "blob " + oid.slice(0, 12) + " still missing after fetch" };
}

const report = { mode: FETCH ? "fetch" : "check", commits: [], blobs: [], infra: [], source: [] };
let exit = 0;
for (const [name, sha] of Object.entries(COMMITS)) {
  let present = has(["cat-file", "-e", sha + "^{commit}"]);
  let note = present ? "present" : "missing";
  if (!present) {
    const f = fetchPin(name, sha);
    note = f.why;
    present = f.ok && has(["cat-file", "-e", sha + "^{commit}"]);
    if (!present) { (f.ok ? report.source : report.infra).push("commit " + name + " " + sha + ": " + f.why); exit = f.ok ? Math.max(exit, 3) : 2; }
  }
  report.commits.push({ name, sha, present, note });
}
for (const b of BLOBS) {
  const sha = COMMITS[b.commit];
  let present = has(["cat-file", "-e", sha + ":" + b.path]);
  let note = present ? "present" : "missing";
  if (!present) {
    // Resolve the pinned blob id from the tree (no content needed). If the commit is missing, fetch it first.
    let oid = null;
    try { oid = run(["rev-parse", sha + ":" + b.path]).toString().trim(); } catch (e) { oid = null; }
    if (!oid && !has(["cat-file", "-e", sha + "^{commit}"])) {
      const fc = fetchPin(b.commit, sha); note = fc.why;
      if (fc.ok && has(["cat-file", "-e", sha + "^{commit}"])) { try { oid = run(["rev-parse", sha + ":" + b.path]).toString().trim(); } catch (e) { oid = null; } }
      else { report.infra.push("commit " + b.commit + " for blob " + b.path + ": " + fc.why); exit = 2; report.blobs.push({ ...b, present: false, note }); continue; }
    }
    if (!oid) { report.source.push("path " + b.path + " absent in pinned commit " + b.commit); exit = Math.max(exit, 3); report.blobs.push({ ...b, present: false, note: "path absent in pinned tree" }); continue; }
    const f = fetchBlob(b.label, oid);
    note = f.why;
    present = f.ok && has(["cat-file", "-e", sha + ":" + b.path]);
    if (!present) { report.infra.push("blob " + b.commit + ":" + b.path + " (" + oid + "): " + f.why); exit = 2; report.blobs.push({ ...b, present: false, note }); continue; }
  }
  if (b.gitBlob || b.sha256) {
    let actualBlob = null, data = null;
    try {
      actualBlob = run(["rev-parse", sha + ":" + b.path]).toString().trim();
      data = run(["show", sha + ":" + b.path]);
    } catch (e) { /* handled below */ }
    const actualSha = data ? crypto.createHash("sha256").update(data.toString("utf8").replace(/\r\n/g, "\n")).digest("hex") : null;
    if (!data || (b.gitBlob && actualBlob !== b.gitBlob) || (b.sha256 && actualSha !== b.sha256)) {
      report.source.push("blob " + b.commit + ":" + b.path + " hash mismatch (blob " + actualBlob + ", sha256 " + actualSha + ")");
      exit = Math.max(exit, 3); present = false; note = "hash mismatch";
    } else note = "verified " + (actualBlob || actualSha.slice(0, 12));
  }
  report.blobs.push({ label: b.label, commit: b.commit, path: b.path, present, note });
}
report.ok = exit === 0;
const kind = exit === 2 ? "PIN-PREFLIGHT INFRA" : exit === 3 ? "PIN-PREFLIGHT SOURCE" : "PIN-PREFLIGHT OK";
console.log(JSON.stringify({ kind, ...report }, null, 1));
if (exit === 2) console.error("PIN-PREFLIGHT INFRA: pinned objects could not be acquired (network/timeout). No source pin was weakened. Re-run when the remote is reachable.");
if (exit === 3) console.error("PIN-PREFLIGHT SOURCE: pinned commit, path or content hash does not match the recorded pin. Fix pins/source before building.");
if (exit === 0) console.log("PIN-PREFLIGHT OK: " + report.commits.length + " pinned commits and " + report.blobs.length + " required blobs are present locally.");
process.exit(exit);
