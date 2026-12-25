"use strict";
// Election night "the call": the result panel is classed by the player's outcome and the winner's party, and every
// animation of the moment sits inside prefers-reduced-motion: no-preference.
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path");
const src = p => fs.readFileSync(path.join(__dirname, "..", "desktop-preview", "src", p), "utf8");
test("result panel carries outcome and winner party classes", () => {
  const js = src("nightview.js");
  assert.match(js, /nva-result nva-k-' \+ escH\(kind\)/);
  assert.match(js, /nva-w-' \+ \(party \? escH\(party\.charAt\(0\)\.toLowerCase\(\)\)/);
});
test("the moment's animations are only declared when motion is allowed", () => {
  const css = src("ui4.css"), i = css.indexOf("Election night: the call");
  assert.ok(i > 0);
  const block = css.slice(i), mq = block.indexOf("@media (prefers-reduced-motion:no-preference)");
  assert.ok(mq > 0, "no-preference media query missing");
  assert.ok(!/animation\s*:/.test(block.slice(0, mq)), "animation declared outside the motion-allowed block");
  for (const k of ["nva-rise", "nva-grow", "nva-stamp", "nva-glow"]) assert.ok(block.indexOf("@keyframes " + k) > mq, k + " keyframes");
});
