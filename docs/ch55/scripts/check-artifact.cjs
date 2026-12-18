"use strict";
// CH55 — independent re-hash of the extracted V8.4.1 payload against MANIFEST.json sha256 map.
// Usage: node docs/ch55/scripts/check-artifact.cjs <extractedRoot> [outJson]
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const root = path.resolve(process.argv[2] || "");
const m = JSON.parse(fs.readFileSync(path.join(root, "MANIFEST.json"), "utf8"));
const hashes = m.sha256 || {};
const listed = new Set(Object.keys(hashes));
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const files = walk(root).map(f => path.relative(root, f).split(path.sep).join("/"));
const missing = [], bad = [], unlisted = [];
for (const [rel, want] of Object.entries(hashes)) {
  const abs = path.join(root, rel);
  if (!fs.existsSync(abs)) { missing.push(rel); continue; }
  const got = crypto.createHash("sha256").update(fs.readFileSync(abs)).digest("hex");
  if (got !== want) bad.push({ rel, want, got });
}
for (const rel of files) if (rel !== "MANIFEST.json" && !listed.has(rel)) unlisted.push(rel);
const out = { schema: "republic-ch55-hash-audit/1", manifestRevision: m.revision, manifestSchema: m.schema, payloadFilesField: Array.isArray(m.payloadFiles) ? m.payloadFiles.length : null, listedHashes: listed.size, filesOnDisk: files.length, missing, bad, unlisted, ok: missing.length === 0 && bad.length === 0 && unlisted.length === 0 };
const json = JSON.stringify(out, null, 2) + "\n";
if (process.argv[3]) fs.writeFileSync(path.resolve(process.argv[3]), json);
console.log(JSON.stringify({ ok: out.ok, listed: out.listedHashes, files: out.filesOnDisk, missing: missing.length, bad: bad.length, unlisted }));
process.exit(out.ok ? 0 : 1);
