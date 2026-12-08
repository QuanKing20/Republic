"use strict";
// Batch 005 review of tools/qa/gui/visual-style-gate.js: its decision functions were never loaded by any test. These pin the thresholds the art gate promises.
const test = require("node:test"), assert = require("node:assert/strict"), G = require("../tools/qa/gui/visual-style-gate.js");
const ok = { paintedCoherence: 80, environmentCredibility: 80, textureDetail: 80, paletteCoherence: 80, cartoonSeverity: 10, reason: "fixture" };
test("valid: exactly the five integer scores 0-100 and a reason of 1-600 characters, nothing else", () => {
  assert.equal(G.valid(ok), true);
  for (const bad of [null, undefined, {}, { ...ok, extra: 1 }, { ...ok, reason: "" }, { ...ok, reason: "   " }, { ...ok, reason: "x".repeat(601) }, { ...ok, paintedCoherence: 70.5 }, { ...ok, paintedCoherence: "70" }, { ...ok, paintedCoherence: -1 }, { ...ok, paintedCoherence: 101 }, { ...ok, cartoonSeverity: NaN }]) assert.equal(G.valid(bad), false, JSON.stringify(bad));
  assert.equal(G.valid({ ...ok, paintedCoherence: 0, cartoonSeverity: 100 }), true, "0 and 100 are in range");
  assert.equal(G.valid({ ...ok, reason: "x".repeat(600) }), true);
  const { reason, ...noReason } = ok; assert.equal(G.valid(noReason), false);
});
test("judge: the four quality scores average to at least 70, cartoon severity at most 25, painted and environment at least 65", () => {
  assert.equal(G.judge(ok).score, 80); assert.equal(G.judge(ok).pass, true);
  assert.equal(G.judge({ ...ok, paintedCoherence: 70, environmentCredibility: 70, textureDetail: 70, paletteCoherence: 70 }).pass, true, "an average of exactly 70 passes");
  assert.equal(G.judge({ ...ok, paintedCoherence: 70, environmentCredibility: 70, textureDetail: 70, paletteCoherence: 69 }).pass, false, "69.75 fails");
  assert.equal(G.judge({ ...ok, cartoonSeverity: 25 }).pass, true); assert.equal(G.judge({ ...ok, cartoonSeverity: 26 }).pass, false);
  assert.equal(G.judge({ ...ok, paintedCoherence: 65, textureDetail: 100, paletteCoherence: 100 }).pass, true, "painted 65 is the floor");
  assert.equal(G.judge({ ...ok, paintedCoherence: 64, textureDetail: 100, paletteCoherence: 100 }).pass, false, "painted 64 fails although the average is high");
  assert.equal(G.judge({ ...ok, environmentCredibility: 64, textureDetail: 100, paletteCoherence: 100 }).pass, false);
  assert.equal(G.judge({ ...ok, environmentCredibility: 65, textureDetail: 100, paletteCoherence: 100 }).pass, true);
  assert.throws(() => G.judge({ ...ok, cartoonSeverity: "10" }), /invalid rubric/);
  assert.throws(() => G.judge(null), /invalid rubric/);
});
test("consensus: both ratings must pass and no score may differ by more than 25", () => {
  assert.equal(G.consensus(ok, ok).pass, true); assert.equal(G.consensus(ok, ok).spread, 0);
  assert.equal(G.consensus(ok, { ...ok, textureDetail: 100 }).spread, 20);
  const far = { ...ok, textureDetail: 55, paletteCoherence: 100 }; assert.equal(G.judge(far).pass, true);
  assert.equal(G.consensus(ok, far).spread, 25); assert.equal(G.consensus(ok, far).pass, true, "a spread of exactly 25 is accepted");
  assert.equal(G.consensus(ok, { ...far, textureDetail: 54 }).pass, false, "a spread of 26 is not");
  assert.equal(G.consensus(ok, { ...ok, cartoonSeverity: 90, paintedCoherence: 20 }).pass, false);
  assert.deepEqual(G.consensus(ok, ok).ratings, [ok, ok]);
});
test("calibration: the known-good sample must pass and the known-bad must fail with a cartoon severity of at least 45 in every rating", () => {
  const good = G.consensus(ok, ok), bad = G.consensus({ ...ok, cartoonSeverity: 90, paintedCoherence: 20 }, { ...ok, cartoonSeverity: 90, paintedCoherence: 20 });
  assert.equal(G.calibration(good, bad), true);
  assert.equal(G.calibration(good, good), false, "a bad sample that passes means the model cannot tell them apart");
  assert.equal(G.calibration(bad, bad), false, "a good sample that fails means the model is too strict");
  const weakBad = G.consensus({ ...ok, cartoonSeverity: 44, paintedCoherence: 20 }, { ...ok, cartoonSeverity: 90, paintedCoherence: 20 });
  assert.equal(weakBad.pass, false); assert.equal(G.calibration(good, weakBad), false, "a failure without a clear cartoon rating is not a valid negative");
  assert.equal(G.calibration(good, G.consensus({ ...ok, cartoonSeverity: 45, paintedCoherence: 20 }, { ...ok, cartoonSeverity: 45, paintedCoherence: 20 })), true, "45 is the floor");
});
