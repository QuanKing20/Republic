"use strict";
// COURTS-VISUAL-GALLERY — region-aware measurement of one screen, in pure Node.
//
//   node tools/qa/art-director/regions.js <screen.png>          one report
//   node tools/qa/art-director/regions.js --dir=<folder>        every PNG in a folder
//
// A vision model looks at the whole frame and answers about the whole frame. This measures three regions and reports
// what each one holds:
//
//   * text — glyph-like blocks and the contrast ratio between the ink and the plate under it, block by block;
//   * the working area below the fold line — how much of it is photograph rather than interface, and how much is text;
//   * structure — where the detail sits, whether one third leads, and how flat the frame is.
//
// It is deliberately a *measurement*, and the bench uses it as a paired one: two captures of the same screen are
// compared on their own numbers, never against a threshold borrowed from another screen. Calibrated on the record's
// twenty clean captures: dark screens read a median text contrast of 2.6–4.5 with 0–2 blocks under 3 : 1, the paper
// screen reads 2.3–2.5 with a heavier tail from its paper texture, and no clean screen raises a flag below. A held-out
// threshold across materials would have called the paper sheet illegible; a comparison of like with like does not.
//
// Nothing here calls a model, reads a DOM or knows which direction it is looking at.

const { decode } = require("../visual/png.js");
const B = 16;                     // analysis block, px
const DOCKET_LINE = 0.45;         // below this share of the frame is the working area

const lum = (r, g, b) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
const round = (v, d = 4) => (v == null || !isFinite(v) ? null : Math.round(v * 10 ** d) / 10 ** d);

function analyse(buf) {
  const { w, h, data } = decode(buf);
  const bw = Math.floor(w / B), bh = Math.floor(h / B);
  const ratios = [], rowEnergy = new Array(bh).fill(0), steps = [];
  const photo = new Uint8Array(bw * bh), glyphRow = new Uint8Array(bh);
  let photoLow = 0, blocksLow = 0, textLow = 0, lumSum = 0, lumSq = 0, n = 0;

  for (let by = 0; by < bh; by++) for (let bx = 0; bx < bw; bx++) {
    const vals = [], rowMeans = [];
    let edge = 0, satSum = 0;
    for (let y = by * B; y < by * B + B; y++) {
      let rs = 0;
      for (let x = bx * B; x < bx * B + B; x++) {
        const o = (y * w + x) * 4, r = data[o], g = data[o + 1], b = data[o + 2];
        const L = lum(r, g, b);
        vals.push(L); rs += L; lumSum += L; lumSq += L * L; n++;
        const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
        satSum += mx ? (mx - mn) / mx : 0;
        if (x > bx * B) edge += Math.abs(L - lum(data[o - 4], data[o - 3], data[o - 2]));
        // The step between neighbouring pixels in the working area: text, rules and stage chips live here, and a
        // global contrast drop, a blur or a squeeze each lowers the typical step. Unlike the glyph test it is not
        // filtered, so a screen made illegible cannot hide by stopping looking like text.
        if (y > h * DOCKET_LINE && x % 2 === 0) {
          const s = Math.abs(L - lum(data[o + 4], data[o + 5], data[o + 6]));
          if (s > 0.02) steps.push(s);
        }
      }
      rowMeans.push(rs / B);
    }
    const rm = rowMeans.reduce((a, b) => a + b, 0) / B;
    const rowStd = Math.sqrt(rowMeans.reduce((a, b) => a + (b - rm) ** 2, 0) / B);
    const allStd = Math.sqrt(vals.reduce((a, b) => a + (b - vals.reduce((p, q) => p + q, 0) / vals.length) ** 2, 0) / vals.length);
    vals.sort((a, b) => a - b);
    const p = q => vals[Math.min(vals.length - 1, Math.floor(q * vals.length))];
    const lo = p(0.03), hi = p(0.97), med = p(0.5), range = hi - lo, e = edge / (B * B);
    const satMean = satSum / vals.length;
    const ink = vals.filter(v => v < lo + 0.25 * (med - lo)).length / vals.length;
    const plate = vals.filter(v => Math.abs(v - med) < 0.06).length / vals.length;
    const proj = allStd > 1e-6 ? rowStd / allStd : 0;
    rowEnergy[by] += e;
    // A glyph block: wide luma range, dense edges, dull colour, thin ink against a flat plate, and rows that alternate
    // between a line and the gap under it. Texture passes the first three and fails the last two.
    if (range > 0.30 && e > 0.03 && satMean < 0.40 && ink >= 0.02 && ink <= 0.40 && plate >= 0.35 && proj >= 0.5) {
      ratios.push((hi + 0.05) / (lo + 0.05));
      if (by * B > h * DOCKET_LINE) { textLow++; glyphRow[by] = 1; }
    }
    if (by * B > h * DOCKET_LINE) {
      blocksLow++;
      // Photograph rather than interface: coloured, detailed, and not a plate.
      if (satMean > 0.25 && e > 0.05 && range > 0.20) { photoLow++; photo[by * bw + bx] = 1; }
    }
  }

  ratios.sort((a, b) => a - b);
  const q = f => (ratios.length ? ratios[Math.min(ratios.length - 1, Math.max(0, Math.floor(f * ratios.length)))] : null);
  const rowTotal = rowEnergy.reduce((a, b) => a + b, 0) || 1;
  const topN = Math.max(1, Math.round(bh * 0.12));
  const topEnergy = rowEnergy.slice().sort((a, b) => b - a).slice(0, topN).reduce((a, b) => a + b, 0) / rowTotal;
  const third = Math.floor(bh / 3), byThird = new Array(3).fill(0);
  for (let y = 0; y < bh; y++) byThird[Math.min(2, Math.floor(y / third))] += rowEnergy[y];
  const lumMean = lumSum / n, lumStd = Math.sqrt(Math.max(0, lumSq / n - lumMean * lumMean));
  const photoShare = blocksLow ? photoLow / blocksLow : 0;
  // The largest connected run of photograph in the working area. A picture in one corner is a picture; a picture that
  // stretches across the docket is the docket gone, and the share alone cannot tell those apart. Four-way connectivity
  // over the 16 px block grid, no model, no colour threshold borrowed from another screen.
  let photoMass = 0;
  {
    const seen = new Uint8Array(bw * bh);
    const y0 = Math.floor(bh * DOCKET_LINE);
    for (let by = y0; by < bh; by++) for (let bx = 0; bx < bw; bx++) {
      const start = by * bw + bx;
      if (!photo[start] || seen[start]) continue;
      let count = 0, stack = [start];
      seen[start] = 1;
      while (stack.length) {
        const i = stack.pop(); count++;
        const x = i % bw, y = (i / bw) | 0;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= bw || ny >= bh) continue;
          const j = ny * bw + nx;
          if (photo[j] && !seen[j]) { seen[j] = 1; stack.push(j); }
        }
      }
      photoMass = Math.max(photoMass, count);
    }
    photoMass = blocksLow ? photoMass / blocksLow : 0;
  }
  const textBlocksLow = textLow;
  // The longest run of working-area rows with no glyph block in them. A docket has text nearly everywhere; a band of
  // artwork pasted over it leaves a long clean hole, and that hole is what a share cannot see. Measured in rows of the
  // block grid, then reported as a share of the working area.
  let glyphGap = 0, run = 0;
  const firstRow = Math.floor(bh * DOCKET_LINE);
  for (let by = firstRow; by < bh; by++) { if (glyphRow[by]) { glyphGap = Math.max(glyphGap, run); run = 0; } else run++; }
  glyphGap = Math.max(glyphGap, run);
  const workingRows = Math.max(1, bh - firstRow);
  steps.sort((a, b) => a - b);
  const strength = steps.length ? steps[Math.floor(steps.length * 0.5)] : 0;

  const text = {
    blocks: ratios.length, contrastMedian: round(q(0.5)), contrastP10: round(q(0.1)),
    below3: ratios.filter(r => r < 3).length, below2: ratios.filter(r => r < 2).length,
    below3Share: ratios.length ? round(ratios.filter(r => r < 3).length / ratios.length) : null,
  };

  // The single number a paired comparison uses. It is monotone in the defects this instrument can see — unreadable
  // text, a photograph where the docket should be, a flat frame — and it is never compared across screens.
  // A screen with no glyph-like block at all is neutral on this term, not unreadable: a comparison view is allowed
  // to carry fewer words, and a null must never be read as zero contrast.
  const legibility = text.contrastMedian == null ? 1.5 : Math.log2(text.contrastMedian + 0.25);
  const score = round(
    legibility                                            // legibility, in stops
    + 2.0 * Math.log2(strength + 0.02)                    // the typical ink/plate step in the working area
    - 2.0 * photoShare                                    // interface replaced by picture
    - 2.0 * photoMass                                     // one picture across the working area, not a patch of one
    - 1.4 * Math.max(0, glyphGap / workingRows - 0.12)    // a band of the docket with no text in it at all
    - 1.2 * Math.max(0, 0.12 - lumStd) / 0.12             // a frame with no contrast at all
    - 1.0 * Math.max(0, 0.16 - topEnergy) / 0.16,         // nothing leads
  );

  const flags = [];
  if (text.blocks >= 40 && (text.contrastMedian < 1.6 || text.below2 > text.blocks * 0.25)) flags.push({ code: "unreadableText", detail: { median: text.contrastMedian, below2: text.below2, of: text.blocks } });
  if (photoShare > 0.30) flags.push({ code: "photographInWorkingArea", detail: { share: round(photoShare) } });
  if (lumStd < 0.10) flags.push({ code: "flatFrame", detail: { lumStd: round(lumStd) } });
  if (lumStd > 0.45 && photoShare > 0.20) flags.push({ code: "pictureDominates", detail: { lumStd: round(lumStd), photoShare: round(photoShare) } });

  return {
    schema: "republic.courts.regions/2", size: [w, h],
    text, workingArea: { photoShare: round(photoShare), photoMass: round(photoMass), textBlocks: textBlocksLow, of: blocksLow },
    structure: { lumMean: round(lumMean), lumStd: round(lumStd), strength: round(strength), topEnergy: round(topEnergy), glyphGap: round(glyphGap / workingRows), byThird: byThird.map(v => round(v / rowTotal)) },
    score, flags,
  };
}

/**
 * Paired comparison of two captures of the same screen. A margin, because two identical pictures must not decide.
 *
 * One structural rule sits above the score, and it is narrow on purpose: when one side has a single run of photograph
 * across the working area AND has lost more than half of the text blocks the other side still has, that side is not a
 * worse design, it is a covered docket. The score alone can prefer it — a picture band raises the typical ink step —
 * which is the blind spot this rule closes.
 */
function compare(a, b, margin = 0.35) {
  const d = a.score - b.score;
  // The veto is about a picture pasted over a docket, and a squeeze also leaves a long text-free run. A pair whose
  // aspect differs is a geometry change, which the likeness channel already names; the veto stays out of it.
  const aspect = x => x.size[0] / x.size[1];
  const sameShape = Math.abs(aspect(a) - aspect(b)) / aspect(a) < 0.01;
  // A covered docket needs a picture in it: the accused side must carry a real photograph run, not just a long gap.
  // A squeeze leaves a gap and no picture, and the veto must not read that as a covered docket.
  const occluded = (x, y) => sameShape && x.structure.glyphGap >= 0.22 && y.structure.glyphGap >= 0 &&
    x.structure.glyphGap >= 2 * Math.max(0.06, y.structure.glyphGap) && y.workingArea.textBlocks >= 6 &&
    x.workingArea.photoMass >= 0.02;
  const aOccluded = occluded(a, b), bOccluded = occluded(b, a);
  const scoreWinner = Math.abs(d) < margin ? null : d > 0 ? "a" : "b";
  // The rule overrides a score that prefers the covered side, and nothing else. A squeeze also leaves a long text-free
  // run, and there the score already prefers the clean side: overriding it would turn a correct call into a wrong one.
  const occludedSide = aOccluded !== bOccluded ? (aOccluded ? "a" : "b") : null;
  const cleanSide = occludedSide === "a" ? "b" : "a";
  if (occludedSide && scoreWinner !== cleanSide)
    return { a: a.score, b: b.score, delta: round(d), winner: occludedSide === "a" ? "b" : "a", margin, rule: "docketOccluded",
      detail: { glyphGap: [a.structure.glyphGap, b.structure.glyphGap], photoMass: [a.workingArea.photoMass, b.workingArea.photoMass] } };
  return { a: a.score, b: b.score, delta: round(d), winner: scoreWinner, margin };
}

module.exports = { analyse, compare, B, DOCKET_LINE };

if (require.main === module) {
  const fs = require("fs"), path = require("path");
  const arg = n => { const a = process.argv.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : null; };
  const dir = arg("dir"), one = process.argv.slice(2).find(a => !a.startsWith("--"));
  if (dir) {
    const files = fs.readdirSync(dir).filter(f => f.endsWith(".png")).sort();
    let flagged = 0;
    for (const f of files) {
      const r = analyse(fs.readFileSync(path.join(dir, f)));
      flagged += r.flags.length;
      console.log(f.replace(".png", "").padEnd(32), "score", String(r.score).padStart(7), "median", r.text.contrastMedian,
        "below3", String(r.text.below3).padStart(3), "photo", r.workingArea.photoShare, "strength", r.structure.strength, "lumStd", r.structure.lumStd, r.flags.map(x => x.code).join(","));
    }
    console.log("flags on", files.length, "clean screens:", flagged);
  } else if (one) console.log(JSON.stringify(analyse(fs.readFileSync(one)), null, 1));
  else { console.error("usage: regions.js <screen.png> | --dir=<folder>"); process.exitCode = 2; }
}
