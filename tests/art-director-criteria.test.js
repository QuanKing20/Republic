"use strict";
// Three criteria that used to abstain now have a channel. Each must still abstain without it, and the
// owner's findings must never become training data.
const test = require("node:test");
const assert = require("node:assert");
const C = require("../tools/qa/art-director/criteria");
const O = require("../tools/qa/art-director/owner-feedback");
const R = require("../tools/qa/art-director/review");
const { features, VECTOR_KEYS } = require("../tools/qa/art-director/features");
const { encode, solid, fillRect } = require("../tools/qa/visual/png.js");

const sample = (o = {}) => ({ size: 16, weight: 400, family: "Georgia, serif", chars: 120, contrast: 7.2, ...o });

test("typography abstains without a specimen and reads a scale when it has one", () => {
  assert.strictEqual(C.typographyReport(null).measured, false);
  const good = C.typographyReport({ samples: [sample({ size: 44, weight: 700 }), sample({ size: 22 }), sample({ size: 16 }), sample({ size: 13 })], measure: { maxChars: 72 } });
  assert.strictEqual(good.measured, true);
  assert.strictEqual(good.basis.find(b => b.key === "typeSteps").value, 4);
  assert.strictEqual(good.verdict, "consistent");
  assert.deepStrictEqual(good.concerns, []);
  // and it can fail: too many steps, too many families, a long measure and thin body contrast
  const bad = C.typographyReport({
    samples: [8, 10, 12, 15, 18, 22, 27, 33, 40, 49, 60].map((size, i) => sample({ size, family: "Family" + (i % 5) + ", serif", contrast: 3.1 })),
    measure: { maxChars: 160 },
  });
  assert.strictEqual(bad.verdict, "needs work");
  assert.strictEqual(bad.basis.find(b => b.key === "typeSteps").value, 11);
  assert.ok(bad.concerns.some(c => /type steps from/.test(c)));
  const near = C.typographyReport({ samples: [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 44].map(size => sample({ size })) });
  assert.ok(near.basis.find(b => b.key === "typeSteps").value < 10, "nearby resolved sizes are grouped into visual steps");
  assert.ok(!near.concerns.some(c => /type steps from/.test(c)), "raw size count must not trigger a scale failure");
  assert.ok(bad.concerns.some(c => /families/.test(c)));
  assert.ok(bad.concerns.some(c => /characters/.test(c)));
  assert.ok(bad.concerns.some(c => /contrast/.test(c)));
});

test("relevance abstains without a declared subject or with too little text, and can say off subject", () => {
  assert.strictEqual(C.relevanceReport("NoSuchTab", ["x"]).measured, false);
  assert.strictEqual(C.relevanceReport("Office", [{ text: "short" }]).measured, false);
  const filler = "The chamber is in session and the calendar is set for the spring with two bills waiting on a chair in committee for a week, and staff have prepared the summaries for the members.";
  const off = C.relevanceReport("Energy", [{ text: filler }]);
  assert.strictEqual(off.measured, true);
  assert.strictEqual(off.verdict, "off subject");
  const on = C.relevanceReport("Energy", [{ text: filler + " The grid lost capacity at the plant, and the fuel mix moved emission rates at the retail rate hearing." }]);
  assert.strictEqual(on.verdict, "on subject");
  const terms = on.basis.find(b => b.key === "subjectTerms");
  assert.strictEqual(terms.value.split("/")[1], "8", "the denominator is the declared lexicon");
  assert.ok(+terms.value.split("/")[0] >= 2, "the subject words present are counted: " + terms.value);
  assert.strictEqual(off.basis.find(b => b.key === "subjectTerms").value.split("/")[0], "0");
});

test("identity abstains without materials, and reports a frame that is not built from the declared tokens", () => {
  const buf = encode(solid(200, 120, [255, 0, 255])); // a magenta frame: no declared token within reach
  const f = features(buf);
  assert.ok(f.materials && typeof f.materials.tokenCoverage === "number");
  assert.strictEqual(C.identityReport(null).measured, false);
  const magenta = C.identityReport(f);
  assert.strictEqual(magenta.measured, true);
  assert.ok(magenta.concerns.some(c => /declared material token/.test(c)));
  // the declared slate is within reach, so the same check passes on it
  const slate = C.identityReport(features(encode(solid(200, 120, [13, 18, 26]))));
  assert.strictEqual(slate.verdict, "consistent");
});

test("identity notices a render that is indistinguishable from another workspace", () => {
  const f = features(encode(solid(60, 60, [40, 50, 60])));
  const twin = C.identityReport(f, { vectors: [f.vector, f.vector] });
  assert.ok(twin.concerns.some(c => /indistinguishable/.test(c)));
  const distinct = C.identityReport(f, { vectors: [VECTOR_KEYS.map(() => 0.99)] });
  assert.deepStrictEqual(distinct.concerns, []);
});

test("the material measurement is reported beside the vector, so a stored model stays valid", () => {
  const f = features(encode(solid(40, 40, [240, 232, 214])));
  assert.strictEqual(VECTOR_KEYS.length, 18, "the preference vector must not change size");
  assert.strictEqual(f.vector.length, 18);
  assert.ok(f.materials.tokenShare.paper > 0.9, "a paper-coloured frame is measured as paper");
});

test("expandReport keeps the original abstentions when a channel is missing", () => {
  const f = features(encode(solid(40, 40, [30, 30, 30])));
  const got = C.expandReport(f);
  assert.strictEqual(got.typography.measured, false);
  assert.strictEqual(got.relevance.measured, false);
  assert.strictEqual(got.identity.measured, true, "identity only needs the render");
});

test("the owner's rubric imports as constraints, and every rule must be an owner observation", () => {
  const rubric = O.load();
  const got = O.fromRubric(rubric);
  assert.deepStrictEqual(got.errors, []);
  assert.strictEqual(got.feedback.length, 15);
  assert.ok(got.feedback.every(f => f.source === "owner" && f.trains === false));
  assert.ok(got.feedback.every(f => /design-rubric\.json/.test(f.provenance)), "each record keeps its provenance");
  // a rule that is not owner-labelled is refused rather than relabelled as the owner's
  const mixed = O.fromRubric({ rules: [{ id: "PT-900", criterion: "x", label: "inferred", confidence: "guess" }] });
  assert.strictEqual(mixed.feedback.length, 0);
  assert.ok(mixed.errors.some(e => /not an owner observation/.test(e)));
  // and a rule with no criterion is an error, not a silent drop
  assert.ok(O.fromRubric({ rules: [{ id: "PT-901", label: "owner-observed" }] }).errors.length);
});

test("findings are matched to screens, and never reach training", () => {
  const { feedback } = O.fromRubric(O.load());
  const energy = O.constraintsFor(feedback, "Energy");
  assert.deepStrictEqual(energy.map(f => f.id), ["PT-014"]);
  assert.deepStrictEqual(O.constraintsFor(feedback, "NoSuchTab"), []);
  // the rubric says "News"; the workspace is "Press". An alias is what makes the finding reachable.
  assert.deepStrictEqual(O.constraintsFor(feedback, "Press").map(f => f.id), ["PT-015"]);
  assert.deepStrictEqual(O.constraintsFor(feedback, "press").map(f => f.id), ["PT-015"]);
  // training reads only `pairs`: a store full of findings still has nothing to learn from
  assert.throws(() => R.trainFromEvidence({ schema: 1, pairs: [], feedback }), /no verified comparisons/);
});
