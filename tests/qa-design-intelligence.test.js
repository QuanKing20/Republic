"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const rubric = require("../tools/qa/visual/design-rubric.json");
const { hashFile, scenarios } = require("../tools/qa/visual/design-evidence");
const { families, fixture, sampleCount } = require("../tools/qa/visual/fixtures/design-holdout");
const { interval } = require("../tools/qa/visual/design-calibration");
const { checkedFile, validate } = require("../tools/qa/visual/design-review");

test("owner seed rubric keeps all observations and pinned references", () => {
  assert.deepEqual(rubric.rules.map(x => x.id), Array.from({ length: 15 }, (_, i) => "PT-" + String(i + 1).padStart(3, "0")));
  for (const ref of rubric.references.filter(r => r.sha256)) {
    assert.equal(hashFile(path.join(__dirname, "..", ref.file)), ref.sha256);
  }
});

test("desktop evidence includes reached browser states and controlled fixtures without duplicate ids", () => {
  const rows = scenarios();
  assert.equal(new Set(rows.map(x => x.id)).size, rows.length);
  assert.equal(rows.filter(x => x.screen).length, 15);
  assert.equal(rows.find(x => x.id === "archive-roundtrip").source, "browser-reachable");
  assert.equal(rows.find(x => x.id === "pres-courts").source, "controlled-fixture");
});

test("held-out labels describe 40 matched, distinct mutation and control pairs", () => {
  const markup = new Set();
  for (const family of families) {
    for (let i = 0; i < sampleCount; i++) {
      const pair = [fixture(family, i, false), fixture(family, i, true)];
      assert.deepEqual(pair[0].viewport, pair[1].viewport);
      for (const item of pair) markup.add(item.markup);
    }
  }
  assert.equal(markup.size, 80);
  assert.deepEqual(interval(40, 40), [0.912, 1]);
});

test("local review requires complete findings and intact, contained evidence", t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "republic-design-test-"));
  t.after(() => {
    fs.unlinkSync(path.join(dir, "proof.txt"));
    fs.rmdirSync(dir);
  });
  const file = path.join(dir, "proof.txt");
  fs.writeFileSync(file, "synthetic evidence");
  assert.equal(checkedFile(dir, "proof.txt", hashFile(file)), file);
  assert.throws(() => checkedFile(dir, "proof.txt", "0".repeat(64)), /hash mismatch/);
  assert.throws(() => checkedFile(dir, "../proof.txt"), /Invalid evidence path/);
  assert.throws(() => validate('{"status":"observed","findings":[]}'), /invalid review/);
  assert.throws(() => validate('{"status":"observed","findings":[{"element":"button"}]}'), /invalid review/);
  assert.deepEqual(validate('{"status":"uncertain","findings":[]}'), { status: "uncertain", findings: [] });
});
