// Claude 2 QA lane: the upgrade-equivalence comparator must be able to say "different". An empty or all-ignored comparison is not equivalence.
const test = require("node:test"), assert = require("node:assert/strict"), { compare } = require("../tools/qa/compare-numeric-reports");
const base = () => ({ validation: [{ label: "painted", margin: 0.1234, decision: "painted", pass: true }, { label: "legacy", margin: -0.2, decision: "legacy", pass: true }], status: "ok", seconds: 3.1, environment: { torch: "2.7.1" } });
test("identical reports and small numeric noise are equivalent; timings and library versions are ignored", () => {
  const b = base(); b.validation[0].margin += 0.0004; b.seconds = 99; b.environment.torch = "2.14.1";
  const r = compare(base(), b); assert.equal(r.equivalent, true); assert.ok(r.maxAbs > 0 && r.maxAbs < 0.002); assert.equal(r.worst, "validation[0].margin");
});
test("a flipped decision, a large drift, a missing key or a changed length is a difference", () => {
  let b = base(); b.validation[1].decision = "uncertain"; assert.match(JSON.stringify(compare(base(), b).diffs), /validation\[1\]\.decision/);
  b = base(); b.validation[0].margin += 0.01; assert.equal(compare(base(), b).equivalent, false);
  b = base(); b.validation[0].pass = false; assert.equal(compare(base(), b).equivalent, false);
  b = base(); delete b.validation[0].decision; assert.equal(compare(base(), b).diffs[0].kind, "key");
  b = base(); b.validation.pop(); assert.equal(compare(base(), b).diffs[0].kind, "length");
});
test("two empty or fully ignored reports are not evidence of equivalence", () => { assert.equal(compare({}, {}).equivalent, false); assert.equal(compare({ seconds: 1 }, { seconds: 2 }).equivalent, false); });
test("--require: both runs must contain the compared sections; two runs that stopped early do not match by being alike", () => {
  const stopped = { status: "blocked", error: "Unexpected scene catalog", validation: [] };
  const r = compare(stopped, JSON.parse(JSON.stringify(stopped)), 0.002, ["validation", "candidates"]);
  assert.equal(r.equivalent, false); assert.equal(r.missing.length, 4, "validation empty and candidates absent, on both sides");
  assert.equal(compare(base(), base(), 0.002, ["validation"]).equivalent, true);
});
