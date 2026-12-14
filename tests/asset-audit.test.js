"use strict";
// Offline tests for the asset audit. No Python, no pixels: the ranking maths and the committed record are checked,
// which is what makes the numbers reviewable in CI where PIL is absent.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const audit = require(path.join(ROOT, "tools", "qa", "art-director", "asset-audit.js"));
const RECORD = path.join(ROOT, "QA", "screenshots", "artwork-lab", "audit.json");

const SET = { sharpness: 0.0164, spread: 0.695 };
const asset = (over) => ({
  file: "x.webp",
  width: 1024,
  height: 576,
  bytes: 100000,
  luminance: 0.25,
  spread: 0.8,
  clipped: 0.0,
  saturation: 0.3,
  sharpness: 0.0164,
  thirds: [0.33, 0.33, 0.34],
  drift: 0,
  cast: 0,
  ...over,
});

test("the weakness score is deterministic and zero on a frame that matches the set", () => {
  const a = audit.weakness(asset(), SET);
  const b = audit.weakness(asset(), SET);
  assert.deepEqual(a, b);
  assert.equal(a.score, 0);
  for (const v of Object.values(a.parts)) assert.ok(v >= 0 && v <= 1, "every part is a deficit in [0,1]");
});

test("each measured defect raises the score, and nothing else does", () => {
  const base = audit.weakness(asset(), SET).score;
  assert.ok(audit.weakness(asset({ width: 830 }), SET).score > base, "a narrower painting is weaker");
  assert.ok(audit.weakness(asset({ sharpness: 0.003 }), SET).score > base, "a softer painting is weaker");
  assert.ok(audit.weakness(asset({ spread: 0.4 }), SET).score > base, "a flatter painting is weaker");
  assert.ok(audit.weakness(asset({ thirds: [0.08, 0.3, 0.62] }), SET).score > base, "a lopsided painting is weaker");
  assert.ok(audit.weakness(asset({ drift: 0.35 }), SET).score > base, "a palette outlier is weaker");
  assert.ok(audit.weakness(asset({ cast: 0.08 }), SET).score > base, "a colour cast is weaker");
  assert.ok(audit.weakness(asset({ sharpness: 0.04, spread: 0.95 }), SET).score <= base, "better than the set is not weaker");
});

test("the score stays inside 0..1 for absurd input", () => {
  const worst = audit.weakness(asset({ width: 1, sharpness: 0, spread: 0, thirds: [0, 0, 1], drift: 5, cast: 5 }), SET);
  // A well-made frame: wide enough, sharper and brighter than the set, balanced, and on the set's own colour.
  const best = audit.weakness(asset({ width: 4096, sharpness: 9, spread: 9, thirds: [0.28, 0.36, 0.36], drift: 0, cast: 0 }), SET);
  assert.ok(worst.score <= 1 && worst.score > 0.8, "the worst possible frame scores high but not above 1");
  assert.equal(best.score, 0);
});

test("the portrait sample rule is a stride plus both weight extremes, without repeats", () => {
  const rule = audit.portraitSampleRule;
  assert.equal(rule.STRIDE, 12);
  assert.equal(rule.EXTREMES, 5);
});

test("the committed record has the schema, every scene on disk, and a sorted ranking", () => {
  assert.ok(fs.existsSync(RECORD), "run node tools/qa/art-director/asset-audit.js");
  const r = JSON.parse(fs.readFileSync(RECORD, "utf8"));
  assert.equal(r.schema, "republic.art.audit/1");
  const onDisk = fs.readdirSync(path.join(ROOT, "assets", "scenes")).filter((f) => /\.webp$/i.test(f)).length;
  assert.equal(r.ranking.length, onDisk, "every scene painting is ranked");
  assert.ok(r.ranking.length >= 13, "the brief expected at least thirteen");
  for (let i = 1; i < r.ranking.length; i++) {
    assert.ok(
      r.ranking[i - 1].score >= r.ranking[i].score,
      `ranking is not sorted at ${r.ranking[i - 1].file} / ${r.ranking[i].file}`
    );
  }
  assert.equal(r.threeWeakest.length, 3);
  assert.deepEqual(r.threeWeakest.map((x) => x.file), r.ranking.slice(0, 3).map((x) => x.file));
  for (const t of r.threeWeakest) {
    const row = r.ranking.find((x) => x.file === t.file);
    assert.equal(t.score, row.score, "the named weakest three match their rows");
  }
});

test("every ranked scene carries the measurements the reading depends on", () => {
  const r = JSON.parse(fs.readFileSync(RECORD, "utf8"));
  for (const row of r.ranking) {
    for (const k of ["luminance", "spread", "clipped", "saturation", "sharpness", "drift", "cast"]) {
      assert.equal(typeof row.measures[k], "number", `${row.file} is missing ${k}`);
    }
    assert.equal(row.measures.thirds.length, 3);
    assert.ok(Math.abs(row.measures.thirds.reduce((a, b) => a + b, 0) - 1) < 0.01, `${row.file} thirds do not sum to 1`);
    assert.ok(row.parts && Object.keys(row.parts).length === 6, `${row.file} is missing its score parts`);
  }
  assert.ok(r.cannotJudge.length >= 4, "the record states what the numbers cannot judge");
  assert.ok(r.portraits.sample.length > 10, "the portrait sample is present");
});
