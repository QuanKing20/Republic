"use strict";
// The rule that keeps near-duplicate design candidates away from the owner (#169, Executive pack).
const test = require("node:test"), assert = require("node:assert/strict");
const { diffShare, noiseFloor, rejectReason } = require("../tools/qa/art-director/pack-rules.js");

// Two synthetic renders: `paint(n)` fills n% of the pixels with a different colour.
function img(changeShare, w = 100, h = 100) {
  const px = Buffer.alloc(w * h * 4, 20), n = Math.round(w * h * changeShare);
  for (let i = 0; i < n; i++) px[i * 4] = 220;
  return { w, h, data: px };
}
const sig = (first, heads, nodes, blocks, columns) => ({ firstHeading: first, heads, nodes, blocks, columns });

test("a candidate that changes a few pixels is measured, not guessed", () => {
  assert.equal(diffShare(img(0), img(0)), 0);
  assert.ok(Math.abs(diffShare(img(0), img(0.1)) - 0.1) < 0.002);
  assert.equal(diffShare(img(0.1), img(0.1, 200)), 1, "different sizes are never the same picture");
});

test("the floor follows the capture's own repeat noise, and never drops below half a percent", () => {
  assert.equal(noiseFloor(0), 0.005);
  assert.equal(noiseFloor(0.01), 0.03);
});

test("a no-op is rejected before the owner is asked", () => {
  const s = sig("Executive", ["Executive", "Cabinet", "Orders"], 300, 6, 2);
  const why = rejectReason({ diff: 0.002, floor: 0.005, baseSig: s, sig: s });
  assert.match(why, /noise floor/);
});

test("a restyle that keeps the parts in the same order and one column is rejected as fine-tuning", () => {
  // Six stylesheets were accepted once and the owner called them too similar: same parts, same order, same column.
  const base = sig("Executive", ["Executive", "Decisions", "Cabinet", "Orders"], 540, 2, 1);
  const restyled = sig("Executive", ["Executive", "Decisions", "Cabinet", "Orders"], 700, 4, 1);
  assert.match(rejectReason({ diff: 0.18, floor: 0.005, baseSig: base, sig: restyled }), /same parts in the same order/);
});

test("a different reading order or a different structure is accepted", () => {
  const base = sig("Executive", ["President", "This administration", "Decisions", "Cabinet"], 540, 2, 1);
  const board = sig("Dana Whitfield", ["Dana Whitfield", "01 What needs your decision", "02 The cabinet"], 310, 26, 7);
  assert.equal(rejectReason({ diff: 0.58, floor: 0.005, baseSig: base, sig: board }), null);
});

test("a large visual change with the same reading order is accepted only if the structure itself changed", () => {
  const base = sig("Executive", ["Executive", "Decisions", "Cabinet"], 300, 6, 2);
  const expanded = sig("Executive", ["Executive", "Decisions", "Cabinet"], 460, 14, 3);
  assert.equal(rejectReason({ diff: 0.4, floor: 0.005, baseSig: base, sig: expanded }), null);
});
