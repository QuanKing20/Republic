"use strict";
// COURTS-VISUAL-GALLERY — visual comfort and composition, measured from the captures.
//
//   node tools/qa/art-director/comfort.js [--record=QA/screenshots/courts-visual/courts-directions.json]
//                                        [--out=QA/screenshots/courts-visual/comfort.json]
//
// The owner's report was concrete: too bright, and not enough variation. Both are measurable on the captures:
//
//   * brightness — the share of the frame above 0.85 and above 0.95 relative luminance, the mean and the 95th
//     percentile, so "a large white surface" becomes a number with a budget;
//   * comfort — the text contrast the region instrument already measured, plus the share of pixels below 0.15;
//   * density — records above the fold, rows on the page, controls, and the height a player must scroll;
//   * composition — how far apart two directions sit on the same screen, by SSIM and difference hash. Two directions
//     that rank close on the same measure are recolours, and the page says so.
//
// A direction is *competitive* only when it clears every gate. The studio shows competitive directions; the rejected
// ones stay in the record with the reason, so the gallery cannot quietly drop a candidate that was merely ugly.
//
// Nothing here reads a DOM or calls a model: it reads the PNGs the record names and the numbers the record already
// measured.

const fs = require("fs"), path = require("path");
const { decode } = require("../visual/png.js");
const P = require("./perceptual");

const ROOT = path.join(__dirname, "..", "..", "..");
const arg = n => { const a = process.argv.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : null; };
const round = (v, d = 4) => (v == null || !isFinite(v) ? null : Math.round(v * 10 ** d) / 10 ** d);

// The budget. It is a design constraint, not a law: 4 % of the frame may be near-white and the mean must stay under
// 0.42, which admits a medium-tone sheet and rejects a white page. The dark floor is deliberately low: a slate or olive
// direction is a legitimate answer to glare, and a gate that demanded a black frame would reject the very directions
// the brief asked for. It only catches a frame with no ground at all.
const GATE = { bright95: 0.04, meanLum: 0.42, dark15: 0.15, contrast: 4.2 };

function luminance(buf) {
  const { w, h, data } = decode(buf);
  const hist = new Float64Array(50);
  let sum = 0, n = 0, b85 = 0, b95 = 0, d15 = 0;
  for (let o = 0; o < w * h * 4; o += 4) {
    const L = (0.2126 * data[o] + 0.7152 * data[o + 1] + 0.0722 * data[o + 2]) / 255;
    sum += L; n++;
    if (L > 0.85) b85++;
    if (L > 0.95) b95++;
    if (L < 0.15) d15++;
    hist[Math.min(49, Math.floor(L * 50))]++;
  }
  let acc = 0, p50 = 1, p95 = 1;
  for (let i = 0; i < 50; i++) {
    acc += hist[i] / n;
    if (acc >= 0.5 && p50 === 1) p50 = (i + 0.5) / 50;
    if (acc >= 0.95) { p95 = (i + 0.5) / 50; break; }
  }
  return { size: [w, h], mean: round(sum / n), median: round(p50), p95: round(p95),
    bright85: round(b85 / n), bright95: round(b95 / n), dark15: round(d15 / n) };
}

function main() {
  const recordPath = path.resolve(ROOT, arg("record") || "QA/screenshots/courts-directions/courts-directions.json");
  const outPath = path.resolve(ROOT, arg("out") || path.join(path.dirname(recordPath), "comfort.json"));
  const record = JSON.parse(fs.readFileSync(recordPath, "utf8"));
  // The comfort lane reads the standard fixture at the review width: one page, one width, every direction.
  const rows = record.runs.filter(r => r.scenario === "standard" && r.width === 1440 && r.screen === "courts-federal");
  const byVariant = new Map();
  for (const r of rows) {
    const f = luminance(fs.readFileSync(path.join(ROOT, r.file)));
    const contrasts = (r.defects.lowContrast || []).map(x => x.ratio);
    byVariant.set(r.variant, {
      variant: r.variant, file: r.file, ...f,
      worstContrast: contrasts.length ? Math.min(...contrasts) : null,
      lowContrast: contrasts.length,
      defects: Object.values(r.defects).reduce((a, b) => a + b.length, 0),
      defectKinds: Object.keys(r.defects),
      docketRows: r.layout.docketRows, benchCards: r.layout.benchCards,
      firstRecordY: r.layout.firstRecordY, firstRecordInFirstScreen: r.layout.firstRecordInFirstScreen,
      viewHeight: r.layout.viewHeight, controls: r.a11y.controls,
    });
  }
  for (const [v, x] of byVariant) {
    x.competitive = x.defects === 0 && x.bright95 <= GATE.bright95 && x.mean <= GATE.meanLum &&
      x.dark15 >= GATE.dark15 && x.lowContrast === 0;
    x.reasons = [];
    if (x.defects) x.reasons.push(x.defects + " layout defect(s): " + x.defectKinds.join(", "));
    if (x.bright95 > GATE.bright95) x.reasons.push("near-white " + Math.round(x.bright95 * 100) + " % > " + Math.round(GATE.bright95 * 100) + " %");
    if (x.mean > GATE.meanLum) x.reasons.push("mean luminance " + x.mean + " > " + GATE.meanLum);
    if (x.dark15 < GATE.dark15) x.reasons.push("ground share below 0.15 is " + Math.round(x.dark15 * 100) + " % < " + Math.round(GATE.dark15 * 100) + " %");
    if (x.lowContrast) x.reasons.push(x.lowContrast + " text element(s) under the contrast floor");
  }

  // Composition: two directions are distinct when the same screen reads differently after the colour is gone.
  const names = [...byVariant.keys()];
  const pairs = [];
  for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) {
    const A = fs.readFileSync(path.join(ROOT, byVariant.get(names[i]).file));
    const B = fs.readFileSync(path.join(ROOT, byVariant.get(names[j]).file));
    const p = P.compare(A, B);
    pairs.push({ a: names[i], b: names[j], ssim: p.ssim, dhash: p.dhash, histogram: p.histogram,
      distinct: p.ssim < 0.72 || p.dhash > 22 });
  }
  // A direction is a recolour when it is within reach of another one on every composition measure.
  for (const x of byVariant.values()) {
    const near = pairs.filter(p => (p.a === x.variant || p.b === x.variant) && !p.distinct)
      .map(p => p.a === x.variant ? p.b : p.a);
    x.nearDuplicateOf = near;
    if (near.length) { x.competitive = false; x.reasons.push("reads as the same composition as " + near.join(", ")); }
  }
  const meanBright = names.reduce((a, n) => a + byVariant.get(n).bright95, 0) / (names.length || 1);
  const meanSsim = pairs.length ? pairs.reduce((a, p) => a + p.ssim, 0) / pairs.length : null;

  const report = {
    schema: "republic.courts.comfort/1",
    at: new Date().toISOString(),
    record: path.relative(ROOT, recordPath).split(path.sep).join("/"),
    revision: record.target.revision,
    gate: GATE,
    summary: {
      directions: names.length,
      competitive: names.filter(n => byVariant.get(n).competitive),
      rejected: names.filter(n => !byVariant.get(n).competitive).map(n => ({ variant: n, reasons: byVariant.get(n).reasons })),
      meanBright95: round(meanBright),
      meanPairSsim: round(meanSsim),
      distinctPairs: pairs.filter(p => p.distinct).length, pairs: pairs.length,
    },
    directions: names.map(n => byVariant.get(n)),
    pairs,
    note: "Brightness, contrast and density are measured on the capture. Composition distance is measured between two captures of the same screen; a pair that is not distinct is a recolour. The gate is a budget for this lane, not a law.",
  };
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(report, null, 1) + "\n");
  for (const x of report.directions)
    console.log(x.variant.padEnd(22), "mean", String(x.mean).padEnd(7), "p95", String(x.p95).padEnd(7),
      "bright95", String(x.bright95).padEnd(7), "dark15", String(x.dark15).padEnd(7),
      "defects", String(x.defects).padEnd(3), x.competitive ? "competitive" : "REJECTED " + x.reasons.join("; "));
  console.log("pairs", pairs.filter(p => p.distinct).length + "/" + pairs.length, "distinct · mean SSIM", meanSsim);
  console.log("wrote", path.relative(ROOT, outPath).split(path.sep).join("/"));
}

module.exports = { luminance, GATE };
if (require.main === module) { try { main(); } catch (e) { console.error(e.stack || e.message); process.exitCode = 1; } }
