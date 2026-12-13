"use strict";
// COURTS-GRAPHICS-CLOSURE — the owner's selection gallery for the Courts and Justice directions.
//
//   node tools/qa/art-director/courts-gallery.js [--record=QA/screenshots/courts-visual/courts-visual.json]
//
// Two pages, from one evidence record and nothing else:
//
//   * `gallery/index.html` — the blinded comparison studio (studio.js): the shipped screen against each direction,
//     two images at a time, A and B drawn from a seeded shuffle, no direction named until the owner has answered.
//     It exports one `verdicts.json`, which `review.js --import` turns into preference evidence.
//   * `gallery/compare.html` — the labelled contact sheet, for a reader who wants to see all four at once, with the
//     measurements that were actually taken (defects, worst contrast, type steps, warmth, token coverage).
//
// The record is the only input. A direction that is missing from the record cannot appear in either page, so the
// gallery cannot show a screen that was never rendered.

const fs = require("fs"), path = require("path"), crypto = require("crypto");
const studio = require("./studio");

const ROOT = path.join(__dirname, "..", "..", "..");
const arg = n => { const a = process.argv.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : null; };
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// One sentence per direction, written for the owner, not for the model.
const INTENT = {
  shipped: "The screen as it ships: a painted banner over a nine-card bench grid, the docket below the fold.",
  "bench-ledger": "The court as a bound record: paper, ink, a letterhead made of the painted chamber, the docket numbered and first.",
  "chamber-marble": "The courthouse as an elevation: a tall painted porch, engraved counts, nine stone plaques, a processional docket spine.",
  "docket-console": "The clerk's terminal: a one-line masthead, a monospaced measure rail, the docket as a table, the bench as chips.",
};

function main() {
  const record = JSON.parse(fs.readFileSync(path.resolve(ROOT, arg("record") || "QA/screenshots/courts-visual/courts-visual.json"), "utf8"));
  if (record.schema !== "republic.courts.visual/1") throw new Error("not a courts visual record: " + record.schema);
  const out = path.join(path.dirname(path.resolve(ROOT, arg("record") || "QA/screenshots/courts-visual/courts-visual.json")), "gallery");
  fs.mkdirSync(out, { recursive: true });

  const at = w => record.runs.filter(r => r.width === w);
  const byScreen = new Map();
  for (const r of at(1440)) {
    if (!byScreen.has(r.screen)) byScreen.set(r.screen, []);
    byScreen.get(r.screen).push(r);
  }

  // ---- 1. the blinded studio: shipped against each direction, screen by screen
  const comparisons = [];
  for (const [screen, runs] of byScreen) {
    const base = runs.find(r => r.variant === "shipped");
    if (!base) throw new Error("no shipped capture for " + screen);
    for (const r of runs) {
      if (r.variant === "shipped") continue;
      comparisons.push({ a: base.file, b: r.file, screen, note: "same game state, same revision" });
    }
  }
  const manifest = path.join(out, "manifest.json");
  fs.writeFileSync(manifest, JSON.stringify({ title: "Courts and Justice: which courtroom do you want?", comparisons }, null, 1) + "\n");
  const built = studio.build(manifest, out, { seed: 11, title: "Courts and Justice: which courtroom do you want?" });

  // The page must not carry the answer key: no direction name, no measurement, no path that names a variant.
  const page = fs.readFileSync(path.join(out, "index.html"), "utf8");
  const leaked = [...new Set(record.variants)].filter(v => page.includes(v));
  if (leaked.length) throw new Error("the studio page names a direction: " + leaked.join(", "));

  // ---- 2. the labelled contact sheet
  const widths = record.widths;
  const rows = [
    { label: "captures", get: v => String(record.runs.filter(r => r.variant === v).length) },
    { label: "layout defects", get: v => { const n = record.runs.filter(r => r.variant === v).reduce((a, r) => a + Object.values(r.defects).reduce((p, q) => p + q.length, 0), 0); return n ? n + " (see record)" : "0" } },
    { label: "worst body contrast", get: v => { const m = record.runs.filter(r => r.variant === v).flatMap(r => r.defects.lowContrast || []).reduce((a, x) => Math.min(a, x.ratio), 99); return m === 99 ? "≥ 4.5 : 1 everywhere it was measured" : m + " : 1" } },
    { label: "type steps (per capture)", get: v => [...new Set(record.runs.filter(r => r.variant === v).map(r => r.typography.measured ? r.typography.basis.find(b => b.key === "typeSteps").value : "—"))].join(", ") },
    { label: "warmth / luminance", get: v => { const r = record.runs.filter(x => x.variant === v); const f = k => (r.reduce((a, x) => a + x.features.measured[k], 0) / r.length).toFixed(3); return f("warmth") + " / " + f("meanLum"); } },
    { label: "brand-token coverage", get: v => (100 * record.runs.filter(x => x.variant === v).reduce((a, x) => a + x.features.materials.tokenCoverage, 0) / record.runs.filter(x => x.variant === v).length).toFixed(1) + "%" },
    { label: "docket in the first screen", get: v => { const r = record.runs.find(x => x.variant === v && x.screen === "courts-federal" && x.width === 1440); return r.layout.firstRecordInFirstScreen ? "yes, at " + r.layout.firstRecordY + " px" : "no, at " + r.layout.firstRecordY + " px"; } },
    { label: "page height at 1440", get: v => { const r = record.runs.find(x => x.variant === v && x.screen === "courts-federal" && x.width === 1440); return Math.round(r.layout.viewHeight) + " px"; } },
  ];
  const shots = /\/([^/]+)\/([^/]+)\.png$/;
  const cell = (v, screen) => {
    const r = record.runs.find(x => x.variant === v && x.screen === screen && x.width === 1440);
    return `<figure><a href="../${r.variant}/${screen}@1440.png"><img loading="lazy" src="../${r.variant}/${screen}@1440.png" alt="${esc(v + " · " + screen)}"></a><figcaption>${esc(v)}</figcaption></figure>`;
  };
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Courts and Justice — four directions</title>
<style>
:root{--slate:#0b1016;--ink:#141d26;--line:#25313d;--paper:#ece4d4;--dim:#8d99a6;--brass:#c9a24e}
*{box-sizing:border-box}
body{margin:0;background:var(--slate);color:var(--paper);font:15px/1.55 "Iowan Old Style","Palatino Linotype",Georgia,serif}
header{padding:20px 26px;border-bottom:1px solid var(--line)}
h1{font-size:20px;margin:0 0 4px}
header p{margin:0;color:var(--dim);font-size:13px;max-width:96ch}
main{padding:18px 26px 60px}
table{width:100%;border-collapse:collapse;margin:0 0 22px;font-size:13px}
th,td{text-align:left;padding:7px 10px;border-bottom:1px solid var(--line);vertical-align:top}
th{color:var(--dim);font-weight:400;font-size:11.5px;letter-spacing:.1em;text-transform:uppercase}
td:first-child,th:first-child{width:190px;color:var(--dim)}
.screen{margin:0 0 34px}
.screen h2{font-size:15px;margin:0 0 8px;color:var(--brass);font-weight:600;letter-spacing:.06em;text-transform:uppercase}
.grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}
figure{margin:0}
figure img{display:block;width:100%;border:1px solid var(--line);background:#fff}
figcaption{padding:6px 2px;font-size:12px;color:var(--dim)}
.note{border-left:2px solid var(--brass);padding:8px 12px;background:#111a22;font-size:13px;color:#c9d3dd;margin:18px 0}
a{color:#a9c8e0}
@media(max-width:1100px){.grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
</style></head><body>
<header><h1>Courts and Justice — four directions, one game state</h1>
<p>${esc(record.engine)} at ${widths.join(", ")} px wide. Each column is the same career, the same quarter and the same revision (${esc(record.target.revision.slice(0, 8))}), captured from the shipped game with one CSS overlay applied. Nothing under <code>src/</code> differs between the columns. This page names the directions; the blinded studio (<a href="index.html">index.html</a>) does not, and is the page to answer.</p></header>
<main>
<div class="note">Open <a href="index.html">the comparison studio</a> to choose. It shows two captures at a time without saying which is the shipped build, and exports one file of your verdicts.</div>
${rows.length ? `<table><thead><tr><th>measure</th>${record.variants.map(v => `<th>${esc(v)}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr><td>${esc(r.label)}</td>${record.variants.map(v => `<td>${esc(r.get(v))}</td>`).join("")}</tr>`).join("")}</tbody></table>` : ""}
${record.screens.map(s => `<section class="screen"><h2>${esc(s)}</h2><div class="grid">${record.variants.map(v => cell(v, s)).join("")}</div><p style="font-size:13px;color:#8d99a6;margin:8px 0 0">${esc(record.variants.map(v => v + ": " + (INTENT[v] || "")).join("  ·  "))}</p></section>`).join("")}
</main></body></html>`;
  fs.writeFileSync(path.join(out, "compare.html"), html);

  const result = {
    schema: "republic.courts.gallery/1",
    at: new Date().toISOString(),
    record: path.relative(ROOT, path.resolve(ROOT, arg("record") || "QA/screenshots/courts-visual/courts-visual.json")).split(path.sep).join("/"),
    revision: record.target.revision,
    studio: built,
    studioSha: sha(fs.readFileSync(path.join(out, "index.html"))),
    compare: "QA/screenshots/courts-visual/gallery/compare.html",
    compareSha: sha(fs.readFileSync(path.join(out, "compare.html"))),
    directions: record.variants.map(v => ({ variant: v, intent: INTENT[v] || null })),
    blinded: leaked.length === 0,
  };
  fs.writeFileSync(path.join(out, "gallery.json"), JSON.stringify(result, null, 1) + "\n");
  console.log(JSON.stringify(result, null, 1));
}

module.exports = { INTENT };
if (require.main === module) { try { main(); } catch (e) { console.error(e.message); process.exitCode = 1; } }
