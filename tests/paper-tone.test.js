"use strict";
// The paper tone limit: the muted ink, not the body ink, decides how far the light surfaces can be dimmed.
const test = require("node:test");
const assert = require("node:assert");
const { contrast, table } = require("../tools/qa/art-director/paper-tone.js");

test("the shipped paper passes AA for both inks", () => {
  const s = table().find((t) => t.id === "shipped");
  assert.ok(s.body >= 7, "body ink is well above AA");
  assert.ok(s.muted >= 4.5, "muted ink clears AA on the shipped paper");
});

test("there is a dimmer tone that still passes, and the next one that does not", () => {
  const safe = table().find((t) => t.id === "dim-safe");
  const bad = table().find((t) => t.id === "dim-fails");
  assert.ok(safe.muted >= 4.5, "the safe tone keeps muted ink at or above 4.5");
  assert.ok(bad.muted < 4.5, "the next step down breaks AA, which is the limit the note reports");
  assert.equal(safe.mutedPass, true);
  assert.equal(bad.mutedPass, false);
});

test("contrast is symmetric and a colour against itself is 1", () => {
  assert.equal(contrast("#e6dcc6", "#2a2417"), contrast("#2a2417", "#e6dcc6"));
  assert.equal(contrast("#101820", "#101820"), 1);
});

test("a malformed colour is refused instead of guessed", () => {
  assert.throws(() => contrast("white", "#000000"), /six-digit hex/);
});
