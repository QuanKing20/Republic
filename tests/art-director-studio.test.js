"use strict";
// The owner's comparison studio must be blind, self-contained, and impossible to import dishonestly.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs"), os = require("os"), path = require("path"), crypto = require("crypto");
const { encode, solid } = require("../tools/qa/visual/png.js");
const S = require("../tools/qa/art-director/studio");
const R = require("../tools/qa/art-director/review");

const ROOT = path.join(__dirname, "..");
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const rel = p => path.relative(ROOT, p).split(path.sep).join("/");

function fixture() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "republic-studio-"));
  const a = path.join(dir, "build-warm-glow.png"), b = path.join(dir, "candidate-cool-paper.png");
  const img = (rgb) => { const i = solid(240, 150, rgb); for (let y = 0; y < 150; y += 6) for (let x = 0; x < 240; x += 6) { const o = (y * 240 + x) * 4; i.data[o] = 240 - i.data[o]; } return encode(i); };
  fs.writeFileSync(a, img([40, 52, 70]));
  fs.writeFileSync(b, img([180, 150, 90]));
  return { dir, a, b, shaA: sha(fs.readFileSync(a)), shaB: sha(fs.readFileSync(b)) };
}

test("a comparison needs both images and the studio refuses an empty set", () => {
  assert.throws(() => S.decisionsFrom({ comparisons: [{ a: "x.png" }] }), /needs both a and b/);
  assert.throws(() => S.decisionsFrom({ nothing: true }), /nothing to compare/);
});

test("the published page never reveals which candidate is which", () => {
  const f = fixture(), out = path.join(f.dir, "studio");
  const manifest = path.join(f.dir, "manifest.json");
  fs.writeFileSync(manifest, JSON.stringify({ title: "Republic — Office comparison", comparisons: [{ a: rel(f.a), b: rel(f.b), screen: "Office" }] }));
  const got = S.build(rel(manifest), out, { seed: 3 });
  assert.strictEqual(got.comparisons, 1);
  const html = fs.readFileSync(path.join(out, "index.html"), "utf8");
  // the variant names are the answer key; they may appear nowhere on the page before the choice
  assert.ok(!/warm-glow|cool-paper/.test(html), "the page leaks the candidate names it is supposed to hide");
  assert.ok(/Candidate A/.test(html) && /Candidate B/.test(html));
  // and the copied files are named by comparison and side, not by variant
  assert.deepStrictEqual(fs.readdirSync(path.join(out, "assets")), ["p001-a.png", "p001-b.png"]);
  // it must work by double-clicking: no network, no module, no fetch of a sibling JSON
  assert.ok(!/\bfetch\(|type="module"|https?:\/\//.test(html), "the studio must run offline from file://");
});

test("the A/B order is seeded, so the same session can be reproduced", () => {
  const f = fixture();
  const input = { comparisons: [{ a: rel(f.a), b: rel(f.b), screen: "Office" }] };
  const one = S.decisionsFrom(input, 11), two = S.decisionsFrom(input, 11);
  assert.deepStrictEqual(one.map(d => d.left), two.map(d => d.left));
  // and across seeds the sides really are drawn both ways, so no candidate is always A
  const sides = new Set(Array.from({ length: 24 }, (_, s) => S.decisionsFrom(input, s + 1)[0].left));
  assert.strictEqual(sides.size, 2, "the seed must be able to put either candidate on the left");
});

test("an imported verdict becomes an owner pair naming the image that was actually shown", () => {
  const f = fixture();
  const doc = {
    schema: "republic.art.studio/1", created: new Date().toISOString(),
    decisions: [{ id: "p001", screen: "Office", choice: "right", left: { path: rel(f.a), sha256: f.shaA }, right: { path: rel(f.b), sha256: f.shaB } }],
  };
  const got = S.importVerdicts(doc, new Date("2026-12-08T00:00:00Z"));
  assert.deepStrictEqual(got.errors, []);
  assert.strictEqual(got.pairs.length, 1);
  const p = got.pairs[0];
  assert.strictEqual(p.source, "owner");
  assert.strictEqual(p.at, "2026-12-08", "an owner verdict needs the date it was given");
  assert.strictEqual(p.a, f.shaB, "the chosen image is side a");
  assert.strictEqual(p.patha, rel(f.b));
  assert.strictEqual(p.winner, "a");
  // and the pair is valid evidence, so it can be trained on
  assert.ok(R.validateEvidence({ schema: 1, pairs: got.pairs }).ok);
});

test("ties, rejections and unanswered comparisons are counted, never trained on", () => {
  const f = fixture();
  const mk = choice => ({ schema: "republic.art.studio/1", decisions: [{ id: "p001", screen: "Office", choice, left: { path: rel(f.a), sha256: f.shaA }, right: { path: rel(f.b), sha256: f.shaB } }] });
  for (const choice of ["tie", "neither", "unanswered"]) {
    const got = S.importVerdicts(mk(choice));
    assert.strictEqual(got.pairs.length, 0, choice + " must not become a preference");
    assert.strictEqual(got.voided.length, 1);
    assert.strictEqual(got.voided[0].choice, choice);
  }
});

test("a verdict is rejected when the image changed after the comparison", () => {
  const f = fixture();
  const doc = { schema: "republic.art.studio/1", decisions: [{ id: "p001", screen: "Office", choice: "left", left: { path: rel(f.a), sha256: f.shaA }, right: { path: rel(f.b), sha256: f.shaB } }] };
  fs.writeFileSync(f.a, Buffer.concat([fs.readFileSync(f.a), Buffer.from([0])]));
  const got = S.importVerdicts(doc);
  assert.strictEqual(got.pairs.length, 0);
  assert.ok(got.errors.some(e => /changed since the comparison/.test(e)), JSON.stringify(got.errors));
});

test("a verdict for an image that is gone is an error, not a silent skip", () => {
  const f = fixture();
  const doc = { schema: "republic.art.studio/1", decisions: [{ id: "p001", screen: "Office", choice: "left", left: { path: "assets/does-not-exist.png", sha256: f.shaA }, right: { path: rel(f.b), sha256: f.shaB } }] };
  const got = S.importVerdicts(doc);
  assert.strictEqual(got.pairs.length, 0);
  assert.ok(got.errors.some(e => /missing/.test(e)));
});

test("a file that is not a studio session is refused", () => {
  assert.throws(() => S.importVerdicts({ schema: "something/else" }), /not a studio verdict file/);
  assert.throws(() => S.importVerdicts(null), /not a studio verdict file/);
});
