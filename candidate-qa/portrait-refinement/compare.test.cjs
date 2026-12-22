"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { buildComparison } = require("./compare.cjs");

const docs = path.join(__dirname, "../../docs/portrait-refinement");
const manifest = JSON.parse(fs.readFileSync(path.join(docs, "manifest-574.json")));
const repairs = JSON.parse(fs.readFileSync(path.join(docs, "repairs.json")));
const images = html => [...html.matchAll(/<img [^>]*src="([^"]+)"/g)].map(match => match[1]);

test("current comparison shows each repaired family once in true age order", () => {
  const html = buildComparison(manifest, repairs);
  assert.equal(fs.readFileSync(path.join(docs, "compare.html"), "utf8"), html, "Saved comparison is stale; regenerate it with compare.cjs");
  const ids = [...new Set(repairs.changes.map(change => change.id))];
  assert.equal((html.match(/<section /g) || []).length, ids.length);
  assert.equal(images(html).length, ids.length * 14);
  for (const id of ids) {
    const family = manifest.families.find(item => item.id === id);
    const section = html.split('data-family="' + id + '"')[1].split("</section>")[0];
    const changed = new Set(repairs.changes.filter(change => change.id === id).map(change => change.path));
    const expected = ["originals/", "candidates/"].flatMap(prefix => family.stages.map(stage => changed.has(stage.file) ? prefix + path.posix.basename(stage.file) : "../../desktop-preview/" + stage.file));
    assert.deepEqual(images(section), expected);
  }
});

test("two repaired stages of one family use both originals in Before and both candidates in After", () => {
  const first = repairs.changes[0];
  const family = manifest.families.find(item => item.id === first.id);
  const sibling = family.stages.find(stage => stage.file !== first.path);
  const second = { ...first, stage: sibling.suffix, path: sibling.file, ageBand: sibling.ageBand };
  const html = buildComparison(manifest, { ...repairs, changes: [first, second] });
  assert.equal((html.match(/<section /g) || []).length, 1);
  const actual = images(html);
  for (const file of [first.path, second.path]) {
    const index = family.stages.findIndex(stage => stage.file === file);
    assert.equal(actual[index], "originals/" + path.posix.basename(file));
    assert.equal(actual[index + 7], "candidates/" + path.posix.basename(file));
    assert(!actual.includes("../../desktop-preview/" + file));
  }
});

test("duplicate, unknown and chronology-mismatched repairs are rejected", () => {
  const change = repairs.changes[0];
  assert.throws(() => buildComparison(manifest, { ...repairs, changes: [change, change] }), /Duplicate repair/);
  assert.throws(() => buildComparison(manifest, { ...repairs, changes: [{ ...change, id: "missing-family" }] }), /Missing complete frozen family/);
  assert.throws(() => buildComparison(manifest, { ...repairs, changes: [{ ...change, ageBand: "99+" }] }), /does not match frozen chronology/);
});

test("comparison labels do not imply actual-game or automatic artistic acceptance", () => {
  const html = buildComparison(manifest, repairs);
  assert(html.includes("not an actual-game view or an automatic artistic approval"));
  assert(html.includes("Native, actual-game, family and release decisions remain separate"));
  assert(!html.includes("reviewed candidate"));
});
