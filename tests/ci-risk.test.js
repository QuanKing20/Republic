"use strict";
const { test } = require("node:test"), assert = require("node:assert/strict"), R = require("../tools/ci/risk"), P = require("../tools/ci/integration-plan");

test("docs-only changes are the only ones that skip full acceptance, exactly as the gate decides", () => {
  const r = R.assess(["docs/OWNER-DIRECTIVE.md", "README.md"]); assert.equal(r.level, "docs-only"); assert.equal(r.full_required, false); assert.equal(r.targeted_command, null);
});
test("risk can only add to the gate's classification: full_required always equals the gate's, for every kind of path", () => {
  for (const ps of [["src/exec.js"], ["tests/ui18.test.js"], ["docs/a.md", "src/util.js"], [".github/workflows/test.yml"], ["tools/ci/shard.js"], ["assets/x.png"], ["weird/file.bin"], ["index.html"]]) {
    const r = R.assess(ps, { testsDir: null }); assert.equal(r.full_required, P.classify(ps).full, ps.join()); assert.equal(r.endurance_required, P.classify(ps).endurance);
    if (r.full_required) assert.match(r.acceptance, /FULL acceptance required/);
  }
});
test("src changes are never classified as docs-only or low, and targeted tests never claim to be acceptance", () => {
  const r = R.assess(["src/exec.js"]); assert.equal(r.level, "medium"); assert.ok(r.targeted_tests.length > 0); assert.match(r.acceptance, /author feedback only/); assert.match(r.targeted_command, /^node --test tests\//);
});
test("gate files, entry points and save changes are high risk with the extra checks named", () => {
  for (const p of [".github/workflows/integration-gate.yml", "tools/ci/integration-controller.js", "index.html"]) assert.equal(R.assess([p], { testsDir: null }).level, "high", p);
  const s = R.assess(["src/sim.js"], { diffText: "-const SAVE_VER=11\n+const SAVE_VER=12\n", testsDir: null });
  assert.equal(s.level, "high"); assert.ok(s.classes.some(c => c.id === "save-schema")); assert.ok(s.additional_checks.some(c => /migration/.test(c)));
  const g = R.assess([".github/workflows/test.yml"], { testsDir: null }); assert.ok(g.additional_checks.some(c => /cannot vouch for itself/.test(c)));
});
test("an unknown path is high risk, never silently low", () => { const r = R.assess(["mystery/blob"], { testsDir: null }); assert.equal(r.level, "high"); assert.equal(r.classes[0].id, "unclassified"); });
test("a changed test file selects itself; a changed module selects the tests that name it", () => {
  assert.deepEqual(R.relatedTests(["tests/ci-risk.test.js"]), ["ci-risk.test.js"]);
  assert.ok(R.relatedTests(["tools/ci/shard.js"]).includes("ci-shard.test.js"));
});
test("an empty or malformed inventory fails closed", () => { assert.throws(() => R.assess([]), /trustworthy/); assert.throws(() => R.assess([""]), /trustworthy/); });
