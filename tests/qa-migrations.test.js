// Claude 2 QA lane (issue #65): tools/qa/play/determinism.js `migrations` was never executed by any test, and it silently skipped a version whose
// "strip" step threw. It now reports what it tested, and this test runs it: every supported old save version (10, 9, 8, 7) must load and play on.
const test = require("node:test"), assert = require("node:assert/strict");
const { migrations } = require("../tools/qa/play/determinism");
test("old save versions 10, 9, 8 and 7 each load and keep playing, and none is silently skipped", () => {
  const r = migrations({ st: "OH", pt: "D", sd: 4 });
  assert.deepEqual(r.findings.map(f => f.title), []);
  assert.deepEqual(r.tested, [10, 9, 8, 7], "all four older versions were exercised");
});
