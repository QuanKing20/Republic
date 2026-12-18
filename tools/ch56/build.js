// CH56: builds the separate Elections/Office comparison build from the exact production tree.
// Usage: node tools/ch56/build.js [outDir]     (default dist/ch56-comparison)
// Production files (index.html, src/*, assets/*) are READ ONLY. The build is a copy with a small, listed set of edits
// (comparison/ch56/patches.js) plus three overlay files. BUILD-MANIFEST.json records every hash so a reviewer can prove
// which files are byte-identical to production and which differ.
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const ROOT = path.join(__dirname, "..", "..");
const OVER = path.join(ROOT, "comparison", "ch56");
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
function walk(d, base = d, out = []) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p, base, out); else out.push(path.relative(base, p)); } return out; }
function build(outDir = path.join(ROOT, "dist", "ch56-comparison")) {
  fs.rmSync(outDir, { recursive: true, force: true }); fs.mkdirSync(outDir, { recursive: true });
  const files = ["index.html", ...walk(path.join(ROOT, "src")).map(f => "src/" + f.split(path.sep).join("/")), ...walk(path.join(ROOT, "assets")).map(f => "assets/" + f.split(path.sep).join("/"))];
  const prod = {}, text = {};
  for (const f of files) { const b = fs.readFileSync(path.join(ROOT, f)); prod[f] = sha(b); if (/^(index\.html|src\/(menu|ui)\.js)$/.test(f)) text[f] = b.toString("utf8"); }
  const patches = require(path.join(OVER, "patches.js")), applied = [];
  for (const p of patches) {
    const t = text[p.file]; if (t == null) throw new Error("patch target missing: " + p.file);
    const n = t.split(p.find).length - 1; if (n !== 1) throw new Error(`patch for ${p.file} must match exactly once, matched ${n}: ${p.find.slice(0, 60)}`);
    text[p.file] = t.replace(p.find, () => p.replace); applied.push({ file: p.file, find: p.find.slice(0, 70) });
  }
  const out = {};
  for (const f of files) {
    const dst = path.join(outDir, f); fs.mkdirSync(path.dirname(dst), { recursive: true });
    if (text[f] != null) fs.writeFileSync(dst, text[f]); else fs.copyFileSync(path.join(ROOT, f), dst);
    out[f] = sha(fs.readFileSync(dst));
  }
  const overlay = {};
  for (const [src, dst] of [["raceview.js", "src/raceview.js"], ["deskview.js", "src/deskview.js"], ["ch56.css", "src/ch56.css"]]) {
    const b = fs.readFileSync(path.join(OVER, src)); const d = path.join(outDir, dst); fs.mkdirSync(path.dirname(d), { recursive: true }); fs.writeFileSync(d, b); overlay[dst] = sha(b);
  }
  fs.writeFileSync(path.join(outDir, "COMPARISON-BUILD.txt"), "Republic CH56 comparison build. Elections and Office alternatives are OFF by default.\nOpen index.html, start or load a career, then Settings > Display > Elections screen / Office screen (comparison build).\nSettings are stored under the separate key rpsSetCh56; the production key rpsSet is never touched.\nNot for release: see BUILD-MANIFEST.json for exactly which files differ from production.\n");
  const changed = Object.keys(out).filter(f => out[f] !== prod[f]);
  const manifest = { production: { files: Object.keys(prod).length, identical: Object.keys(out).length - changed.length, changed }, patches: applied, overlay, hashes: { production: prod, build: out } };
  fs.writeFileSync(path.join(outDir, "BUILD-MANIFEST.json"), JSON.stringify(manifest, null, 1));
  return { outDir, changed, overlay: Object.keys(overlay), identical: manifest.production.identical, total: manifest.production.files };
}
module.exports = { build, ROOT, OVER };
if (require.main === module) { const r = build(process.argv[2] && path.resolve(process.argv[2])); console.log(JSON.stringify(r)); }
