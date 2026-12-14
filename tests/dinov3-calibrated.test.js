"use strict";
// Tests for the calibrated DINOv3 rule and the colour-cast gate. Offline: no model, no browser, synthetic frames only
// plus the record this lane already wrote.

const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs"), os = require("os"), path = require("path");
const m = require("../tools/qa/art-director/dinov3-calibrated.js");
const png = require("../tools/qa/visual/png.js");

const ROOT = path.join(__dirname, "..");
const RECORD = path.join(ROOT, "QA/screenshots/game-survey/bench/dinov3-calibrated.json");

test("robust() reports the median, a positive scale and the loudest sample", () => {
  const b = m.robust([0.02, 0.11, 0.35]);
  assert.equal(b.n, 3);
  assert.equal(b.median, 0.11);
  assert.equal(b.ceiling, 0.35);
  assert.ok(b.scale > 0, "scale must be positive so it can divide");
  const flat = m.robust([0.05, 0.05, 0.05]);
  assert.equal(flat.scale, 0.005, "a flat sample falls back to the stated smallest scale");
  assert.equal(m.robust([]).median, null);
  assert.equal(m.robust([NaN, Infinity]).n, 0, "non-finite samples are ignored");
});

test("calibrated() is zero at the ceiling and counts scales past it", () => {
  const base = { ceiling: 0.1, scale: 0.01 };
  // At the ceiling the score is a hair below zero: the epsilon keeps a case exactly on a maximum from reading as cleared.
  assert.ok(m.calibrated(0.1, base) < 0 && m.calibrated(0.1, base) > -0.02);
  assert.ok(m.calibrated(0.15, base) > 4.9 && m.calibrated(0.15, base) < 5.1);
  assert.ok(m.calibrated(0.05, base) < 0, "a quiet frame scores below zero, not zero");
  assert.equal(m.calibrated(0.5, null), null);
  assert.equal(m.calibrated(NaN, base), null);
});

test("cleared() needs the stated k on both views, so one view alone abstains", () => {
  assert.equal(m.cleared(1.0), true);
  assert.equal(m.cleared(0.99), false);
  assert.equal(m.cleared(3, 2), true);
  assert.equal(m.cleared(null), false);
});

test("pickBase() uses a screen with four controls, otherwise its family, otherwise the pool", () => {
  const base = {
    screen: { thin: { band: { n: 3 }, whole: { n: 3 } }, fat: { band: { n: 5 }, whole: { n: 5 } } },
    family: { F: { band: { n: 9 }, whole: { n: 9 } } },
    pool: { band: { n: 4 }, whole: { n: 4 } },
  };
  assert.equal(m.pickBase(base, "fat", "F").level, "screen");
  assert.equal(m.pickBase(base, "thin", "F").level, "family");
  assert.equal(m.pickBase(base, "unknown", "nope").level, "pool");
});

function solidWithPaper(w, h, paper, plate) {
  // A frame like a screenshot: a dark plate with a bright paper area, so the paper statistic has something to find.
  const img = png.solid(w, h, [plate, plate, plate, 255]);
  png.fillRect(img, 0, 0, w, Math.round(h * 0.25), [paper[0], paper[1], paper[2], 255]);
  return img;
}

test("imageStats() reads the paper colour of a frame, not its plate", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "cast-"));
  const file = path.join(dir, "paper.png");
  fs.writeFileSync(file, png.encode(solidWithPaper(40, 40, [220, 210, 190], 20)));
  const s = m.imageStats(file);
  assert.ok(s, "the frame must be readable");
  assert.ok(Math.abs(s.paper[0] - 220) < 3 && Math.abs(s.paper[2] - 190) < 3, `paper ${s.paper}`);
  assert.ok(s.saturation >= 0 && s.saturation <= 1);
  fs.rmSync(dir, { recursive: true, force: true });
});

test("castDeltas() and castVerdict() call a hue pull with saturation gain a cast, and nothing else", () => {
  const ref = { paper: [200, 200, 200], saturation: 0.1 };
  const tinted = { paper: [210, 226, 198], saturation: 0.16 };
  const jpeg = { paper: [201, 200, 200], saturation: 0.101 };
  const floor = { hue: 0.02, saturation: 0.02 };
  const dTint = m.castDeltas(ref, tinted), dJpeg = m.castDeltas(ref, jpeg);
  assert.ok(dTint.hue > floor.hue && dTint.saturation > floor.saturation, JSON.stringify(dTint));
  assert.equal(m.castVerdict(dTint, floor), true);
  assert.equal(m.castVerdict(dJpeg, floor), false, "a re-encode must not read as a cast");
  assert.equal(m.castVerdict({ hue: 0.3, saturation: 0.2 }, floor, false), false, "a cast to a picture that changed shape is not a cast");
  assert.equal(m.castVerdict(null, floor), false);
  assert.equal(m.castVerdict(dTint, null), false);
});

test("castEvidence() prefers the pixels and falls back to the recorded colour channels", () => {
  const caseWithPixels = { measured: { perceptual: { whitePoint: [0, 0], saturation: [0, 0] } } };
  const ref = { paper: [200, 200, 200], saturation: 0.1 }, a = { ...ref }, b = { paper: [210, 226, 198], saturation: 0.16 };
  const px = m.castEvidence(caseWithPixels, ref, a, b);
  assert.equal(px.source, "pixels");
  assert.ok(px.b.hue > 0 && px.b.saturation > 0);
  const rec = m.castEvidence({ measured: { perceptual: { whitePoint: [0.001, 0.04], saturation: [0, 0.15] } } }, ref, { error: "ENOENT" }, b);
  assert.equal(rec.source, "recorded");
  assert.equal(rec.b.hue, 0.04);
  assert.equal(m.castEvidence({}, null, null, null), null);
});

test("tally() counts a decided control as wrong and an undecided defect as missed", () => {
  const scored = [
    { id: "c1", kind: "control", op: "recompress", verdict: "a", truth: "tie" },
    { id: "c2", kind: "control", op: "same", verdict: null, truth: "tie" },
    { id: "d1", kind: "defect", op: "tint", verdict: "a", truth: "a" },
    { id: "d2", kind: "defect", op: "blur", verdict: null, truth: "a" },
  ];
  const t = m.tally(scored, scored);
  assert.equal(t.decided, 2);
  assert.equal(t.correct, 1);
  assert.equal(t.wrong, 1);
  assert.equal(t.falsePositives, 1);
  assert.equal(t.controlCount, 2);
  assert.equal(t.misses, 1);
  assert.deepEqual(t.wrongCases, ["c1"]);
  assert.deepEqual(t.missedCases, ["d2"]);
});

test("the written record holds the measured result: no control is called, and a cast is decided as one", () => {
  if (!fs.existsSync(RECORD)) {
    assert.ok(true, "no record on disk: the scoring run has not been made in this checkout");
    return;
  }
  const r = JSON.parse(fs.readFileSync(RECORD, "utf8"));
  assert.equal(r.schema, "republic.game.dinov3calibrated/1");
  assert.equal(r.scores.all.correct, r.scores.all.decided - r.scores.all.wrong);
  assert.equal(r.scores.all.falsePositives, 0, "the calibrated rule called a control: " + JSON.stringify(r.scores.all.wrongCases));
  assert.ok(r.after.decided >= r.before.R2_replayed.correct, "the rule must decide at least as many defects as the old arm got right");
  assert.ok(r.cast.fromPixels + r.cast.fromRecorded === r.bench.cases, "every case needs colour evidence, from pixels or from the record");
  const tint = r.cast.decisions.tint || { cast: 0 };
  assert.equal(tint.cast, 12, "all twelve casts must be decided by the cast gate, not the embedding");
  assert.equal(r.scores.holdout.falsePositives, 0, "the holdout must not be called either");
  assert.ok(r.floors.hue > 0 && r.floors.saturation > 0);
});
