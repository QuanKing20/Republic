// Validate a built studio session before asking the owner to answer it: every pair, every image, every direction.
//
//   node tools/qa/art-director/verify-session.js
//
// It fails (exit 1) on a missing image, an identical pair (the candidate did nothing on that screen) or a decision that
// repeats another, which are the three ways a session can look complete and still waste the owner's attention.
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const ROOT = process.cwd();
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const dir = "qa-report/art-director/session";
const m = JSON.parse(fs.readFileSync(path.join(dir, "manifest.json"), "utf8"));
const studio = JSON.parse(fs.readFileSync(path.join(dir, "studio.json"), "utf8"));
const out = { comparisons: m.comparisons.length, screens: {}, problems: [] };
const byScreen = {};
for (const c of m.comparisons) {
  const a = path.resolve(ROOT, c.a), b = path.resolve(ROOT, c.b);
  if (!fs.existsSync(a) || !fs.existsSync(b)) { out.problems.push("missing image: " + c.a + " / " + c.b); continue; }
  const ba = fs.readFileSync(a), bb = fs.readFileSync(b);
  const same = sha(ba) === sha(bb);
  (byScreen[c.screen] = byScreen[c.screen] || []).push({ a: path.basename(c.a), b: path.basename(c.b), same, size: ba.length });
  if (same) out.problems.push("identical pair (variant did nothing): " + c.screen + " " + path.basename(c.b));
}
for (const [s, list] of Object.entries(byScreen)) {
  const baseNames = new Set(list.map(x => x.a));
  out.screens[s] = { pairs: list.length, baseImages: baseNames.size, variants: list.map(x => x.b), identical: list.filter(x => x.same).length };
}
// the studio page must show each pair once, and its own copies must exist
out.studioDecisions = studio.decisions.length;
let missingCopies = 0;
for (const d of studio.decisions) for (const side of ["left", "right"]) {
  const p = path.resolve(ROOT, d[side + "Path"]);
  if (!fs.existsSync(p) || sha(fs.readFileSync(p)) !== d[side + "Sha"]) missingCopies++;
}
out.missingOrChangedCopies = missingCopies;
out.duplicateDecisions = studio.decisions.length - new Set(studio.decisions.map(d => [d.leftSha, d.rightSha].sort().join(":"))).size;
out.sharedImageDesigns = new Set(studio.decisions.map(d => d.rightPath)).size;
console.log(JSON.stringify(out, null, 1));
const failed = out.problems.length || out.missingOrChangedCopies || out.duplicateDecisions;
process.exitCode = failed ? 1 : 0;
