// The shared world cache of the energy tests must give exactly what an unshared run gives, for the same quarter and for a later one.
const test = require("node:test"), assert = require("node:assert");
const { erun1, erun1raw } = require("./m14b-helpers.js");
test("M14b fixture: a cached world answers exactly like a fresh run, including after it was advanced further", () => {
  const prov = `[{t:"erate",cap:0}]`;
  assert.deepStrictEqual(erun1(prov, 7, 12), erun1raw(prov, 7, 12), "quarter 12 from the cache equals a fresh 12-quarter run");
  assert.deepStrictEqual(erun1(prov, 7, 16), erun1raw(prov, 7, 16), "the same world extended to quarter 16 equals a fresh 16-quarter run");
  assert.deepStrictEqual(erun1(prov, 7, 12), erun1raw(prov, 7, 12), "asking for an earlier quarter again still returns that quarter");
});
