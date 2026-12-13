"use strict";
// COURTS-VISUAL-GALLERY — perceptual image comparison, in pure Node.
//
//   node tools/qa/art-director/perceptual.js <a.png> <b.png>
//
// A vision model is a judgement; this is an instrument. It answers five narrow questions and abstains from the rest:
//
//   * are these the same picture, at the same size or after a resize? (SSIM over a fixed grid, plus a difference hash)
//   * how far apart are their colour distributions? (a 4 × 4 × 4 RGB histogram, L1 distance)
//   * is the aspect preserved? (box aspect against the other's, so a squeeze is visible without a model)
//   * was the colour changed while the picture stayed? (mean saturation, and a hue histogram weighted by saturation —
//     a cast moves the hue even when the histogram buckets did not; a de-saturated screen loses its chroma)
//   * was the detail changed while the shape stayed? (fine-detail energy: the mean absolute Laplacian of the luma at
//     the comparison grid, which falls when a band is blurred or drawn above its own pixels)
//
// Every image is resampled to the same 320 × 200 grid before comparison, so a 2560 capture and a 1440 capture of the
// same screen compare as what they are — the same picture at two sizes — and a squeezed one does not. That is what
// makes it usable for the resolution-invariance cases, where the truth is that nothing changed.
//
// Nothing here judges taste and nothing calls a model. A near-duplicate verdict is a measurement of the pixels.

const { decode } = require("../visual/png.js");

const GW = 320, GH = 200;

/** Decode a PNG into luma at full resolution. Colour is kept for the histogram only. */
function image(buf) {
  const { w, h, data } = decode(buf);
  const lum = new Float32Array(w * h);
  for (let i = 0, o = 0; i < w * h; i++, o += 4)
    lum[i] = (0.2126 * data[o] + 0.7152 * data[o + 1] + 0.0722 * data[o + 2]) / 255;
  return { w, h, lum, rgba: data };
}

/** Box-average resample to a fixed grid. A naive nearest sample would hide exactly the softness we are measuring. */
function resize(img, w = GW, h = GH) {
  const out = new Float32Array(w * h);
  const sx = img.w / w, sy = img.h / h;
  for (let y = 0; y < h; y++) {
    const y0 = Math.floor(y * sy), y1 = Math.max(y0 + 1, Math.floor((y + 1) * sy));
    for (let x = 0; x < w; x++) {
      const x0 = Math.floor(x * sx), x1 = Math.max(x0 + 1, Math.floor((x + 1) * sx));
      let s = 0, n = 0;
      for (let yy = y0; yy < Math.min(y1, img.h); yy++) for (let xx = x0; xx < Math.min(x1, img.w); xx++) { s += img.lum[yy * img.w + xx]; n++; }
      out[y * w + x] = n ? s / n : 0;
    }
  }
  return { w, h, lum: out };
}

/** SSIM on 8 × 8 blocks, averaged. C1/C2 are the standard constants for an 8-bit scale. */
function ssim(a, b) {
  if (a.w !== b.w || a.h !== b.h) throw new Error("ssim needs two grids of the same size");
  const C1 = 0.01 ** 2, C2 = 0.03 ** 2, B = 8;
  let total = 0, blocks = 0;
  for (let by = 0; by + B <= a.h; by += B) for (let bx = 0; bx + B <= a.w; bx += B) {
    let sa = 0, sb = 0, saa = 0, sbb = 0, sab = 0, n = 0;
    for (let y = by; y < by + B; y++) for (let x = bx; x < bx + B; x++) {
      const i = y * a.w + x, u = a.lum[i], v = b.lum[i];
      sa += u; sb += v; saa += u * u; sbb += v * v; sab += u * v; n++;
    }
    const ma = sa / n, mb = sb / n, va = saa / n - ma * ma, vb = sbb / n - mb * mb, cv = sab / n - ma * mb;
    total += ((2 * ma * mb + C1) * (2 * cv + C2)) / ((ma * ma + mb * mb + C1) * (va + vb + C2));
    blocks++;
  }
  return blocks ? total / blocks : 1;
}

/** A 64-bit difference hash of the 9 × 8 luma grid: cheap, and blind to a slow luminance gradient. */
function dhash(grid) {
  const small = resize(grid, 9, 8), bits = [];
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) bits.push(small.lum[y * 9 + x] > small.lum[y * 9 + x + 1] ? 1 : 0);
  return bits;
}

/** Colour distribution: 4 × 4 × 4 bins over RGB, normalised, compared with L1. Insensitive to where the colour is. */
function histogram(img, bins = 4) {
  const h = new Float64Array(bins ** 3), step = bins / 256;
  for (let i = 0, o = 0; i < img.w * img.h; i++, o += 4) {
    const r = Math.min(bins - 1, Math.floor(img.rgba[o] * step));
    const g = Math.min(bins - 1, Math.floor(img.rgba[o + 1] * step));
    const b = Math.min(bins - 1, Math.floor(img.rgba[o + 2] * step));
    h[(r * bins + g) * bins + b]++;
  }
  const n = img.w * img.h || 1;
  return Array.from(h, v => v / n);
}
const histogramDistance = (a, b) => a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0) / 2;

const hamming = (a, b) => a.reduce((s, v, i) => s + (v === b[i] ? 0 : 1), 0);

/** Mean saturation of a frame, and the saturation-weighted hue histogram: the two channels a colour cast moves. */
function chroma(img, bins = 12) {
  const h = new Float64Array(bins);
  let satSum = 0, weight = 0, n = 0;
  for (let o = 0; o < img.w * img.h * 4; o += 4) {
    const r = img.rgba[o] / 255, g = img.rgba[o + 1] / 255, b = img.rgba[o + 2] / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    const s = mx ? (mx - mn) / mx : 0;
    satSum += s; n++;
    if (s < 0.08) continue;
    let hue;
    const d = mx - mn;
    if (mx === r) hue = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (mx === g) hue = ((b - r) / d + 2) / 6;
    else hue = ((r - g) / d + 4) / 6;
    h[Math.min(bins - 1, Math.floor(hue * bins))] += s; weight += s;
  }
  if (weight > 0) for (let i = 0; i < bins; i++) h[i] /= weight;
  return { saturation: satSum / (n || 1), hue: Array.from(h), weight: weight / (n || 1) };
}

/** Fine detail: the mean absolute Laplacian of the 320 × 200 luma grid. A blur or an upscale lowers it. */
function detail(grid) {
  let sum = 0, n = 0;
  for (let y = 1; y < grid.h - 1; y++) for (let x = 1; x < grid.w - 1; x++) {
    const i = y * grid.w + x;
    const lap = 4 * grid.lum[i] - grid.lum[i - 1] - grid.lum[i + 1] - grid.lum[i - grid.w] - grid.lum[i + grid.w];
    sum += Math.abs(lap); n++;
  }
  return sum / (n || 1);
}
/** Distance between two hue distributions, 0–1: half the L1 distance, so a full flip is 1. */
const hueDistance = (a, b) => a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0) / 2;

/**
 * The frame's white point: the mean red and green share of each pixel's colour, over a box-averaged grid.
 *
 * This is the channel a colour cast moves and a compression pass does not. The hue histogram was tried first and it
 * failed its own holdout: a JPEG at quality 0.35 moved the saturation-weighted hue distribution by 0.84, more than the
 * green cast it was supposed to catch, because chroma subsampling reshapes the histogram without changing the colour
 * of anything. Averaging first removes the artefacts and keeps the cast, and the measured separation is wide — every
 * control sits at or below 0.016 and the two casts sit at 0.031 and 0.062.
 */
function whitePoint(img, w = 96, h = 60) {
  const sx = img.w / w, sy = img.h / h;
  let R = 0, G = 0, n = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const x0 = Math.floor(x * sx), x1 = Math.max(x0 + 1, Math.floor((x + 1) * sx));
    const y0 = Math.floor(y * sy), y1 = Math.max(y0 + 1, Math.floor((y + 1) * sy));
    let r = 0, g = 0, b = 0, c = 0;
    for (let yy = y0; yy < Math.min(y1, img.h); yy++) for (let xx = x0; xx < Math.min(x1, img.w); xx++) {
      const o = (yy * img.w + xx) * 4; r += img.rgba[o]; g += img.rgba[o + 1]; b += img.rgba[o + 2]; c++;
    }
    if (!c) continue;
    const s = r + g + b || 1;
    R += r / s; G += g / s; n++;
  }
  return { r: R / (n || 1), g: G / (n || 1) };
}
const whitePointDistance = (a, b) => Math.abs(a.r - b.r) + Math.abs(a.g - b.g);

/**
 * Fine detail in the artwork band, at full resolution. The comparison grid is 320 px wide, so a painting drawn above
 * its own pixels or blurred after the fact is averaged away there; in the band, at native pixels, it is not.
 */
function bandDetail(img, y0 = 0.10, y1 = 0.38) {
  const top = Math.max(1, Math.round(img.h * y0)), bot = Math.min(img.h - 1, Math.round(img.h * y1));
  let sum = 0, n = 0;
  for (let y = top; y < bot; y += 2) for (let x = 1; x < img.w - 1; x += 2) {
    const i = y * img.w + x;
    const lap = 4 * img.lum[i] - img.lum[i - 1] - img.lum[i + 1] - img.lum[i - img.w] - img.lum[i + img.w];
    sum += Math.abs(lap); n++;
  }
  return sum / (n || 1);
}

/**
 * Compare two PNGs. `nearDuplicate` is deliberately conservative: it is used to say "this is the same picture", so a
 * false "same" would hide a defect and the threshold is set where the record's own distinct screens sit far away.
 */
function compare(bufA, bufB) {
  const ia = image(bufA), ib = image(bufB);
  const ga = resize(ia), gb = resize(ib);
  const s = ssim(ga, gb), d = hamming(dhash(ga), dhash(gb));
  const hist = histogramDistance(histogram(ia), histogram(ib));
  const ca = chroma(ia), cb = chroma(ib);
  const wp = whitePointDistance(whitePoint(ia), whitePoint(ib));
  const da = detail(ga), db = detail(gb);
  const bda = bandDetail(ia), bdb = bandDetail(ib);
  const aspectA = ia.w / ia.h, aspectB = ib.w / ib.h;
  // A pair is "the same picture" only when all three agree. Any one of them disagreeing is enough to say otherwise.
  const same = s >= 0.93 && d <= 8 && hist <= 0.06;
  // The colour and detail channels are reported, not folded into `same`: a soft copy and a re-cast copy are the same
  // layout with a different finish, and the bench needs to see the finish. A resample round trip moves both a little.
  const saturation = { a: +ca.saturation.toFixed(4), b: +cb.saturation.toFixed(4) };
  const detailEnergy = { a: +da.toFixed(5), b: +db.toFixed(5), ratio: +(db / (da || 1e-9)).toFixed(4) };
  return {
    size: [ia.w, ia.h], other: [ib.w, ib.h],
    aspect: { a: +aspectA.toFixed(4), b: +aspectB.toFixed(4), error: +(Math.abs(aspectA - aspectB) / aspectA).toFixed(4) },
    ssim: +s.toFixed(4), dhash: d, histogram: +hist.toFixed(4),
    chroma: { saturation, saturationDistance: +Math.abs(ca.saturation - cb.saturation).toFixed(4),
      hueDistance: +hueDistance(ca.hue, cb.hue).toFixed(4), whitePoint: +wp.toFixed(4),
      hueWeight: [+ca.weight.toFixed(4), +cb.weight.toFixed(4)] },
    detail: detailEnergy,
    bandDetail: { a: +bda.toFixed(5), b: +bdb.toFixed(5), ratio: +(bdb / (bda || 1e-9)).toFixed(4) },
    nearDuplicate: same,
    // A difference in scale alone should not count as a difference in picture: say what kind of difference it is.
    kind: same ? (Math.abs(db / (da || 1e-9) - 1) > 0.12 ? "same layout, softer finish" : "same picture")
      : s >= 0.93 ? "layout or colour moved" : d <= 8 ? "geometry moved" : "different picture",
  };
}

module.exports = { image, resize, ssim, dhash, histogram, histogramDistance, hamming, chroma, whitePoint, whitePointDistance, detail, bandDetail, hueDistance, compare, GW, GH };

if (require.main === module) {
  const fs = require("fs"), [a, b] = process.argv.slice(2);
  if (!a || !b) { console.error("usage: perceptual.js <a.png> <b.png>"); process.exitCode = 2; }
  else console.log(JSON.stringify(compare(fs.readFileSync(a), fs.readFileSync(b)), null, 1));
}
