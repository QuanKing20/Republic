"use strict";
// The rule that keeps near-duplicates away from the owner (#169).
//
// The owner's verdict last round was that the six stylesheet candidates were "far too similar". The studio must therefore
// refuse to present a candidate that differs only in ways the eye cannot see: a candidate is shown only if it clears the
// capture's own noise floor and changes the reading of the screen (order, structure or a substantial part of the picture).
// These are pure functions so the rule can be tested without a browser.

/** Share of pixels that differ by more than a just-noticeable step. */
function diffShare(a, b, step = 6) {
  if (a.w !== b.w || a.h !== b.h) return 1;
  let d = 0;
  for (let i = 0; i < a.w * a.h; i++) {
    const o = i * 4;
    if (Math.abs(a.data[o] - b.data[o]) > step || Math.abs(a.data[o + 1] - b.data[o + 1]) > step || Math.abs(a.data[o + 2] - b.data[o + 2]) > step) d++;
  }
  return d / (a.w * a.h);
}

/** A capture repeated on unchanged code defines the floor; three times that is the least a candidate must clear. */
function noiseFloor(noiseShare) {
  return Math.max(noiseShare * 3, 0.005);
}

/**
 * Why a candidate must not be shown, or null if it may be.
 * @param {object} c { diff, floor, baseSig, sig }
 */
function rejectReason(c) {
  if (c.diff < c.floor) {
    return "differs from the shipped screen by only " + (c.diff * 100).toFixed(2) + "% (noise floor " + (c.floor * 100).toFixed(2) + "%)";
  }
  const a = c.baseSig, b = c.sig;
  const sameOrder = a.firstHeading === b.firstHeading && a.heads.slice(0, 4).join("|") === b.heads.slice(0, 4).join("|");
  const sameSize = Math.abs((a.nodes || 0) - (b.nodes || 0)) < 40 && Math.abs((a.blocks || 0) - (b.blocks || 0)) < 3;
  if (sameOrder && sameSize) return "same reading order and size as the shipped screen";
  // A pure typography change keeps one column and the same parts in the same order; it is fine-tuning, not a direction.
  if (sameOrder && (a.columns || 1) === (b.columns || 1) && Math.abs((a.blocks || 0) - (b.blocks || 0)) < 3) {
    return "same parts in the same order, in the same number of columns";
  }
  return null;
}

module.exports = { diffShare, noiseFloor, rejectReason };
