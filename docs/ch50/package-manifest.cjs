"use strict";
// CH50 independent manifest/payload check on a fresh extraction.
// Usage: node docs/ch50/package-manifest.cjs <extractRoot> <out.json>
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const [, , rootArg, outFile] = process.argv;
if (!rootArg || !outFile) { console.error("usage: node docs/ch50/package-manifest.cjs <extractRoot> <out.json>"); process.exit(2); }
const root = path.resolve(rootArg);
const m = JSON.parse(fs.readFileSync(path.join(root, "MANIFEST.json"), "utf8"));
const s = JSON.parse(fs.readFileSync(path.join(root, "SOURCES.json"), "utf8"));
const sha = f => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");
const entries = Object.entries(m.sha256 || {});
let missing = 0, bad = 0; const badList = [];
for (const [rel, want] of entries) {
  const fp = path.join(root, rel);
  if (!fs.existsSync(fp)) { missing++; badList.push({ rel, reason: "missing" }); continue; }
  const got = sha(fp);
  if (got !== want) { bad++; badList.push({ rel, want, got }); }
}
// every payload file outside MANIFEST/SOURCES itself that is in manifest directory tree? list top-level files not in manifest
const allFiles = [];
(function walk(dir) { for (const d of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, d.name); if (d.isDirectory()) walk(p); else allFiles.push(path.relative(root, p).replace(/\\/g, "/")); } })(root);
const unlisted = allFiles.filter(f => f !== "MANIFEST.json" && f !== "SOURCES.json" && !(f in m.sha256));
const out = { schema: "republic-ch50-manifest-check/1", root, manifestSchema: m.schema, revision: m.revision, entry: m.entry,
  sourcesSchema: s.schema, sourcesName: s.name, sourcesKeys: Object.keys(s), manifestSha256: sha(path.join(root, "MANIFEST.json")), sourcesSha256: sha(path.join(root, "SOURCES.json")),
  hashesChecked: entries.length, missing, bad, badList: badList.slice(0, 10), fileCountOnDisk: allFiles.length, unlistedCount: unlisted.length, unlistedSample: unlisted.slice(0, 10),
  ok: missing === 0 && bad === 0 && unlisted.length === 0 && entries.length > 0 };
fs.mkdirSync(path.dirname(path.resolve(outFile)), { recursive: true });
fs.writeFileSync(outFile, JSON.stringify(out, null, 2) + "\n");
console.log(JSON.stringify(out));
process.exitCode = out.ok ? 0 : 1;
