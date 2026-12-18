"use strict";
// Build the versioned CH57 catalog v2 manifest from reviewed identities and copy accepted framed WebP
// stage files into tools/qa/ch57/portraits. Append-only: existing IDs are never replaced.
// Usage: node tools/qa/ch57/build-catalog.cjs <framed dir> [accepted comma list]
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const { hashBaseIndex } = require("./catalog-hash.cjs");
const root = path.join(__dirname, "..", "..", "..");
const framed = path.resolve(process.argv[2] || path.join(root, "qa-report", "ch57", "run-pilot", "framed"));
const acceptedArg = (process.argv[3] || "").trim();
const identities = JSON.parse(fs.readFileSync(path.join(__dirname, "identities.json"), "utf8"));
const accepted = acceptedArg ? new Set(acceptedArg.split(",")) : new Set(identities.map(x => x.id));
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const baseIndexBuf = fs.readFileSync(path.join(root, "assets", "portraits", "index.js"));
const baseIndex = baseIndexBuf.toString("utf8");
const baseHash = hashBaseIndex(baseIndexBuf);
const baseCount = (baseIndex.match(/"i":"/g) || []).length;
const added = [], assets = {}, missing = [], bad = [];
for (const id of accepted) {
  const spec = identities.find(x => x.id === id); if (!spec) { bad.push("unknown " + id); continue; }
  const m = spec.meta;
  const stages = "abcde", ages = [28, 42, 57, 72, 85];
  for (let i = 0; i < 5; i++) {
    const name = id + stages[i] + ".webp";
    const from = path.join(framed, id + "-" + ages[i] + ".webp");
    if (!fs.existsSync(from)) { missing.push(name); continue; }
    const buf = fs.readFileSync(from);
    if (buf.length < 10000) bad.push("suspiciously small " + name);
    const to = path.join(__dirname, "portraits", name);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.writeFileSync(to, buf);
    assets[name] = { bytes: buf.length, sha256: sha(buf) };
  }
  if (missing.length) continue;
  added.push({ i: id, g: m.g, sk: m.sk, hc: m.hc, fh: m.fh, gl: m.gl, b: [0, 1, 2, 3, 4], n: 5 });
}
if (missing.length) { console.error("Missing framed stages:", missing.slice(0, 8)); process.exit(1); }
if (bad.length) { console.error("Rejected assets:", bad); process.exit(1); }
const manifestCandidates = [path.join(root, "docs", "ch57", "portrait-manifest.json"), path.join(root, "qa-report", "ch57", "run-pilot", "manifest.json")];
let provenance = {};
for (const manifestPath of manifestCandidates) {
  try { const m = JSON.parse(fs.readFileSync(manifestPath, "utf8")); provenance = { factoryVersion: m.factory_version, framingMode: m.framing_mode, factorySha256: m.factory_script_sha256, generatedUtc: m.generated_utc }; break; } catch (e) {}
}
const cat = {
  schema: "republic-portrait-catalog/2",
  version: 2, baseVersion: 1, baseCount,
  baseIndexSha256: baseHash.sha256,
  baseIndexGitBlob: baseHash.gitBlob,
  baseIndexHashMode: "canonical-lf",
  baseIndexSha256LegacyCrlf: "845beb2399ca42eee0d10f0328d21b75a615e47661ce73e1c447e2e4c81a597a",
  added,
  provenance: Object.assign({ pipeline: "existing local V6 factory (SDXL base + IP-Adapter, offline cache); age stages img2img", acceptedFrom: [...accepted], reviewStatus: "author visual review completed; independent review and owner selection pending" }, provenance),
  assets
};
if (baseCount !== 100) { console.error("Expected 100 base identities, got " + baseCount); process.exit(1); }
fs.writeFileSync(path.join(__dirname, "catalog-v2.json"), JSON.stringify(cat, null, 2));
console.log(JSON.stringify({ accepted: added.map(e => e.i), assets: Object.keys(assets).length, bytes: Object.values(assets).reduce((s, a) => s + a.bytes, 0), catalog: "tools/qa/ch57/catalog-v2.json" }, null, 2));
