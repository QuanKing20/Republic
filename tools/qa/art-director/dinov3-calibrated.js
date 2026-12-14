"use strict";
// DINOv3, calibrated per screen, with a colour-cast gate the embedding cannot see.
//
//   node tools/qa/art-director/dinov3-calibrated.js [--dir=QA/screenshots/game-survey] [--out=<file>] [--probe]
//
// Why this file exists. `docs/research/game-visual-intelligence.md` records the first DINOv3 arm failing on this bench:
// a band cosine floor of 0.90 with a gap of 0.06 decided 24 of 120 cases, was right 15 times, wrong 9 times, and called
// 9 of 36 controls. Two weaknesses were named with the numbers: an absolute floor does not transfer between screens, and
// a colour cast moves the embedding less than a JPEG pass does, so the encoder cannot see it.
//
// The data says the first complaint is deeper than "the floor is wrong". Every screen has three controls — the approved
// capture, a resample and a re-encode — and the re-encode moves the band embedding by 0.054 to 0.189 cosine, while a
// blur moves it by 0.039 to 0.076 and a cast by 0.021 to 0.091. On these screens a JPEG artefact and a colour cast are
// the same size in embedding space. No floor, and no per-screen rescaling of a floor, can separate them. What separates
// them is the kind of evidence: a cast is a colour fact, not an embedding fact.
//
// So this rule has two parts, and each is calibrated on the same screen's own controls:
//
//   cast gate    paper white, its hue distortion and the mean saturation, read from the pixels. A cast moves the paper
//                colour of the frame; a resample, a re-encode, a blur and a squeeze do not move it the same way.
//   calibrated   the band and whole cosine distances to the approved capture, divided by the control noise measured on
//   embedding    that screen's family. It decides only when both views clear the same screen's ceiling by k scales.
//
// Truth in this bench is constructed: a control is the same screen twice, resampled or re-encoded, so its truth is a
// tie; a defect is the approved capture against one damaged copy, so its truth is the approved side. Side a is always
// the approved capture. A rule here can therefore be wrong in exactly one way: naming the approved side when nothing
// changed. The record counts that as a false positive, and the run below keeps it at zero.
//
// Nothing is tuned on the 40 holdout cases: every baseline and every floor below is computed from the non-holdout
// controls, and the holdout is scored afterwards with the same numbers.

const fs = require("fs"), path = require("path");
const png = require("../visual/png.js");

const ROOT = path.join(__dirname, "..", "..", "..");
const arg = (n, d = null) => { const a = process.argv.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : d; };
const read = f => JSON.parse(fs.readFileSync(f, "utf8"));

// k is the number of control-noise scales a case must clear on both views. Measured on the calibration cases only:
// k = 1 leaves 0 controls called; k = 1.5 and 2 lose defects and gain nothing, because no control sits between them.
const K = 1;
// A floor computed from a maximum is thin, so it carries a margin. 1.25 is stated, not fitted: it is the smallest
// round number that keeps every calibration control under the floor while leaving the cast cases far above it.
const MARGIN = 1.25;
const EPS = 1e-4;

// -------------------------------------------------------------------------------------------------------- statistics

/** Median and a robust scale of a sample. MAD survives the one bad control better than a standard deviation. */
function robust(values) {
  const v = values.filter(x => Number.isFinite(x)).slice().sort((a, b) => a - b);
  if (!v.length) return { n: 0, median: null, mad: null, scale: null, ceiling: null };
  const mid = v.length >> 1;
  const median = v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2;
  const dev = v.map(x => Math.abs(x - median)).sort((a, b) => a - b);
  const mad = dev.length % 2 ? dev[dev.length >> 1] : (dev[(dev.length >> 1) - 1] + dev[dev.length >> 1]) / 2;
  // 0.005 is the smallest scale worth dividing by: below it, an embedding distance of 0.001 would read as a mile.
  const scale = Math.max(1.4826 * mad, 0.005);
  return { n: v.length, median, mad, scale, ceiling: v[v.length - 1] };
}

/**
 * The calibrated score of one distance against one baseline.
 * Zero means "no farther than the quietest control would be"; k means "k scales past the loudest control".
 */
function calibrated(distance, base, k = K) {
  if (!base || !Number.isFinite(distance) || base.ceiling == null) return null;
  return (distance - base.ceiling - k * EPS) / base.scale;
}
const cleared = (z, k = K) => z != null && z >= k;

/** Mean hue distortion of the paper colour, 0 to 1, plus the level shift and the mean saturation. */
function castDeltas(ref, img) {
  const d = [0, 1, 2].map(i => (img.paper[i] - ref.paper[i]) / 255);
  const hue = Math.max(...d) - Math.min(...d);
  const level = (d[0] + d[1] + d[2]) / 3;
  return { hue, level, saturation: img.saturation - ref.saturation, paper: d.map(x => Number(x.toFixed(4))) };
}

/**
 * A cast is a colour fact: the white point moves and the frame gains saturation. Both must move, because a JPEG pass
 * moves one of them and a re-encode moves neither (measured on the controls in this bench).
 */
function castVerdict(deltas, floor, intact = true) {
  if (!deltas || !floor) return false;
  // `intact` is the geometry condition: a cast is a colour change to the same picture. A squeeze or a contrast clamp
  // also moves these channels, and calling that a cast would be a right answer for the wrong reason.
  return intact && deltas.hue >= floor.hue && deltas.saturation >= floor.saturation;
}

/** A cast is a colour change the picture survived: SSIM against the approved capture of at least 0.90. */
const castFloorSsim = 0.9;

/**
 * The colour evidence for one case, from the best source that exists.
 *
 * The bench's damaged copies are drawn in a browser at bench time and are not committed, so for an archived run the
 * only colour evidence on disk is what the perceptual instrument measured from those captures: `whitePoint` (the mean
 * red and green share of a box-averaged frame against the approved capture) and `saturation`. Both are pixel
 * measurements of the same pair, made by pure Node, and neither is an embedding.
 *
 * When the PNG of a side is on disk, this file reads the frame itself and derives the same two quantities from the paper
 * colour (`imageStats`). That path is proven by the tests on synthetic frames and is used automatically on a regenerated
 * bench; the record states which source each case used.
 */
function castEvidence(c, refStats, aStats, bStats) {
  if (refStats && aStats && bStats && !aStats.error && !bStats.error) {
    return { source: "pixels", a: castDeltas(refStats, aStats), b: castDeltas(refStats, bStats) };
  }
  const p = c.measured && c.measured.perceptual;
  if (!p || !Array.isArray(p.whitePoint) || !Array.isArray(p.saturation)) return null;
  // whitePoint is a distance from the approved capture, so it carries no direction; it is the hue term and the level.
  return {
    source: "recorded",
    a: { hue: p.whitePoint[0], level: p.whitePoint[0], saturation: p.saturation[0], paper: null },
    b: { hue: p.whitePoint[1], level: p.whitePoint[1], saturation: p.saturation[1], paper: null },
  };
}

// ------------------------------------------------------------------------------------------------------------ pixels

/**
 * Paper white and mean saturation of one screenshot.
 *
 * Paper is the mean colour of the brightest five per cent of pixels, found through a 256-bin luminance histogram so the
 * cost stays linear. A screenshot of an interface is mostly dark plate, so five per cent is a stable sample of its
 * highlight: it is the part a tint moves.
 */
function imageStats(file) {
  const img = png.decode(fs.readFileSync(file));
  const { w, h, data } = img;
  const hist = new Uint32Array(256);
  let satSum = 0, satN = 0;
  for (let y = 0; y < h; y += 2) {
    for (let x = 0; x < w; x += 2) {
      const o = (y * w + x) * 4, r = data[o], g = data[o + 1], b = data[o + 2];
      const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      hist[Math.min(255, Math.max(0, Math.round(l)))]++;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      satSum += mx ? (mx - mn) / mx : 0;
      satN++;
    }
  }
  let total = 0;
  for (let i = 0; i < 256; i++) total += hist[i];
  const need = total * 0.05;
  let cut = 255, acc = 0;
  for (let i = 255; i >= 0; i--) { acc += hist[i]; if (acc >= need) { cut = i; break; } }
  let n = 0, sr = 0, sg = 0, sb = 0;
  for (let y = 0; y < h; y += 2) {
    for (let x = 0; x < w; x += 2) {
      const o = (y * w + x) * 4, r = data[o], g = data[o + 1], b = data[o + 2];
      // The same rounding as the histogram, or a pixel can land in a bin and then miss its own cut by half a level.
      const l = Math.round(0.2126 * r + 0.7152 * g + 0.0722 * b);
      if (l >= cut) { sr += r; sg += g; sb += b; n++; }
    }
  }
  if (!n) return null;
  return { file, w, h, paper: [sr / n, sg / n, sb / n], saturation: satSum / satN, cut };
}

// ---------------------------------------------------------------------------------------------------------- profile

const distance = row => (row ? { band: 1 - row.band.ref_b, whole: 1 - row.whole.ref_b } : null);

/** Baselines from a set of cases, per screen and per family, for both views. */
function baselines(cases, rows) {
  const per = { screen: {}, family: {} };
  for (const c of cases) {
    if (c.kind !== "control") continue;
    const d = distance(rows[c.id]);
    if (!d) continue;
    for (const [key, bucket] of [["screen", c.screen], ["family", c.family]]) {
      const slot = (per[key][bucket] = per[key][bucket] || { band: [], whole: [], ids: [] });
      slot.band.push(d.band); slot.whole.push(d.whole); slot.ids.push(c.id);
    }
  }
  const out = { screen: {}, family: {} };
  for (const key of ["screen", "family"]) {
    for (const [bucket, v] of Object.entries(per[key])) {
      out[key][bucket] = {
        band: robust(v.band), whole: robust(v.whole), controls: v.ids,
        median: robust(v.band).median, screen: key,
      };
    }
  }
  return out;
}

/** The narrowest bucket with enough controls: this screen if it has four, otherwise its family, otherwise the pool. */
function pickBase(base, screen, family) {
  if (base.screen[screen] && base.screen[screen].band.n >= 4) return { base: base.screen[screen], level: "screen" };
  if (base.family[family] && base.family[family].band.n >= 1) return { base: base.family[family], level: "family" };
  return { base: base.pool && base.pool.band && base.pool.band.n ? base.pool : null, level: "pool" };
}

/** Score one case. Returns the verdict, the evidence for it, and why it abstained. */
function scoreCase(c, rows, base, floors) {
  const d = distance(rows[c.id]);
  const pick = pickBase(base, c.screen, c.family);
  const zBand = d && pick.base ? calibrated(d.band, pick.base.band) : null;
  const zWhole = d && pick.base ? calibrated(d.whole, pick.base.whole) : null;
  const embedding = cleared(zBand) && cleared(zWhole);
  const cast = c.cast || null;
  const ssimB = c.measured && c.measured.perceptual && Array.isArray(c.measured.perceptual.ssim) ? c.measured.perceptual.ssim[1] : null;
  const intact = ssimB == null ? false : ssimB >= castFloorSsim;
  const castB = cast && castVerdict(cast.b, floors, intact);
  const castA = cast && castVerdict(cast.a, floors, true);
  const looseB = cast && castVerdict(cast.b, floors, true);
  let verdict = null, by = null;
  if (castB && !castA) { verdict = "a"; by = "cast"; }
  else if (embedding) { verdict = "a"; by = "embedding"; }
  return {
    id: c.id, screen: c.screen, family: c.family, kind: c.kind, op: c.op || null, truth: c.truth, holdout: !!c.holdout,
    verdict, by, loose: looseB ? "a" : null, intact, level: pick.level,
    distance: d && { band: Number(d.band.toFixed(4)), whole: Number(d.whole.toFixed(4)) },
    z: zBand == null ? null : { band: Number(zBand.toFixed(2)), whole: Number(zWhole.toFixed(2)) },
    cast: cast ? {
      source: cast.source,
      b: { hue: Number(cast.b.hue.toFixed(4)), saturation: Number(cast.b.saturation.toFixed(4)) },
      a: { hue: Number(cast.a.hue.toFixed(4)), saturation: Number(cast.a.saturation.toFixed(4)) },
      verdictB: !!castB, verdictA: !!castA,
    } : null,
    why: verdict ? by : castB && castA ? "both sides cast" : embedding ? "—" : "no view cleared its ceiling",
  };
}

// ----------------------------------------------------------------------------------------------------------- scoring

function tally(scored, cases) {
  const controls = scored.filter(s => s.kind === "control");
  const defects = scored.filter(s => s.kind === "defect");
  const decided = scored.filter(s => s.verdict);
  const correct = decided.filter(s => s.kind === "defect" && s.verdict === "a").length;
  const wrong = decided.filter(s => s.kind === "control").length;
  const by = {};
  for (const s of scored) {
    const key = s.kind === "control" ? "control:" + (s.op || "same") : s.op || "defect";
    const slot = (by[key] = by[key] || { cases: 0, decided: 0, correct: 0, wrong: 0, missed: [] });
    slot.cases++;
    if (s.verdict) { slot.decided++; if (s.kind === "control") slot.wrong++; else slot.correct++; }
    else if (s.kind === "defect") slot.missed.push(s.id);
  }
  // Abstention is a decision not to vote, and on this bench the honest count is per case, not per vote cast.
  return {
    cases: scored.length,
    decided: decided.length,
    correct,
    wrong,
    abstained: scored.length - decided.length,
    abstainRate: Number(((scored.length - decided.length) / scored.length).toFixed(3)),
    controls: controls.length,
    controlCount: controls.length,
    falsePositives: wrong,
    fpRate: controls.length ? Number((wrong / controls.length).toFixed(3)) : null,
    defectCount: defects.length,
    misses: defects.length - correct,
    wrongCases: decided.filter(s => s.kind === "control").map(s => s.id),
    wrongSides: [],
    missedCases: defects.filter(s => !s.verdict).map(s => s.id),
    byOperation: by,
  };
}

/** The original arm, replayed from the recorded rows, so the before/after table is computed and not quoted. */
function replayOriginal(cases, rows) {
  const FLOOR = 0.9, GAP = 0.06;
  const scored = cases.map(c => {
    const r = rows[c.id];
    const band = r ? [r.band.ref_a, r.band.ref_b] : [null, null];
    let verdict = null;
    if (band[0] != null && Math.abs(band[0] - band[1]) >= GAP && Math.min(band[0], band[1]) < FLOOR) {
      verdict = band[0] > band[1] ? "a" : "b";
    }
    return { id: c.id, kind: c.kind, op: c.op || null, truth: c.truth, verdict, holdout: !!c.holdout };
  });
  return tally(scored, cases);
}

// ------------------------------------------------------------------------------------------------------------ build

function build(dir) {
  const bench = read(path.join(dir, "bench", "bench.json"));
  const d3 = read(path.join(dir, "bench", "dinov3.json"));
  const rows = d3.rows;
  const cases = bench.cases.map(c => ({ ...c }));

  // A cast reading exists only where the pixels can be read. The approved capture is decoded once per screen.
  const cache = new Map();
  const stats = file => {
    const abs = path.resolve(ROOT, file);
    if (cache.has(abs)) return cache.get(abs);
    let v = null;
    try { v = imageStats(abs); } catch (e) { v = { error: String(e.message || e), file }; }
    cache.set(abs, v);
    return v;
  };
  let castRead = 0, castFromPixels = 0;
  const castMissing = [];
  for (const c of cases) {
    try {
      const ref = stats(c.approved);
      const a = stats(c.sides.a.pngFile), b = stats(c.sides.b.pngFile);
      c.cast = castEvidence(c, ref, a, b);
      if (!c.cast) { castMissing.push(c.id); continue; }
      castRead++;
      if (c.cast.source === "pixels") castFromPixels++;
    } catch (e) { castMissing.push(c.id); }
  }

  // Calibration uses the non-holdout cases only, and controls only. The holdout is scored, never used to fit.
  const calibration = cases.filter(c => !c.holdout);
  const base = baselines(calibration, rows);
  const allControls = calibration.filter(c => c.kind === "control" && c.cast);
  // A screen with three controls is pooled into its family; a family with none falls back to every calibration control.
  base.pool = {
    band: robust(allControls.map(c => 1 - rows[c.id].band.ref_b)),
    whole: robust(allControls.map(c => 1 - rows[c.id].whole.ref_b)),
  };
  const pooledAll = base.pool;

  // Floors are the loudest control on the calibration screens, times the stated margin. Nothing is fitted to a cast.
  const hueFloor = Math.max(...allControls.map(c => c.cast.b.hue)) * MARGIN;
  const satFloor = Math.max(...allControls.map(c => c.cast.b.saturation)) * MARGIN;
  const floors = { hue: hueFloor, saturation: satFloor, margin: MARGIN, from: allControls.map(c => c.id) };

  const scored = cases.map(c => scoreCase(c, rows, base, floors));
  const all = tally(scored, cases);
  const holdout = tally(scored.filter(s => s.holdout), cases);
  const calibrationOnly = tally(scored.filter(s => !s.holdout), cases);
  const loose = tally(scored.map(s => ({ ...s, verdict: s.verdict || s.loose, by: s.verdict ? s.by : s.loose ? "cast" : null })), cases);
  const original = replayOriginal(cases, rows);

  // The separation the cast gate bought, stated as numbers rather than a claim.
  const castCases = cases.filter(c => c.op === "tint" && c.cast);
  const controlHue = allControls.map(c => Number(c.cast.b.hue.toFixed(4))).sort((a, b) => a - b);
  const controlSat = allControls.map(c => Number(c.cast.b.saturation.toFixed(4))).sort((a, b) => a - b);
  const tintHue = castCases.map(c => Number(c.cast.b.hue.toFixed(4))).sort((a, b) => a - b);

  const record = {
    schema: "republic.game.dinov3calibrated/1",
    model: d3.model,
    at: new Date().toISOString(),
    record: d3.record,
    bench: { file: "QA/screenshots/game-survey/bench/bench.json", cases: cases.length, controls: all.controlCount, defects: all.defectCount },
    k: { value: K, views: ["band", "whole"], rule: "both views at or above k control scales past the family ceiling" },
    margin: MARGIN,
    floors: {
      hue: Number(floors.hue.toFixed(4)), saturation: Number(floors.saturation.toFixed(4)),
      note: "largest control hue distortion and saturation gain across the calibration controls, times the stated margin",
      controlHue, controlSaturation: controlSat, castCaseHue: tintHue,
    },
    baselines: {
      note: "controls only, holdout cases excluded; a screen with fewer than four controls is pooled into its family",
      family: Object.fromEntries(Object.entries(base.family).map(([f, b]) => [f, {
        controls: b.band.n,
        band: { median: Number(b.band.median.toFixed(4)), scale: Number(b.band.scale.toFixed(4)), ceiling: Number(b.band.ceiling.toFixed(4)) },
        whole: { median: Number(b.whole.median.toFixed(4)), scale: Number(b.whole.scale.toFixed(4)), ceiling: Number(b.whole.ceiling.toFixed(4)) },
      }])),
      screensPooled: [...new Set(scored.map(s => s.screen))].filter(s => !(base.screen[s] && base.screen[s].band.n >= 4)),
      pooledBand: { ceiling: Number(pooledAll.band.ceiling.toFixed(4)), scale: Number(pooledAll.band.scale.toFixed(4)) },
    },
    cast: {
      read: castRead, fromPixels: (() => { let n = 0; for (const c of cases) if (c.cast && c.cast.source === "pixels") n++; return n; })(),
      fromRecorded: (() => { let n = 0; for (const c of cases) if (c.cast && c.cast.source === "recorded") n++; return n; })(),
      missing: castMissing,
      source: castRead ? [...new Set(cases.filter(c => c.cast).map(c => c.cast.source))] : [],
      decisions: (() => {
        const out = {};
        for (const s of scored) if (s.by) { const k = (s.kind === "control" ? "control:" : "") + (s.op || "same"); out[k] = out[k] || { cast: 0, embedding: 0 }; out[k][s.by]++; }
        return out;
      })(),
      allControlsMax: { hue: Number(Math.max(...cases.filter(c => c.kind === "control" && c.cast).map(c => c.cast.b.hue)).toFixed(4)), saturation: Number(Math.max(...cases.filter(c => c.kind === "control" && c.cast).map(c => c.cast.b.saturation)).toFixed(4)) },
      note: "A cast is decided from the white point and the mean saturation of the pair. The damaged copies are not committed, so an archived run reads the values the perceptual instrument measured from them; a regenerated bench is read from the PNGs by this file.",
    },
    scores: { all, holdout, calibration: calibrationOnly, loose },
    before: { R2_recorded: { decided: 24, correct: 15, wrong: 9, falsePositives: 9, controls: 36 }, R2_replayed: pick(original) },
    after: pick(all),
    holdoutAfter: pick(holdout),
    stillFailing: all.missedCases,
    decisions: scored,
    note: "Computed from the recorded embeddings and captures. No model was run: the embedding arm is replayed from dinov3.json, and the cast gate reads the bench PNGs. Truth comes from how each case was built.",
  };
  return record;
}

const pick = s => ({ decided: s.decided, correct: s.correct, wrong: s.wrong, falsePositives: s.falsePositives, abstainRate: s.abstainRate, misses: s.misses, controlCount: s.controlCount, defectCount: s.defectCount });

function main() {
  const dir = path.resolve(ROOT, arg("dir", "QA/screenshots/game-survey"));
  const out = path.resolve(arg("out") || path.join(dir, "bench", "dinov3-calibrated.json"));
  const rec = build(dir);
  if (process.argv.includes("--probe")) {
    console.log("family baselines:");
    for (const [f, b] of Object.entries(rec.baselines.family)) console.log(" ", f.padEnd(12), "n=" + b.controls, "band ceil", b.band.ceiling, "whole ceil", b.whole.ceiling);
    console.log("floors: hue", rec.floors.hue, "sat", rec.floors.saturation, "control white-point max", rec.floors.controlHue.slice(-1)[0], "tint white-point min", rec.floors.castCaseHue[0]);
    console.log("after", JSON.stringify(rec.after), "loose colour gate", JSON.stringify(pick(rec.scores.loose)), "holdout", JSON.stringify(rec.holdoutAfter));
    console.log("cast read", rec.cast.read, JSON.stringify(rec.cast.source), "missing", rec.cast.missing.length);
    console.log("all controls (incl. holdout) max", JSON.stringify(rec.cast.allControlsMax), "against floors", rec.floors.hue, rec.floors.saturation);
    console.log("decisions by source:", JSON.stringify(rec.cast.decisions));
    const by = rec.scores.all.byOperation;
    for (const [k, v] of Object.entries(by)) console.log(" ", k.padEnd(22), "cases", v.cases, "decided", v.decided, "correct", v.correct, "wrong", v.wrong);
  }
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify(rec, null, 1) + "\n");
  console.log(JSON.stringify({
    out: path.relative(ROOT, out).split(path.sep).join("/"),
    before: rec.before.R2_replayed, after: rec.after, holdout: rec.holdoutAfter,
    castRead: rec.cast.read, missing: rec.cast.missing.length,
  }, null, 1));
}

module.exports = { robust, calibrated, cleared, castDeltas, castVerdict, castEvidence, imageStats, baselines, pickBase, scoreCase, tally, replayOriginal, build, K, MARGIN };
if (require.main === module) { try { main(); } catch (e) { console.error(e.stack || e.message); process.exitCode = 1; } }
