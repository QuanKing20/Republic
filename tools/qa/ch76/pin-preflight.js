"use strict";
// CH76 package gate: fail-closed pinned object preflight (adds base CH73 to the CH71/CH73 exact pin/blob contract).
//
// Usage: node tools/qa/ch73/pin-preflight.js [--fetch]
//
// Git partial clones (actions/checkout filter: blob:none) hold commit/tree objects but not historical blobs. A build
// command such as `git show <pin>:<path>` then lazily asks the promisor remote for the blob; when the remote stalls,
// Git waits its own timeout (300s) and dies deep inside a build script. This preflight checks every pin the CH65 ->
// CH68 -> CH71 build chain needs with lazy fetching disabled (GIT_NO_LAZY_FETCH=1). With --fetch it acquires all
// missing pinned blobs explicitly by object id in bounded, non-interactive batches, then verifies presence and the
// recorded content hashes for the blobs the later overlays depend on.
//
// Exit codes: 0 ok; 2 PIN-PREFLIGHT INFRA (fetch/network failure, still missing after an explicit fetch);
//             3 PIN-PREFLIGHT SOURCE (pinned commit/path/hash does not match the recorded pin). Never prints or stores
//             credentials; it uses the existing origin URL without adding auth to output.
const fs = require("fs"), path = require("path"), cp = require("child_process"), crypto = require("crypto");
const ROOT = path.join(__dirname, "..", "..", "..");
const FETCH = process.argv.includes("--fetch");
const RETRIES = 2, FETCH_TIMEOUT_MS = 90000, BATCH = 32;

// Commits pinned by the build chain (CH65 -> CH68 -> CH71 plus the historical layers they verify).
const COMMITS = {
  ch76baseCh73: "0083e09ecdfc7b814cdbf8e7ca2107d84df38b62",
  ch73baseCh71: "8a1966860a54d6123f6b14f7053307e36a4493be",
  ch71baseCh68: "37e070bf14bc53ca61661eef3a16fde43b0700d5",
  ch70: "19a50c7c9c4f1849e65e666b36108f87f7e4c0a3",
  ch68BaseCh65: "45343068927caf75cd3f88b5952b7fbe9fad7aa0",
  ch74delta: "030478197cabe01faf363b2053718758cb69acda",
  ch67: "54a32f6c80e8f57573a4ba5810e571878ca22ff5",
  ch66: "a0131f98988112475cf1d1e230192e51ea3d0f32",
  ch63: "1a05550fe7d56157602e775a67295b3f81260a7a",
  ch61R1: "bcaaafd0f857ba99747239e6de187e2673faaf83",
  ch34: "7329462a4ae9f49b53a0fddbab5cd71c6bc6f83a"
};
// Every other historical commit pin referenced by the CH65 -> CH68 -> CH71 -> CH73 build scripts. A shallow checkout
// needs these commit/tree objects even when all pinned blobs are present, because the build chain runs git diff/show
// against them. They are fetched explicitly in bounded batches and checked fail-closed.
const BUILD_COMMITS = JSON.parse(fs.readFileSync(path.join(__dirname, "build-commits.json"), "utf8")).commits;
for (const sha of BUILD_COMMITS) {
  if (Object.values(COMMITS).includes(sha)) continue;
  let key = "buildPin"; for (let i = 1; Object.prototype.hasOwnProperty.call(COMMITS, key); i++) key = "buildPin" + i;
  COMMITS[key] = sha;
}
// Blobs with recorded content hashes (git blob id and LF-normalized sha256) verified after acquisition.
const CHECKED = [
  { label: "CH73 build source", commit: "ch76baseCh73", path: "tools/qa/ch73/build.js", gitBlob: "f6df1f5123c442ed5071f52038dd08e0bc47e145", sha256: "021ce69e78d905a1b5ce3baddd5b7f03d8be64db9d4ba1e95feebfc166ed2e8a" },
  { label: "CH73 package source", commit: "ch76baseCh73", path: "tools/qa/ch73/package.py", gitBlob: "fe2eee65033e8a319a2072dfc2310ed38a7827ae", sha256: "ccf0c3bd9cc922ba79a07ecc32717427ec22e994404906d643ff8d5324741fd7" },
  { label: "CH73 launcher", commit: "ch76baseCh73", path: "tools/qa/ch73/LAUNCH.html", gitBlob: "2f57007e4e08f1b35490d5a9f408729e8d99a0d6", sha256: "2fd749335f572322a604b9568f596c6a8be095b67dfc70e3b04e968f1f4d14ba" },
  { label: "CH73 package readme", commit: "ch76baseCh73", path: "tools/qa/ch73/PACKAGE-README.txt", gitBlob: "50841d1222b0b76ba0075a76c02d436486c6275f", sha256: "8b3c8c2e824cc983e9cd4f394b58b0c73f379643acbdf5f5cd4af696c4db304e" },
  { label: "CH73 keyboard JS", commit: "ch76baseCh73", path: "tools/qa/ch73/chamber-ch73.js", gitBlob: "29fea788a04b09f824c7e4203dedf409ebb28c32", sha256: "5b135431fc85a89ca872baef49e8a53dca7f381e42ecd258938c811730b6b661" },
  { label: "CH73 keyboard CSS", commit: "ch76baseCh73", path: "tools/qa/ch73/chamber-ch73.css", gitBlob: "878e3769ce881f6a768d3497c3c4fa00ddf997d8", sha256: "c06b635f3ccee4e5fb40b87f38004eab3247e0278d66a98fade80447bedf4eb6" },
  { label: "CH73 manifest", commit: "ch76baseCh73", path: "docs/ch73/manifest.json", gitBlob: "98e9b5451031b88df0b7610459df192c003156f0", sha256: "fded9f8aefdb83cdc404f87f5c2ab2b919c29555df42d4637ae7ca6bd4f2feb7" },
  { label: "CH34 office overlay CSS", commit: "ch34", path: "tools/qa/comparison-v8/chamber-office-national.css", gitBlob: "cd0bce41f575679b5d64921d6681357894346e43", sha256: "230b8e6d0b35e69ab693b63602df8987f79b08545729fbe7742e71a1247feab8" },
  { label: "CH34 office overlay JS", commit: "ch34", path: "tools/qa/comparison-v8/chamber-office-national.js", sha256: "e0c011c32b584a4915c247da06b983ad08a5f0cde57590593a3a9617a2f2fe49" },
  { label: "CH70 Chamber/History CSS", commit: "ch70", path: "tools/qa/comparison-v8_4_6/chamber-ch70.css", sha256: "e841d2cd7538b4dfc8b38487b89d0cf3a04ae99649ab53ea3b9d18600efe2e66" },
  { label: "CH70 Chamber/History JS", commit: "ch70", path: "tools/qa/comparison-v8_4_6/chamber-ch70.js", sha256: "41d36b46c1783d5389d670cd5b6bf52e1378ac5b720578f468273c533994bc30" }
];
// Base CH73 production runtime sources: the CH76 gate temporarily restores these pinned blobs to rebuild the frozen
// historical CH65 -> CH73 chain, then overlays the 16 corrected runtime files. Add them to the fail-closed check so a
// blob:none partial checkout fetches every one explicitly before any `git show <base>:<path>`.
const BASE_RUNTIME_SOURCES = [
  "src/alliance.js", "src/art.js", "src/courts.js", "src/econ.js", "src/economy.js", "src/energy.js", "src/exec.js",
  "src/justice.js", "src/lg-floor.css", "src/office.js", "src/policy.js", "src/politics.js", "src/sim.js",
  "src/stories.js", "src/story.js", "src/util.js"
];
for (const rel of BASE_RUNTIME_SOURCES) CHECKED.push({ label: "CH73 base runtime " + rel, commit: "ch76baseCh73", path: rel });
for (const rel of Object.keys(require("./live-revisions.json")))
  CHECKED.push({ label: "CH74 historical runtime " + rel, commit: "ch74delta", path: rel });
const bulk = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "ch71", "pins-blobs.json"), "utf8")).blobs;
const resolve = c => COMMITS[c] || c;
const ALL = new Map();
for (const b of [...CHECKED, ...bulk]) {
  const commit = resolve(b.commit);
  const key = commit + ":" + b.path;
  if (!ALL.has(key)) ALL.set(key, { commit, path: b.path, gitBlob: b.gitBlob || null, checked: CHECKED.some(c => resolve(c.commit) === commit && c.path === b.path) });
}
const CHECKED_SHA = CHECKED.map(c => ({ ...c, commit: resolve(c.commit) }));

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
// A commit fetch is a no-op when the commit/tree already exist (partial clone), so missing content must be requested
// by its own blob object id. All missing ids are requested explicitly in bounded batches; if a batch fetch fails or
// still misses objects, each missing object is retried with `git cat-file blob <oid>` (Git's single-object promisor
// request) under the same timeout. Every other Git command in preflight/builds runs with lazy fetching disabled.
function fetchBlobs(missing) {
  if (!FETCH) return { ok: false, why: "blob content missing and --fetch was not given" };
  let last = "";
  for (let i = 0; i < missing.length; i += BATCH) {
    const chunk = missing.slice(i, i + BATCH).map(x => x.oid);
    for (let a = 1; a <= RETRIES; a++) {
      try {
        cp.execFileSync("git", ["fetch", "--no-tags", "--no-write-fetch-head", "--no-filter", "origin", ...chunk], { cwd: ROOT, env: quietEnv, stdio: ["ignore", "pipe", "pipe"], timeout: FETCH_TIMEOUT_MS, maxBuffer: 32 * 1024 * 1024 });
        break;
      } catch (e) {
        const msg = String((e.stderr && e.stderr.toString()) || e.message || e).split(/\r?\n/).filter(Boolean).slice(-2).join(" | ");
        last = "batch fetch attempt " + a + "/" + RETRIES + " failed after " + (e.status === null ? "timeout/" + FETCH_TIMEOUT_MS + "ms" : "exit " + e.status) + ": " + msg;
        if (e.code === "ETIMEDOUT") last = "batch fetch attempt " + a + "/" + RETRIES + " timed out after " + FETCH_TIMEOUT_MS + "ms";
      }
    }
  }
  const still = missing.filter(x => !has(["cat-file", "-e", x.oid]));
  for (const x of still) {
    for (let a = 1; a <= RETRIES; a++) {
      try {
        cp.execFileSync("git", ["cat-file", "blob", x.oid], { cwd: ROOT, env: quietEnv, stdio: ["ignore", "ignore", "pipe"], timeout: FETCH_TIMEOUT_MS, maxBuffer: 16 * 1024 * 1024 });
        if (has(["cat-file", "-e", x.oid])) break;
      } catch (e) {
        const msg = String((e.stderr && e.stderr.toString()) || e.message || e).split(/\r?\n/).filter(Boolean).slice(-2).join(" | ");
        last = "object fetch attempt " + a + "/" + RETRIES + " for " + x.oid.slice(0, 12) + " failed after " + (e.status === null ? "timeout/" + FETCH_TIMEOUT_MS + "ms" : "exit " + e.status) + ": " + msg;
      }
    }
  }
  const failed = missing.filter(x => !has(["cat-file", "-e", x.oid]));
  return failed.length ? { ok: false, why: last || (failed.length + " pinned objects still missing after fetch"), failed: failed.map(x => x.oid) } : { ok: true, why: "fetched " + missing.length + " pinned object(s)" };
}

function fetchCommits(missing) {
  if (!FETCH) return { ok: false, why: "missing and --fetch was not given" };
  let last = "";
  for (let i = 0; i < missing.length; i += BATCH) {
    const chunk = missing.slice(i, i + BATCH).map(x => x.sha);
    for (let a = 1; a <= RETRIES; a++) {
      try {
        cp.execFileSync("git", ["fetch", "--no-tags", "--no-write-fetch-head", "--no-filter", "--depth=1", "origin", ...chunk], { cwd: ROOT, env: quietEnv, stdio: ["ignore", "pipe", "pipe"], timeout: FETCH_TIMEOUT_MS, maxBuffer: 16 * 1024 * 1024 });
        break;
      } catch (e) {
        const msg = String((e.stderr && e.stderr.toString()) || e.message || e).split(/\r?\n/).filter(Boolean).slice(-2).join(" | ");
        last = "commit batch fetch attempt " + a + "/" + RETRIES + " failed after " + (e.status === null ? "timeout/" + FETCH_TIMEOUT_MS + "ms" : "exit " + e.status) + ": " + msg;
      }
    }
  }
  const failed = missing.filter(x => !has(["cat-file", "-e", x.sha + "^{commit}"]));
  return failed.length ? { ok: false, why: last || (failed.length + " pinned commits still missing after fetch"), failed } : { ok: true, why: "fetched " + missing.length + " pinned commit(s)" };
}
const report = { mode: FETCH ? "fetch" : "check", commits: [], blobs: [], infra: [], source: [], fetched: 0 };
let exit = 0;
const missingCommits = [];
for (const [name, sha] of Object.entries(COMMITS)) {
  const present = has(["cat-file", "-e", sha + "^{commit}"]);
  report.commits.push({ name, sha, present, note: present ? "present" : "missing" });
  if (!present) missingCommits.push({ name, sha });
}
if (missingCommits.length) {
  const f = fetchCommits(missingCommits);
  if (f.ok) {
    report.fetched += missingCommits.length;
    for (const m of missingCommits) { const r = report.commits.find(x => x.sha === m.sha); if (r) { r.present = true; r.note = "fetched"; } }
  } else {
    const failed = f.failed || missingCommits;
    for (const m of failed) { const r = report.commits.find(x => x.sha === m.sha); if (r) r.note = "fetch failed: " + f.why; report.infra.push("commit " + m.name + " " + m.sha + ": " + f.why); }
    exit = 2;
  }
}
const missing = [], absentPath = [], checkedRows = [];
for (const [key, b] of ALL) {
  const oid = b.gitBlob || (() => { try { return run(["rev-parse", key]).toString().trim(); } catch (e) { return null; } })();
  if (!b.gitBlob) b.gitBlob = oid;
  if (!oid) { absentPath.push(key); continue; }
  if (has(["cat-file", "-e", oid])) { checkedRows.push({ ...b, present: true, note: "present " + oid.slice(0, 12) }); }
  else { missing.push({ ...b, oid }); checkedRows.push({ ...b, present: false, note: "missing " + oid.slice(0, 12) }); }
}
for (const key of absentPath) { report.source.push("path absent in pinned tree: " + key); exit = Math.max(exit, 3); }
if (missing.length) {
  const f = fetchBlobs(missing);
  if (f.ok) {
    report.fetched = missing.length;
    for (const m of missing) { const r = checkedRows.find(x => x.commit === m.commit && x.path === m.path); if (r) { r.present = true; r.note = "fetched " + m.oid.slice(0, 12); } }
  } else {
    report.infra.push("missing pinned blobs (" + missing.length + "): " + f.why);
    exit = 2;
    for (const m of missing) { const r = checkedRows.find(x => x.commit === m.commit && x.path === m.path); if (r) r.note = "fetch failed: " + f.why; }
  }
}
// Content hashes for the blobs the later overlays check directly.
for (const c of CHECKED_SHA) {
  const r = checkedRows.find(x => x.commit === c.commit && x.path === c.path);
  if (!r || !r.present) continue;
  let actualBlob = null, data = null;
  try { actualBlob = run(["rev-parse", c.commit + ":" + c.path]).toString().trim(); data = run(["show", c.commit + ":" + c.path]); } catch (e) {}
  const actualSha = data ? crypto.createHash("sha256").update(data.toString("utf8").replace(/\r\n/g, "\n")).digest("hex") : null;
  if (!data || (c.gitBlob && actualBlob !== c.gitBlob) || (c.sha256 && actualSha !== c.sha256)) {
    report.source.push("blob " + c.commit + ":" + c.path + " hash mismatch (blob " + actualBlob + ", sha256 " + actualSha + ")");
    exit = Math.max(exit, 3); r.present = false; r.note = "hash mismatch";
  } else r.note = "verified " + (actualBlob || actualSha.slice(0, 12));
}
for (const r of checkedRows) if (r.checked) report.blobs.push({ label: (CHECKED_SHA.find(c => c.commit === r.commit && c.path === r.path) || {}).label || r.path, commit: r.commit, path: r.path, present: r.present, note: r.note });
report.totalRequiredBlobs = ALL.size;
report.missingBefore = missing.length;
report.ok = exit === 0;
const kind = exit === 2 ? "PIN-PREFLIGHT INFRA" : exit === 3 ? "PIN-PREFLIGHT SOURCE" : "PIN-PREFLIGHT OK";
console.log(JSON.stringify({ kind, ...report, blobs: report.blobs.slice(0, 8) }, null, 1));
if (exit === 2) console.error("PIN-PREFLIGHT INFRA: pinned objects could not be acquired (network/timeout). No source pin was weakened. Re-run when the remote is reachable.");
if (exit === 3) console.error("PIN-PREFLIGHT SOURCE: pinned commit, path or content hash does not match the recorded pin. Fix pins/source before building.");
if (exit === 0) console.log("PIN-PREFLIGHT OK: " + report.commits.length + " pinned commits and " + report.totalRequiredBlobs + " pinned blobs present" + (report.fetched ? " (" + report.fetched + " acquired)" : "") + ".");
process.exit(exit);
