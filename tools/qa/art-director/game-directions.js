"use strict";
// GAME-WIDE-VISUAL-INTELLIGENCE — the gate and the sheet for the alternative directions of one weak workspace.
//
//   node tools/qa/art-director/game-directions.js [--record=QA/screenshots/game-lines/game-directions.json]
//                                                [--defects=QA/screenshots/game-lines/defects.json]
//                                                [--gallery=QA/screenshots/game-lines/gallery]
//
// Three CSS overlays were written for the Laws workspace, which the game-wide audit measured weakest: 743 characters
// on the first screen, four identical documents with dead space between them, no control to press. This tool does not
// rank them by taste. It applies the same three tests the Courts lane applies to a direction:
//
//   1. no defect: zero technical findings and zero budget findings, from the same detectors the rest of the game is
//      measured with;
//   2. inside the comfort budget: near-white area, mean luminance and dark ground, from comfort.js's GATE;
//   3. not a recolour: the composition distance between two directions on the same screen (SSIM and a difference
//      hash). A pair that reads as the same picture makes both non-competitive, and each names the other.
//
// A direction that fails stays on the sheet with its reason. Nothing here selects a design: the owner judges, and no
// number in this file outranks that.

const fs = require("fs"), path = require("path");
const P = require("./perceptual");
const { luminance, GATE } = require("./comfort");

const ROOT = path.join(__dirname, "..", "..", "..");
const arg = n => { const a = process.argv.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : null; };
const round = (v, d = 4) => (v == null || !isFinite(v) ? null : Math.round(v * 10 ** d) / 10 ** d);
const rel = p => path.relative(ROOT, p).split(path.sep).join("/");

function main() {
  const dir = path.resolve(ROOT, "QA/screenshots/game-lines");
  const recordPath = path.resolve(ROOT, arg("record") || path.join(dir, "game-directions.json"));
  const defectsPath = path.resolve(ROOT, arg("defects") || path.join(dir, "defects.json"));
  const galleryDir = path.resolve(ROOT, arg("gallery") || path.join(dir, "gallery"));
  if (!fs.existsSync(recordPath)) throw new Error("no capture record: " + rel(recordPath) + " (run game-survey.js with --variants)");
  if (!fs.existsSync(defectsPath)) throw new Error("no findings: " + rel(defectsPath) + " (run defects.js on the same record)");
  const record = JSON.parse(fs.readFileSync(recordPath, "utf8"));
  const findings = JSON.parse(fs.readFileSync(defectsPath, "utf8"));

  const screens = [...new Set(record.runs.map(r => r.screen))];
  const out = { schema: "republic.game.directions/1", at: new Date().toISOString(),
    record: { file: rel(recordPath), revision: record.target.revision, dirty: record.target.dirty, sha256: findings.record.sha256 },
    gate: { ...GATE, distinct: "ssim < 0.72 or dhash > 22 against every other direction", defects: "zero technical and zero budget findings" },
    screens: [], note: "No direction is selected here. The gate rejects a direction that is broken, too bright or a recolour; it does not choose one. The owner's eye decides." };

  for (const screen of screens) {
    const runs = record.runs.filter(r => r.screen === screen);
    if (runs.length < 2) throw new Error(screen + " has " + runs.length + " variant(s); a directions record needs shipped plus at least one direction");
    const directions = runs.map(run => {
      const buf = fs.readFileSync(path.join(ROOT, run.file));
      const f = luminance(buf);
      const found = findings.screens.find(s => s.screen === screen && s.variant === run.variant);
      if (!found) throw new Error("no findings for " + screen + "/" + run.variant);
      const kinds = k => found.findings.filter(x => x.kind === k);
      const reasons = [];
      if (kinds("technical").length) reasons.push(kinds("technical").length + " technical finding(s): " + kinds("technical").map(x => x.code).join(", "));
      if (kinds("budget").length) reasons.push(kinds("budget").length + " budget finding(s): " + kinds("budget").map(x => x.code).join(", "));
      if (f.bright95 > GATE.bright95) reasons.push("near-white " + Math.round(f.bright95 * 100) + " % > " + Math.round(GATE.bright95 * 100) + " %");
      if (f.mean > GATE.meanLum) reasons.push("mean luminance " + f.mean + " > " + GATE.meanLum);
      if (f.dark15 < GATE.dark15) reasons.push("dark ground " + Math.round(f.dark15 * 100) + " % < " + Math.round(GATE.dark15 * 100) + " %");
      return { variant: run.variant, file: run.file, full: run.full, sha256: run.sha256,
        luminance: { mean: f.mean, median: f.median, p95: f.p95, bright85: f.bright85, bright95: f.bright95, dark15: f.dark15 },
        type: found.measures.type, content: found.measures.content,
        findings: found.findings.map(x => ({ code: x.code, kind: x.kind, severity: x.severity, message: x.message })),
        counts: found.counts, reasons, competitive: reasons.length === 0 };
    });
    // Composition distance between directions of the same screen. The shipped screen is in the matrix too: a direction
    // that renders the shipped composition is a recolour whatever its palette says.
    const pairs = [];
    for (let i = 0; i < directions.length; i++) for (let j = i + 1; j < directions.length; j++) {
      const A = fs.readFileSync(path.join(ROOT, directions[i].file)), B = fs.readFileSync(path.join(ROOT, directions[j].file));
      const p = P.compare(A, B);
      pairs.push({ a: directions[i].variant, b: directions[j].variant, ssim: p.ssim, dhash: p.dhash, histogram: p.histogram,
        distinct: p.ssim < 0.72 || p.dhash > 22 });
    }
    for (const d of directions) {
      const near = pairs.filter(p => (p.a === d.variant || p.b === d.variant) && !p.distinct)
        .map(p => p.a === d.variant ? p.b : p.a);
      d.nearDuplicateOf = [...new Set(near)];
      if (near.length) { d.competitive = false; d.reasons.push("reads as the same composition as " + d.nearDuplicateOf.join(", ")); }
    }
    // Every act title and effect line must survive the overlay. The record's shipped capture is the reference; a
    // direction may set less type, but it may not delete the record.
    const shipped = directions.find(d => d.variant === "shipped");
    for (const d of directions) {
      d.keepsContent = !shipped || d.content.chars >= shipped.content.chars * 0.9;
      if (!d.keepsContent) { d.competitive = false; d.reasons.push("the overlay removes content: " + d.content.chars + " characters against the shipped " + shipped.content.chars); }
    }
    const distinctPairs = pairs.filter(p => p.distinct).length;
    out.screens.push({ screen, directions,
      summary: { directions: directions.length - 1, competitive: directions.filter(d => d.variant !== "shipped" && d.competitive).map(d => d.variant),
        rejected: directions.filter(d => d.variant !== "shipped" && !d.competitive).map(d => ({ variant: d.variant, reasons: d.reasons })),
        distinctPairs, pairs: pairs.length,
        meanPairSsim: round(pairs.reduce((a, p) => a + p.ssim, 0) / (pairs.length || 1)) },
      pairs });
  }

  fs.mkdirSync(galleryDir, { recursive: true });
  fs.mkdirSync(path.dirname(path.join(dir, "directions.json")), { recursive: true });
  fs.writeFileSync(path.join(dir, "directions.json"), JSON.stringify({ ...out, gallery: rel(path.join(galleryDir, "directions.html")) }, null, 1) + "\n");

  // ---- the sheet ---------------------------------------------------------------------------------------------------
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const img = p => "../" + path.relative(path.join(ROOT, "QA/screenshots/game-lines"), path.join(ROOT, p)).split(path.sep).join("/");
  const rows = out.screens.map(s => {
    const shipped = s.directions.find(d => d.variant === "shipped");
    const cards = s.directions.map(d => `
      <article class="dir ${d.competitive ? "ok" : "no"}">
        <div class="shots">
          <a href="${esc(img(d.file))}"><img src="${esc(img(d.file))}" alt="${esc(d.variant)}: first screen"></a>
          <a class="full" href="${esc(img(d.full))}">whole page</a>
        </div>
        <div class="meta">
          <h3>${esc(d.variant)}${d.variant === "shipped" ? " <span class='tag ref'>reference</span>" : ""}</h3>
          <p class="verdict">${d.variant === "shipped" ? "the shipped page, for comparison" : d.competitive ? "passes every gate" : "held back"}
            ${d.reasons.length ? `<span class="why">— ${esc(d.reasons.join("; "))}</span>` : ""}</p>
          <dl>
            <div><dt>mean luminance</dt><dd>${d.luminance.mean}</dd></div>
            <div><dt>near-white &gt; 0.95</dt><dd>${(d.luminance.bright95 * 100).toFixed(2)} %</dd></div>
            <div><dt>dark ground &lt; 0.15</dt><dd>${(d.luminance.dark15 * 100).toFixed(0)} %</dd></div>
            <div><dt>type steps</dt><dd>${d.type.steps}</dd></div>
            <div><dt>characters</dt><dd>${d.content.chars}</dd></div>
            <div><dt>findings</dt><dd>${d.findings.length ? d.findings.map(f => esc(f.code)).join(", ") : "none"}</dd></div>
          </dl>
          ${d.findings.length ? `<ul class="notes">${d.findings.map(f => `<li><b>${esc(f.kind)}</b> ${esc(f.message)}</li>`).join("")}</ul>` : ""}
        </div>
      </article>`).join("");
    const matrix = s.pairs.map(p => `<tr><td>${esc(p.a)}</td><td>${esc(p.b)}</td><td>${p.ssim}</td><td>${p.dhash}</td><td>${p.distinct ? "distinct" : "same composition"}</td></tr>`).join("");
    return `<section>
      <h2>${esc(s.screen)}</h2>
      <p class="lede">${s.summary.competitive.length} of ${s.summary.directions} directions clear every gate.
        ${s.summary.rejected.length ? "Held back: " + esc(s.summary.rejected.map(r => r.variant).join(", ")) + "." : "None held back."}
        Mean composition distance between two columns: SSIM ${s.summary.meanPairSsim}.</p>
      <div class="grid">${cards}</div>
      <details><summary>composition distance, every pair</summary>
        <table><thead><tr><th>a</th><th>b</th><th>SSIM</th><th>difference hash</th><th>verdict</th></tr></thead><tbody>${matrix}</tbody></table>
      </details>
    </section>`;
  }).join("");

  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Laws — three directions</title>
<style>
  :root{color-scheme:dark}
  body{margin:0;padding:28px 34px 60px;background:#12151a;color:#e7e2d6;font:15px/1.55 "Segoe UI",system-ui,sans-serif}
  h1{font:400 28px/1.2 "Iowan Old Style",Georgia,serif;margin:0 0 6px;color:#f3ead7}
  .intro{max-width:96ch;color:#c3cbd4;margin:0 0 8px}
  .intro b{color:#e9d7a8}
  a{color:#e0bd66}
  nav{margin:14px 0 22px;font-size:13.5px}
  section{margin:30px 0 0;border-top:1px solid #2a3038;padding-top:18px}
  h2{font:400 21px/1.2 "Iowan Old Style",Georgia,serif;margin:0 0 4px;color:#f3ead7;text-transform:capitalize}
  .lede{color:#aab4c0;margin:0 0 16px;font-size:13.5px}
  .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(520px,1fr));gap:18px}
  .dir{display:grid;grid-template-columns:300px minmax(0,1fr);gap:16px;padding:12px;background:#171b21;border:1px solid #2b3138;border-left:3px solid #3c434c}
  .dir.ok{border-left-color:#7fae7a}.dir.no{border-left-color:#b06a5c}
  .shots img{width:300px;height:auto;display:block;border:1px solid #2f353d;background:#0c0f13}
  .shots .full{display:inline-block;margin-top:6px;font-size:12px}
  .meta h3{margin:0 0 4px;font:600 15px/1.3 "Segoe UI",system-ui,sans-serif;color:#f0e6d2}
  .tag{font-size:10px;letter-spacing:.14em;text-transform:uppercase;padding:2px 6px;border:1px solid #4a525c;color:#b9c3ce;margin-left:6px}
  .verdict{margin:0 0 10px;font-size:13px;color:#c8d1da}
  .why{display:block;color:#e2a99b;margin-top:3px}
  dl{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px 12px;margin:0}
  dl div{min-width:0}
  dt{font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:#8f99a4}
  dd{margin:0;font-variant-numeric:tabular-nums;color:#e7e2d6;font-size:13.5px}
  .notes{margin:8px 0 0;padding-left:16px;font-size:12.5px;color:#c8d1da}
  .notes b{color:#e0bd66;font-weight:600;text-transform:uppercase;font-size:10px;letter-spacing:.1em;margin-right:6px}
  details{margin-top:14px}
  summary{cursor:pointer;color:#aab4c0;font-size:13px}
  table{border-collapse:collapse;margin-top:8px;font-size:12.5px;width:auto}
  th,td{text-align:left;padding:4px 14px 4px 0;border-bottom:1px solid #242a31;font-variant-numeric:tabular-nums}
  th{color:#8f99a4;font-weight:600;font-size:10.5px;letter-spacing:.08em;text-transform:uppercase}
  footer{margin-top:36px;font-size:12.5px;color:#8f99a4;max-width:96ch}
</style></head><body>
<h1>Laws — three directions</h1>
<p class="intro">The Laws workspace measured weakest in the game-wide audit: four identical documents, a lot of dead
space, and nothing to press. Three overlays were written for it, each with a different layout model: a
<b>card catalogue</b>, a <b>printed statute</b> and a <b>ruled register</b>. None of them changes the game, and none of
them is chosen here.</p>
<p class="intro">A direction reaches this sheet only if it renders with no technical defect, stays inside the comfort
budget (no more than ${Math.round(GATE.bright95 * 100)} % near-white, mean luminance at or below ${GATE.meanLum}, at
least ${Math.round(GATE.dark15 * 100)} % dark ground), keeps the record's text, and reads as a different composition
from the others.</p>
<nav><a href="../../game-survey/gallery/index.html">← the game-wide audit</a> ·
<a href="../../game-survey/gallery/bench.html">the defect bench</a> ·
${esc(rel(recordPath))} (${esc(record.target.revision || "uncommitted").slice(0, 8)}, ${record.target.dirty ? "dirty tree" : "clean tree"})</nav>
${rows}
<footer>Truth here is measured: luminance on the capture, findings from the same detectors used on every other screen,
composition distance between two captures of the same page. The owner's preference is the only verdict that selects a
direction, and no measurement on this page replaces it.</footer>
</body></html>`;
  fs.writeFileSync(path.join(galleryDir, "directions.html"), html);

  for (const s of out.screens) {
    console.log("screen", s.screen);
    for (const d of s.directions) console.log("  " + d.variant.padEnd(18), "mean", String(d.luminance.mean).padEnd(7),
      "bright95", String(d.luminance.bright95).padEnd(7), "dark15", String(d.luminance.dark15).padEnd(6),
      "chars", String(d.content.chars).padStart(5), "steps", String(d.type.steps).padStart(2), d.competitive ? "competitive" : "HELD BACK " + d.reasons.join("; "));
    console.log("  pairs", s.summary.distinctPairs + "/" + s.summary.pairs, "distinct · mean SSIM", s.summary.meanPairSsim);
  }
  console.log("wrote", rel(path.join(dir, "directions.json")), "and", rel(path.join(galleryDir, "directions.html")));
}

module.exports = { main };
if (require.main === module) { try { main(); } catch (e) { console.error(e.stack || e.message); process.exitCode = 1; } }
