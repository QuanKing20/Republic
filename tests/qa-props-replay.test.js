// Claude 2 QA lane (issue #65): tests/qa-lab.test.js "the saved regression corpus is replayed and still holds" iterated an EMPTY corpus
// (tools/qa/corpus/props.json is not in the repository), so its loop body and its assertion never ran: the test could not fail.
// This test proves the replay path itself: a saved counterexample that still breaks its property is reported, and a fixed one is not.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), os = require("node:os"), path = require("node:path"), cp = require("node:child_process");
const code = `
const P = require(${JSON.stringify(path.join(__dirname, "../tools/qa/lab/props.js"))});
P.PROPS.push({ id: "zz-always-fails", system: "t", sev: 2, title: "t", expect: "t", test: v => v.bad ? "boom: " + v.bad : null });
const out = { loaded: P.loadCorpus().length, failures: P.replayCorpus().map(f => ({ prop: f.prop.id, why: f.why })), only: P.replayCorpus(["esc-safe"]).length };
console.log(JSON.stringify(out));`;
test("a saved counterexample is replayed: still failing is reported, fixed or unknown is not", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "props-corpus-")), file = path.join(dir, "props.json");
  fs.writeFileSync(file, JSON.stringify({ cases: [{ prop: "zz-always-fails", value: { bad: "x" } }, { prop: "zz-always-fails", value: {} }, { prop: "esc-safe", value: { t: "<b>&\"'" } }, { prop: "removed-prop", value: {} }] }));
  const out = JSON.parse(cp.execFileSync(process.execPath, ["-e", code], { env: { ...process.env, FEDERALIS_QA_CORPUS: file }, encoding: "utf8" }));
  assert.equal(out.loaded, 4, "the corpus file is the one that was read");
  assert.deepEqual(out.failures, [{ prop: "zz-always-fails", why: "boom: x" }], "only the case that still breaks its property is reported");
  assert.equal(out.only, 0, "`only` filters the replay to the named properties");
});
test("with no corpus file the replay finds nothing, and the repository says so (the old test passed vacuously)", () => {
  const out = JSON.parse(cp.execFileSync(process.execPath, ["-e", code], { env: { ...process.env, FEDERALIS_QA_CORPUS: path.join(os.tmpdir(), "no-such-corpus-" + process.pid + ".json") }, encoding: "utf8" }));
  assert.equal(out.loaded, 0); assert.deepEqual(out.failures, []);
});
