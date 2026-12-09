// The Art Director must be able to fail: these tests check that it learns a known preference, that it refuses to
// certify on noise or thin evidence, that it cannot launder AI labels into human ones, and that its comparison is
// blind and order-symmetric.
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), os = require("os"), path = require("path");
const { features, criterionReport, VECTOR_KEYS, CRITERIA } = require("../tools/qa/art-director/features");
const P = require("../tools/qa/art-director/preference");
const R = require("../tools/qa/art-director/review");
const png = require("../tools/qa/visual/png");

const picture = (w, h, fn) => {
  const data = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const [r, g, b, a = 255] = fn(x, y), o = (y * w + x) * 4;
    data[o] = r; data[o + 1] = g; data[o + 2] = b; data[o + 3] = a;
  }
  return png.encode({ w, h, data });
};

test("features are deterministic, bounded and describe the picture", () => {
  const dark = picture(64, 40, () => [10, 12, 16]);
  const bright = picture(64, 40, () => [235, 228, 210]);
  const a = features(dark), b = features(dark), c = features(bright);
  assert.deepStrictEqual(a.vector, b.vector, "the same bytes must give the same vector");
  assert.strictEqual(a.vector.length, VECTOR_KEYS.length);
  assert.ok(a.vector.every(v => v >= 0 && v <= 1), "every dimension is normalised");
  assert.ok(c.measured.meanLum > a.measured.meanLum + 0.5, "a bright picture measures brighter");
  assert.ok(c.measured.paperShare > a.measured.paperShare, "the paper share separates them");
  // a picture with structure must out-measure a flat one on detail
  const striped = picture(64, 40, (x, y) => ((x >> 2) + (y >> 2)) % 2 ? [240, 240, 240] : [20, 20, 20]);
  assert.ok(features(striped).measured.edgeDensity > a.measured.edgeDensity, "stripes carry more edge energy than a flat field");
});

test("criteria say what they can and cannot measure", () => {
  const rep = criterionReport(features(picture(48, 32, (x, y) => [x * 4, y * 6, 90])));
  for (const key of ["atmosphere", "composition", "hierarchy", "color"]) {
    assert.ok(rep[key].measured, key + " is measurable from pixels");
    assert.ok(rep[key].basis.length > 0 && rep[key].basis.every(b => VECTOR_KEYS.includes(b.key)));
  }
  for (const key of ["typography", "identity", "relevance"]) {
    assert.strictEqual(rep[key].measured, false, key + " must abstain rather than invent a number");
    assert.match(rep[key].reason, /needs evidence/);
  }
  assert.deepStrictEqual(Object.keys(rep).sort(), Object.keys(CRITERIA).sort(), "every criterion is reported");
});

// a known taste: dimension weights, applied to random pictures
const truth = [1, 0.6, -0.4, 0.2, 0.8], rnd = s => { let x = s >>> 0 || 1; return () => (x ^= x << 13, x >>>= 0, x ^= x >> 17, x ^= x << 5, x >>>= 0, x / 4294967296); };
const vec = s => { const r = rnd(s); return truth.map(() => r()); };
const rows = Array.from({ length: 200 }, (_, i) => { const a = vec(i + 1), b = vec(i + 9001); return { a, b, y: truth.reduce((s, w, j) => s + w * (a[j] - b[j]), 0) > 0 ? 1 : 0 }; });
const pair = r => ({ d: r.a.map((v, i) => v - r.b[i]), y: r.y });

test("the preference head recovers a known taste and is certified on enough evidence", () => {
  const model = P.train(rows.slice(0, 150).map(pair), { epochs: 3000 });
  const held = rows.slice(150).map(r => ({ p: P.prob(model, r.a, r.b), y: r.y }));
  const acc = P.accuracy(held);
  assert.ok(acc.acc > 0.9, "held-out accuracy should be high on a learnable preference, got " + acc.acc);
  assert.ok(acc.ci[0] > 0.5, "the Wilson interval must clear chance");
  const verdict = P.verdictOf(model, held);
  assert.strictEqual(verdict.verdict, "certified", verdict.reasons.join("; "));
});

test("noise is reported as descriptive, never certified", () => {
  const noise = Array.from({ length: 150 }, (_, i) => ({ d: vec(i + 3).map((v, j) => v - vec(i + 70)[j]), y: i % 2 }));
  const model = P.train(noise, { epochs: 400 }), r = rnd(5);
  const held = Array.from({ length: 60 }, () => ({ p: r(), y: r() < 0.5 ? 1 : 0 }));
  const verdict = P.verdictOf(model, held);
  assert.notStrictEqual(verdict.verdict, "certified");
  assert.ok(verdict.reasons.some(x => /chance|below|calibration/.test(x)), "a reason must be given: " + verdict.reasons.join("; "));
});

test("a head trained on a few comparisons may describe but may not certify", () => {
  const model = P.train(rows.slice(0, 6).map(pair), { epochs: 500 });
  const held = rows.slice(150).map(r => ({ p: P.prob(model, r.a, r.b), y: r.y }));
  const verdict = P.verdictOf(model, held);
  assert.strictEqual(verdict.verdict, "descriptive-only");
  assert.ok(verdict.reasons.some(x => /6 verified comparisons/.test(x)));
  assert.strictEqual(P.verdictOf(null, held).verdict, "no-evidence");
});

test("calibration is measured, not asserted", () => {
  const model = P.train(rows.slice(0, 150).map(pair), { epochs: 3000 });
  const held = rows.slice(150).map(r => ({ p: P.prob(model, r.a, r.b), y: r.y }));
  const cal = P.reliability(held, 5);
  assert.ok(cal.ece != null && cal.brier != null && cal.table.length === 5);
  assert.strictEqual(cal.table.reduce((s, t) => s + t.n, 0), held.length, "every prediction lands in a bin");
  const over = P.reliability(held.map(() => ({ p: 0.99, y: 0 })), 5);
  assert.ok(over.ece > 0.8, "confident wrong predictions must show as miscalibration");
});

test("only provenanced verdicts become training data", () => {
  const hex = c => c.repeat(64), ok = { schema: 1, pairs: [{ a: hex("a"), b: hex("b"), winner: "a", source: "owner", at: "2026-12-08" }] };
  assert.strictEqual(R.validateEvidence(ok).ok, true);
  const bad = s => R.validateEvidence({ schema: 1, pairs: [s] }).errors;
  assert.match(bad({ a: hex("a"), b: hex("a"), winner: "a", source: "owner", at: "x" }).join(), /itself/);
  assert.match(bad({ a: hex("a"), b: hex("b"), winner: "c", source: "owner", at: "x" }).join(), /winner/);
  assert.match(bad({ a: hex("a"), b: hex("b"), winner: "a", source: "vibes", at: "x" }).join(), /source/);
  assert.match(bad({ a: hex("a"), b: hex("b"), winner: "a", source: "owner" }).join(), /date/);
  assert.match(bad({ a: hex("a"), b: hex("b"), winner: "a", source: "ai" }).join(), /name the model/);
  assert.match(bad({ a: hex("a"), b: hex("b"), winner: "a", source: "curated" }).join(), /provenance/);
  const mixed = R.validateEvidence({ schema: 1, pairs: [...ok.pairs, { a: hex("c"), b: hex("d"), winner: "b", source: "ai", model: "qwen3-vl", why: "machine review" }] });
  assert.strictEqual(mixed.verified, 1, "an AI label is not verified evidence");
  assert.strictEqual(mixed.excluded, 1);
});

test("the held-out split keeps an image out of both sides", () => {
  const p = (a, b, screen) => ({ a: a.repeat(64), b: b.repeat(64), screen });
  const pairs = [p("1", "2", "office"), p("1", "3", "office"), p("4", "5", "press"), p("6", "7", "press")];
  const { train, holdout, dropped } = R.splitHoldout(pairs, 2);
  const trainImages = new Set(train.flatMap(x => [x.a, x.b]));
  assert.ok(holdout.every(x => !trainImages.has(x.a) && !trainImages.has(x.b)), "no held-out image may appear in training");
  assert.strictEqual(train.length + holdout.length + dropped, pairs.length, "nothing disappears silently");
});

test("comparison is blind, order-symmetric and refuses near-ties", () => {
  const model = P.train(rows.slice(0, 150).map(pair), { epochs: 3000 });
  const a = rows[0].a, b = rows[1].a;
  const one = R.pairDecision(model, a, b, 7), two = R.pairDecision(model, a, b, 7);
  assert.deepStrictEqual(one, two, "the same seed gives the same review");
  assert.strictEqual(one.both_orders_agree, true, "a real preference survives the order swap");
  const tie = R.pairDecision(model, a, a, 7);
  assert.match(tie.verdict, /indistinguishable/, "an image against itself can never be a preference");
  assert.strictEqual(R.pairDecision(null, a, b).verdict, "no-evidence");
});

test("active queries ask where the head is least certain", () => {
  const model = P.train(rows.slice(0, 150).map(pair), { epochs: 3000 });
  const items = [{ id: "aaa", x: rows[0].a }, { id: "bbb", x: rows[0].b }, { id: "ccc", x: rows[2].a }];
  const q = P.nextQueries(model, items, 2);
  assert.strictEqual(q.length, 2);
  assert.ok(q.every(x => x.uncertainty <= 0.5), "uncertainty is the distance from a coin flip");
  const asked = P.nextQueries(model, items, 9).map(x => [x.a, x.b].sort().join("|"));
  const again = P.nextQueries(model, items, 9, new Set(asked));
  assert.ok(again.every(x => !asked.includes([x.a, x.b].sort().join("|"))), "a comparison already given is not asked twice");
});


test("held-out screen groups and shared images stay entirely separate", () => {
  const pairs = [
    {a:"a",b:"b",screen:"Office"}, {a:"c",b:"d",screen:"Office"},
    {a:"d",b:"e",screen:"Press"}, {a:"f",b:"g",screen:"Courts"},
    {a:"h",b:"i",screen:"Courts"}
  ];
  const {train,holdout,dropped} = R.splitHoldout(pairs, 2);
  assert.ok(train.length && holdout.length);
  assert.equal(dropped,0);
  assert.equal(train.length+holdout.length,pairs.length);
  for (const a of train) for (const b of holdout) {
    assert.notEqual(a.screen,b.screen);
    assert.ok(![a.a,a.b].some(x=>[b.a,b.b].includes(x)));
  }
  assert.deepEqual(R.splitHoldout(pairs.slice(0,3)).holdout,[]);
});
test("pair decision is invariant to input order and random presentation", () => {
  const model = {weights:[4],temperature:1};
  for(let seed=1;seed<=32;seed++){
    const ab=R.pairDecision(model,[1],[0],seed);
    const ba=R.pairDecision(model,[0],[1],seed);
    assert.equal(ab.both_orders_agree,true);
    assert.equal(ba.both_orders_agree,true);
    assert.equal(ab.verdict,"clear preference");
    assert.equal(ba.verdict,"clear preference");
    assert.equal(ab.confidence,ba.confidence);
    assert.ok(Math.abs(ab.probability_first_wins+ba.probability_first_wins-1)<0.0002);
  }
});
