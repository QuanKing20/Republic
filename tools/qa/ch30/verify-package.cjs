"use strict";
// CH30 package provenance check: ZIP hash, manifest payload hashes, and Game/ equivalence to the exact Git revision.
// Read-only: never modifies the ZIP or the extraction.
const fs = require("fs"), path = require("path"), crypto = require("crypto"), cp = require("child_process");
const args = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith("--")).map(a => { const [k, ...v] = a.slice(2).split("="); return [k, v.join("=") || true]; }));
if (!args.zip || !args.extract || !args.out) { console.error("usage: verify-package.cjs --zip= --extract= --out= [--repo= --ref= --rev= --sha= --size=]"); process.exit(2); }
const sha = f => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");
const git = (...a) => cp.execFileSync("git", a, { cwd: args.repo, encoding: "utf8", maxBuffer: 64 * 1024 * 1024, stdio: ["ignore", "pipe", "pipe"] }).trim();
const walk = (dir, base = "") => { let out = []; for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const rel = path.join(base, e.name); if (e.isDirectory()) out = out.concat(walk(path.join(dir, e.name), rel)); else out.push(rel.split(path.sep).join("/")); } return out; };

const r = { when: new Date().toISOString(), zip: { path: args.zip, size: fs.statSync(args.zip).size, sha256: sha(args.zip) } };
if (args.size) r.zip.expectedSize = +args.size;
if (args.sha) r.zip.expectedSha256 = args.sha;
r.zip.match = (!args.size || r.zip.size === +args.size) && (!args.sha || r.zip.sha256 === args.sha);
if (args.ref) r.ref = { requested: args.ref, resolved: git("rev-parse", args.ref + "^{commit}") };

const extract = path.resolve(args.extract), m = JSON.parse(fs.readFileSync(path.join(extract, "MANIFEST.json"), "utf8"));
const s = fs.existsSync(path.join(extract, "SOURCES.json")) ? JSON.parse(fs.readFileSync(path.join(extract, "SOURCES.json"), "utf8")) : null;
const files = walk(extract);
let mismatched = [], nested = [];
for (const [k, h] of Object.entries(m.sha256)) {
  const p = path.join(extract, k);
  if (!fs.existsSync(p)) { mismatched.push({ file: k, error: "missing" }); continue; }
  const got = sha(p);
  if (got !== h) mismatched.push({ file: k, error: "hash", got, expected: h });
  if (k.toLowerCase().endsWith(".zip")) nested.push(k);
}
const recorded = new Set(Object.keys(m.sha256));
const unrecorded = files.filter(f => !recorded.has(f));
r.manifest = {
  schema: m.schema, revision: m.revision, expectedRevision: args.rev || null, revisionMatch: !args.rev || m.revision === args.rev,
  entry: m.entry, payloadFiles: m.payloadFiles, recordedHashes: Object.keys(m.sha256).length,
  extractedFiles: files.length, mismatched, nestedZips: nested, unrecorded,
  revisionCommitExists: (() => { try { git("cat-file", "-e", m.revision + "^{commit}"); return true; } catch (e) { return false; } })(),
};
if (s) r.sources = { schema: s.schema, name: s.name, status: s.status, base: s.base, predecessor: s.predecessor && s.predecessor.release, pins: s.pins && Object.keys(s.pins).length, pending: s.pending };

// Game/ equivalence to the exact Git revision tree (repo root is the build input; build.py patches a few documented files).
if (args.tree) {
  const tree = path.resolve(args.tree), gameFiles = files.filter(f => f.startsWith("Game/"));
  const exact = [], crlfOnly = [], contentDiff = [], absent = [];
  for (const f of gameFiles) {
    const rel = f.slice("Game/".length), tp = path.join(tree, rel);
    if (!fs.existsSync(tp) || !fs.statSync(tp).isFile()) { absent.push(rel); continue; }
    const a = fs.readFileSync(path.join(extract, f)), b = fs.readFileSync(tp);
    const hb = x => crypto.createHash("sha256").update(x).digest("hex");
    if (hb(a) === hb(b)) { exact.push(rel); continue; }
    if (a.toString("utf8").replace(/\r\n/g, "\n") === b.toString("utf8").replace(/\r\n/g, "\n")) { crlfOnly.push(rel); continue; }
    contentDiff.push({ file: rel, got: hb(a), git: hb(b) });
  }
  r.gitEquivalence = { tree, ref: args.ref || null, checked: gameFiles.length, exact: exact.length, crlfOnly: crlfOnly.length, contentDiff, absent };
}
fs.writeFileSync(args.out, JSON.stringify(r, null, 1));
console.log(JSON.stringify({ zipMatch: r.zip.match, revisionMatch: r.manifest.revisionMatch, recordedHashes: r.manifest.recordedHashes, mismatched: mismatched.length, unrecorded: unrecorded.length, nested: nested.length, git: r.gitEquivalence && { checked: r.gitEquivalence.checked, exact: r.gitEquivalence.exact, crlfOnly: r.gitEquivalence.crlfOnly, contentDiff: r.gitEquivalence.contentDiff.length, absent: r.gitEquivalence.absent.length } }));
const unexpectedUnrecorded = unrecorded.filter(f => f !== "MANIFEST.json");
process.exitCode = r.zip.match && r.manifest.revisionMatch && !mismatched.length && !nested.length && !unexpectedUnrecorded.length ? 0 : 1;
