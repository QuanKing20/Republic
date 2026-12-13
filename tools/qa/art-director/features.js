"use strict";
// Deterministic image measurements for the Republic Art Director.
//
// The Art Director does not ask a large model for a taste judgement. The Design Crit study (Contra Labs,
// 2026) measured every off-the-shelf judge at or below 54% agreement with a designer panel while Qwen3-VL
// at 4B, 8B and 32B all stalled at 51-54%: scaling buys internal consistency, not accuracy. What moved the
// number was a small pairwise-difference head trained on the right data over a frozen encoder.
//
// So this file produces the frozen side: a fixed vector of measurable image properties, computed in pure
// Node from a PNG, identical for identical bytes. Every number here is a measurement of the picture, not a
// claim about whether it is good. Preference comes from evidence (preference.js); meaning comes from the
// criterion map below, which says what each measurement can and cannot speak to.
const { decode } = require("../visual/png.js");

// Republic's declared palette. Distance to these tokens is a consistency measurement, not a rule.
const BRAND = {
  brass: [201, 162, 78], slate: [13, 18, 26], ink: [21, 29, 40], paper: [240, 232, 214],
};
const lum = (r, g, b) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
const sat = (r, g, b) => { const mx = Math.max(r, g, b), mn = Math.min(r, g, b); return mx ? (mx - mn) / mx : 0; };
const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);
const round = (v, d = 4) => Math.round(v * 10 ** d) / 10 ** d;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 441.7;

/** The ordered vector the preference head sees. Order is part of the saved model, so it never changes casually. */
const VECTOR_KEYS = [
  "meanLum", "stdLum", "shadowShare", "highlightShare", "warmth", "satMean", "satHigh",
  "edgeDensity", "thirdBalance", "centerEnergy", "symmetry", "focusConcentration",
  "paletteEntropy", "dominantShare", "brandDistance", "darkNeutralShare", "paperShare", "verticalShift",
];

/** Which measurements a criterion can honestly draw on from pixels alone. */
const CRITERIA = {
  atmosphere: ["meanLum", "stdLum", "shadowShare", "highlightShare", "warmth", "satMean"],
  composition: ["edgeDensity", "thirdBalance", "centerEnergy", "symmetry"],
  hierarchy: ["stdLum", "focusConcentration", "dominantShare", "shadowShare"],
  color: ["warmth", "satMean", "satHigh", "paletteEntropy", "brandDistance", "darkNeutralShare", "paperShare"],
  // the remaining criteria need evidence pixels cannot carry; they abstain until it is supplied
  consistency: [],
  typography: [],
  identity: [],
  relevance: [],
};

function features(buf) {
  const img = decode(buf), { w, h, data } = img;
  const stepX = Math.max(1, Math.floor(w / 160)), stepY = Math.max(1, Math.floor(h / 120));
  const gw = Math.ceil(w / stepX), gh = Math.ceil(h / stepY);
  const grid = new Float64Array(gw * gh), satGrid = new Float64Array(gw * gh);
  const bins = new Map(); let n = 0, sumL = 0, sumR = 0, sumB = 0, sumSat = 0, satHigh = 0, shadow = 0, high = 0, darkNeutral = 0, paper = 0, brand = 0;
  for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) {
    const x = Math.min(w - 1, gx * stepX + (stepX >> 1)), y = Math.min(h - 1, gy * stepY + (stepY >> 1)), o = (y * w + x) * 4;
    const r = data[o], g = data[o + 1], b = data[o + 2], L = lum(r, g, b), S = sat(r, g, b);
    grid[gy * gw + gx] = L; satGrid[gy * gw + gx] = S;
    n++; sumL += L; sumR += r; sumB += b; sumSat += S;
    if (L < 0.10) shadow++; if (L > 0.85) high++;
    if (S > 0.60) satHigh++;
    if (S < 0.18 && L < 0.22) darkNeutral++;
    if (S < 0.20 && L > 0.70) paper++;
    brand += Math.min(...Object.values(BRAND).map(t => dist([r, g, b], t)));
    const key = (r >> 4) << 8 | (g >> 4) << 4 | (b >> 4);
    bins.set(key, (bins.get(key) || 0) + 1);
  }
  const meanL = sumL / n;
  let varL = 0; for (let i = 0; i < grid.length; i++) { const d = grid[i] - meanL; varL += d * d; }
  const stdL = Math.sqrt(varL / grid.length);

  // Sobel energy over the luminance grid: where the picture actually spends its detail.
  const energy = new Float64Array(gw * gh); let totE = 0, leftE = 0, rightE = 0, midE = 0;
  for (let y = 1; y < gh - 1; y++) for (let x = 1; x < gw - 1; x++) {
    const at = (xx, yy) => grid[yy * gw + xx];
    const gx2 = -at(x - 1, y - 1) - 2 * at(x - 1, y) - at(x - 1, y + 1) + at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1);
    const gy2 = -at(x - 1, y - 1) - 2 * at(x, y - 1) - at(x + 1, y - 1) + at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1);
    const e = Math.hypot(gx2, gy2); energy[y * gw + x] = e; totE += e;
    if (x < gw / 3) leftE += e; else if (x > 2 * gw / 3) rightE += e;
    else midE += e;
  }
  // top-decile concentration of detail
  const sorted = Array.from(energy).sort((a, b) => b - a), topN = Math.max(1, Math.round(sorted.length * 0.10));
  let topE = 0; for (let i = 0; i < topN; i++) topE += sorted[i];

  // mirror symmetry of the luminance grid
  let symDiff = 0, symN = 0;
  for (let y = 0; y < gh; y++) for (let x = 0; x < Math.floor(gw / 2); x++) { symDiff += Math.abs(grid[y * gw + x] - grid[y * gw + (gw - 1 - x)]); symN++; }

  // Material tokens: how much of the picture is actually built from Republic's declared palette.
  // Reported beside the vector rather than inside it, so adding a measurement cannot invalidate a
  // model or a stored evidence pair that was measured with 18 numbers.
  const TOKEN_NAMES = Object.keys(BRAND), tokenHit = Object.fromEntries(TOKEN_NAMES.map(k => [k, 0]));
  let near = 0;
  for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) {
    const x = Math.min(w - 1, gx * stepX + (stepX >> 1)), y = Math.min(h - 1, gy * stepY + (stepY >> 1)), o = (y * w + x) * 4;
    let best = null, bestD = Infinity;
    for (const k of TOKEN_NAMES) { const d = dist([data[o], data[o + 1], data[o + 2]], BRAND[k]); if (d < bestD) { bestD = d; best = k; } }
    if (bestD <= 0.08) { near++; tokenHit[best]++; }
  }
  const materials = {
    tokenCoverage: clamp01(near / n),
    tokenShare: Object.fromEntries(TOKEN_NAMES.map(k => [k, round(tokenHit[k] / n, 6)])),
  };

  const counts = Array.from(bins.values()).sort((a, b) => b - a), total = n;
  let ent = 0; for (const c of counts) { const p = c / total; ent -= p * Math.log2(p); }
  const maxEnt = Math.log2(Math.max(2, Math.min(4096, counts.length)));
  const topMean = sorted.slice(0, topN).reduce((a, b) => a + b, 0) / topN;

  const m = {
    meanLum: meanL, stdLum: stdL, shadowShare: shadow / n, highlightShare: high / n,
    warmth: clamp01(((sumR - sumB) / n + 255) / 510), satMean: sumSat / n, satHigh: satHigh / n,
    edgeDensity: clamp01(totE / (gw * gh) / 0.5),
    thirdBalance: totE ? 1 - Math.abs(leftE - rightE) / totE : 0,
    centerEnergy: totE ? midE / totE : 0,
    symmetry: symN ? 1 - symDiff / symN : 0,
    focusConcentration: totE ? topE / totE : 0,
    paletteEntropy: maxEnt ? clamp01(ent / maxEnt) : 0,
    dominantShare: counts.length ? counts[0] / total : 0,
    brandDistance: brand / n, darkNeutralShare: darkNeutral / n, paperShare: paper / n,
    verticalShift: (() => { let t = 0, b2 = 0, tn = 0, bn = 0; for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { if (y < gh / 3) { t += grid[y * gw + x]; tn++; } else if (y > 2 * gh / 3) { b2 += grid[y * gw + x]; bn++; } } return clamp01((b2 / Math.max(1, bn) - t / Math.max(1, tn) + 1) / 2); })(),
  };
  const vector = VECTOR_KEYS.map(k => (k === "verticalShift" ? 1 - m[k] : m[k]));
  const palette = counts.slice(0, 6).map(c => (Array.from(bins.entries()).find(([, v]) => v === c)[0]));
  return {
    schema: "republic.art.features/1", width: w, height: h, pixels: n,
    vector: vector.map(v => round(v, 6)), measured: Object.fromEntries(VECTOR_KEYS.map((k, i) => [k, round(vector[i], 6)])),
    palette: palette.map(k => ({ rgb: [(k >> 8) & 15, (k >> 4) & 15, k & 15].map(v => v * 16 + 8) })),
    materials,
    detail: { grid: [gw, gh], edgeEnergy: round(totE, 3), topMeanLum: round(topMean, 4) },
  };
}

/** Criterion scores are descriptive: a measured property, never a verdict. */
function criterionReport(f) {
  const out = {};
  for (const [name, keys] of Object.entries(CRITERIA)) {
    out[name] = keys.length
      ? { measured: true, basis: keys.map(k => ({ key: k, value: f.measured[k] })) }
      : { measured: false, reason: "needs evidence pixels cannot carry (text metrics, intent or an approved reference)" };
  }
  return out;
}

module.exports = { features, criterionReport, VECTOR_KEYS, CRITERIA, BRAND };
