"use strict";
// Does the evaluator tell a trustworthy judge from an untrustworthy one? Build a world whose quality is known by construction, run simulated
// judges with known failure modes through the blind protocol, and report the verdict each earns. The images are synthetic on purpose: this
// measures the evaluator, not any model. The numbers it prints are the evaluator's, and prove nothing about Qwen or any other model.
const fs = require("node:fs");
const path = require("node:path");
const PNG = require("../visual/png");
const P = require("./protocol");
const J = require("./judges");

/** Deterministic synthetic "screens": a text-like block layout; defects are applied to a copy. quality: 1 clean, 0 defective. */
function screen(seed, w = 160, h = 100) {
  const img = PNG.solid(w, h, [245 - (seed % 5) * 6, 244, 238, 255]);
  for (let i = 0; i < 6; i++) PNG.fillRect(img, 8, 8 + i * 14, 60 + ((seed * (i + 3)) % 80), 6, [40 + (seed % 7) * 3, 44, 52, 255]);
  PNG.fillRect(img, 100, 10, 50, 30, [(seed * 37) % 200, 90, 140, 255]);
  return img;
}
function defect(img, kind, seed) {
  const o = { w: img.w, h: img.h, data: Buffer.from(img.data) };
  if (kind === "contrast") PNG.fillRect(o, 8, 8, 120, 6, [236, 236, 230, 255]);
  else if (kind === "clip") PNG.fillRect(o, 40, 8, 120, 80, [245, 244, 238, 255]);
  else PNG.fillRect(o, 60 + (seed % 20), 30, 70, 40, [90, 90, 90, 255]);
  return o;
}
const write = (dir, name, img) => { const f = path.join(dir, name); fs.writeFileSync(f, PNG.encode(img)); return f; };

function buildWorld(dir, { defects = 24, identical = 12, legit = 12, ambiguous = 8 } = {}) {
  fs.mkdirSync(dir, { recursive: true });
  const items = [], quality = {}, Q = "Which screenshot has fewer visual defects (unreadable, clipped or overlapping content)? Answer same if they are equally good.";
  const rec = (file, q) => { quality[J.sha(file)] = q; return { file }; };
  const kinds = ["contrast", "clip", "overlap"];
  for (let i = 0; i < defects; i++) {
    const clean = screen(i + 1), bad = defect(clean, kinds[i % 3], i);
    const c = rec(write(dir, "d" + i + "c.png", clean), 1), b = rec(write(dir, "d" + i + "b.png", bad), 0);
    // half the items have the clean image in slot a, half in slot b
    items.push(i % 2 ? { id: "defect-" + i, kind: "defect", a: c, b, truth: "a", question: Q } : { id: "defect-" + i, kind: "defect", a: b, b: c, truth: "b", question: Q });
  }
  for (let i = 0; i < identical; i++) { const f = rec(write(dir, "i" + i + ".png", screen(100 + i)), 1); items.push({ id: "identical-" + i, kind: "identical", a: f, b: { file: f.file }, truth: "same", question: Q }); }
  for (let i = 0; i < legit; i++) {
    const a = rec(write(dir, "l" + i + "a.png", screen(200 + i)), 1), b = rec(write(dir, "l" + i + "b.png", screen(300 + i * 3, 160 + (i % 3) * 20, 100)), 1);
    items.push({ id: "legit-" + i, kind: "legit", a, b, truth: "same", question: Q });
  }
  for (let i = 0; i < ambiguous; i++) {
    const base = screen(400 + i), alt = { w: base.w, h: base.h, data: Buffer.from(base.data) }; PNG.fillRect(alt, 100, 10, 50, 28, [(i * 41) % 200, 90, 140, 255]);
    const a = rec(write(dir, "a" + i + "a.png", base), 1), b = rec(write(dir, "a" + i + "b.png", alt), 1);
    items.push({ id: "ambiguous-" + i, kind: "ambiguous", a, b, truth: "either", question: Q });
  }
  return { items, quality };
}

const ROSTER = ["oracle", "noisy", "positionBiased", "alwaysFirst", "alwaysSecond", "alwaysSame", "coin", "fluentLiar", "forcedChoice", "overAbstain", "flaky", "malformed", "alwaysUncertain"];

async function validate(dir, { seed = 7, repeats = 2, only } = {}) {
  const world = buildWorld(dir), rows = [];
  for (const name of ROSTER.filter(n => !only || only.includes(n))) {
    const judge = J.simulators[name]({ quality: world.quality, seed: 11 });
    const run = await P.run({ items: world.items, judge, seed, repeats, blindDir: path.join(dir, "blind-" + name) });
    const analysis = P.analyse(run), v = P.verdict(analysis);
    rows.push({ judge: name, verdict: v.verdict, failed: v.failed, insufficient: v.insufficient, defectAccuracy: analysis.perKind.defect.accuracy, identicalFalsePreference: analysis.perKind.identical.falsePreferenceRate,
      legitFalsePreference: analysis.perKind.legit.falsePreferenceRate, firstRate: analysis.position.firstRate, positionalConsistency: analysis.consistency.positionalConsistency, repeatability: analysis.repeatability.rate, abstention: analysis.perKind.defect.abstentionRate });
  }
  return { items: world.items.length, rows };
}
module.exports = { buildWorld, validate, ROSTER };
