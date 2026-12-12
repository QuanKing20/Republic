"use strict";
// The recorded independent acceptance must stay honest: both revisions pass every gate, and the evidence names the
// exact candidate it measured. A later run must write a new file, not overwrite this one.
const test = require("node:test"), assert = require("node:assert");
const d39 = require("../tools/qa/art-critic/evidence/l2/l2-d39c3960-acceptance.json");
const latest = require("../tools/qa/art-critic/evidence/l2/l2-8cb41169-acceptance.json");

for (const [name, ev] of [["d39c3960", d39], ["8cb41169", latest]]) {
  test(name + ": every handler family acts under a real pointer and the keyboard resolves a decision", () => {
    assert.equal(Object.keys(ev.interactions).length, 15);
    for (const [id, r] of Object.entries(ev.interactions)) assert.equal(r.pass, true, id);
    assert.equal(ev.keyboard.pass, true);
    assert.ok(ev.keyboard.tabs > 0 && ev.keyboard.tabs < 120);
  });

  test(name + ": roles are authorized, distinct and save-safe", () => {
    assert.equal(Object.keys(ev.roleAuthorization).length, 9);
    for (const [key, a] of Object.entries(ev.roleAuthorization)) assert.equal(a.levelCorrect, true, key);
    for (const [key, p] of Object.entries(ev.purity)) { assert.equal(p.same, true, key); assert.equal(p.people, true, key); }
    for (const [key, r] of Object.entries(ev.roundTrip)) { assert.equal(r.loaded, true, key); assert.equal(r.identical, true, key); }
    for (const [k, v] of Object.entries(ev.distinct)) assert.equal(v, true, k);
  });

  test(name + ": no reject, no page error, no unreachable control and no measured AA failure", () => {
    assert.deepEqual(ev.rejects, []);
    assert.deepEqual(ev.errors, []);
    for (const [key, m] of Object.entries(ev.measures)) {
      assert.equal(m.unreachable.length, 0, key);
      assert.equal(m.lowContrastCount, 0, key);
      assert.ok(m.overflowX <= 2, key);
      assert.ok(m.controls >= 9, key);
      if (m.papers > 0) assert.ok(m.paperLum > 0.45, key);
    }
  });
}

test("the two revisions are different candidates and the later one is not the earlier one", () => {
  assert.notEqual(d39.game, latest.game);
  assert.notDeepEqual(d39.source, latest.source);
  assert.equal(d39.seeds.join(","), latest.seeds.join(","));
});
