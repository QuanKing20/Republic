"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), path = require("node:path");
const { sourceManifest } = require("./package.cjs");
const { ageRange, changedStageAge, boundaryCases, compareState, paintedStatsPass } = require("./browser.cjs");
const manifest = sourceManifest(path.resolve(process.env.PORTRAIT_AUDIT_SOURCE_ROOT || path.join(__dirname, "../../desktop-preview")));
const family = id => manifest.families.find(f => f.id === id);
const state = () => ({ pid: "new09g", map: '{"m":{"1":"new09"}}', legacy: '{"1":"new09"}', rng: 1234, age: 38, birthYear: 1989 });

test("ordinary changed g stage retains the nine established age boundary cases", () => {
  const f = family("new09"), stage = f.stages.find(s => s.suffix === "g");
  assert.equal(changedStageAge(stage), 38);
  assert.deepEqual(boundaryCases(f, stage), [[18,"f"],[25,"a"],[34,"a"],[35,"g"],[44,"g"],[45,"b"],[55,"c"],[65,"d"],[75,"e"]].map(([age,suffix]) => ({ age, suffix })));
});
test("cast261 g is the 45–54 stage, so fixture and boundaries follow its actual chronology", () => {
  const f = family("cast261"), stage = f.stages.find(s => s.suffix === "g");
  assert.equal(f.order, "fabgcde"); assert.equal(changedStageAge(stage), 48);
  assert.deepEqual(boundaryCases(f, stage), [[18,"f"],[25,"a"],[35,"b"],[44,"b"],[45,"g"],[54,"g"],[55,"c"],[65,"d"],[75,"e"]].map(([age,suffix]) => ({ age, suffix })));
});
test("an oldest changed stage is represented without inventing an upper age cutoff", () => {
  const f = family("new09"), stage = f.stages.find(s => s.ageBand === "75+");
  assert.equal(changedStageAge(stage), 75); assert.equal(ageRange(stage.ageBand).max, Infinity);
  assert(boundaryCases(f, stage).some(c => c.age === 74 && c.suffix === "d"));
});
test("missing age labels and unrecognized band text are rejected", () => {
  for (const label of ["", "35", "age 35–44", "adult"]) assert.throws(() => ageRange(label));
});
test("before/after preservation explicitly verifies every required field", () => {
  assert.deepEqual(compareState(state(), state(), "fixture"), { pid: true, map: true, legacy: true, rng: true, age: true, birthYear: true });
});
test("changed portrait maps, legacy maps, RNG, age, birth year and identity each fail preservation", () => {
  for (const field of ["pid", "map", "legacy", "rng", "age", "birthYear"]) {
    const altered = state(); altered[field] = typeof altered[field] === "number" ? altered[field] + 1 : altered[field] + "changed";
    assert.throws(() => compareState(altered, state(), "fixture"), new RegExp("changed " + field));
  }
});
test("two missing birth years cannot falsely count as a preservation pass", () => {
  const a = state(), b = state(); delete a.birthYear; delete b.birthYear;
  assert.throws(() => compareState(a, b, "fixture"), /missing RNG, age or birth year/);
});
test("optional legacy map absence is preserved explicitly without inventing a map", () => {
  const a = state(), b = state(); a.legacy = undefined; b.legacy = undefined;
  assert.equal(compareState(a, b, "fixture").legacy, true);
});
test("a decoded, sized image cannot pass the painted-pixel gate with a flat placeholder", () => {
  assert.equal(paintedStatsPass({ inBounds: true, samples: 4096, uniqueColors: 1, luminanceStdDev: 0 }), false);
});
test("a clipped image rectangle cannot pass despite colorful pixels", () => {
  assert.equal(paintedStatsPass({ inBounds: false, samples: 4096, uniqueColors: 400, luminanceStdDev: 25 }), false);
});
test("a visibly varied portrait region can pass the nonblank gate without granting art approval", () => {
  assert.equal(paintedStatsPass({ inBounds: true, samples: 4096, uniqueColors: 400, luminanceStdDev: 25 }), true);
});
