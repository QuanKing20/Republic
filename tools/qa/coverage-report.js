// Builds the desktop visual coverage report from two screenshot runs (baseline and
// current), so coverage is a fact rather than a claim: which workspace was captured at
// which width, what each capture measured, and what is still wrong.
// Usage: node tools/qa/coverage-report.js --before=DIR --after=DIR [--out=FILE]
const fs = require("fs"), path = require("path");
const arg = (n, d = "") => (process.argv.find(a => a.startsWith("--" + n + "=")) || "--" + n + "=" + d).split("=").slice(1).join("=");
const ROOT = path.join(__dirname, "..", "..");
const BEFORE = path.resolve(ROOT, arg("before", "QA/screenshots/screens/before4"));
const AFTER = path.resolve(ROOT, arg("after", "QA/screenshots/screens/after5"));
const OUT = path.resolve(ROOT, arg("out", "QA/desktop-visual-pass/coverage.md"));

const read = d => {
  const f = path.join(d, "capture-report.json");
  if (!fs.existsSync(f)) throw new Error("no capture report in " + d);
  return JSON.parse(fs.readFileSync(f, "utf8"));
};
const b = read(BEFORE), a = read(AFTER);
const key = c => c.screen + "@" + c.width;
const map = r => new Map(r.captures.map(c => [key(c), c]));
const B = map(b), A = map(a);
const widths = [...new Set(a.captures.map(c => c.width))].sort((x, y) => y - x);
const screens = [...new Set(a.captures.map(c => c.screen))];
const bad = c => !!c && (c.overflowX || c.broken.length || c.obscured.length || c.lowContrastCount > 0 || c.weakControls > 0);
const cell = c => c ? (bad(c) ? "fail" : "pass") : "—";

let covered = 0, total = 0, failing = [];
const rows = screens.map(s => {
  const cells = widths.map(w => { total++; const c = A.get(s + "@" + w); if (c) covered++; if (bad(c)) failing.push(s + " @" + w); return cell(c); });
  const hb = widths.map(w => (B.get(s + "@" + w) || {}).pageHeight), ha = widths.map(w => (A.get(s + "@" + w) || {}).pageHeight);
  return { s, cells, heights: widths.map((w, i) => (hb[i] && ha[i] ? hb[i] + "→" + ha[i] : "—")).join(" / ") };
});

const md = [];
md.push("# Desktop visual coverage — all workspaces\n");
md.push(`Baseline report: \`${path.relative(ROOT, BEFORE).replace(/\\/g, "/")}\`  `);
md.push(`Current report: \`${path.relative(ROOT, AFTER).replace(/\\/g, "/")}\`  `);
md.push(`Revision: \`${(a.revision || "").slice(0, 7)}\` · seed ${a.seed} · portrait ${a.portrait} · generated ${a.generated}\n`);
md.push("A capture passes when it has no horizontal overflow, no broken image, no interactive control trapped under the fixed quarter bar, no resolved text-contrast failure and no control that cannot be told from the surface it sits on.\n");
md.push("| Workspace | " + widths.map(w => w + " px").join(" | ") + " | Page height (before → after) |");
md.push("|---|" + widths.map(() => "---").join("|") + "|---|");
for (const r of rows) md.push(`| ${r.s} | ${r.cells.join(" | ")} | ${r.heights} |`);
md.push("");
md.push(`**Coverage:** ${covered} of ${total} workspace/width captures present (${screens.length} workspaces × ${widths.length} widths).`);
md.push(`**Page errors:** ${a.errors.length ? a.errors.join("; ") : "none"}.`);
md.push(`**Failing captures:** ${failing.length ? failing.join(", ") : "none"}.`);
const pending = a.captures.reduce((n, c) => n + (c.pending || 0), 0);
md.push(`**Images pending at capture time (lazy, below the fold):** ${pending}. These are not counted as defects; only an image that finished decoding with no pixels is.`);
md.push("");
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, md.join("\n"));
console.log(md.slice(-8).join("\n"));
console.log("wrote", path.relative(ROOT, OUT));
process.exitCode = failing.length || covered < total ? 1 : 0;
