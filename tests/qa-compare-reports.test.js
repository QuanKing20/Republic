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

// Mutation testing of this comparator (Stryker, 553 mutants over this file and tools/ci/shard.js) showed that these cases were not pinned by any assertion.
test("type changes are differences: number vs string, null vs 0, array vs object", () => {
  assert.equal(compare({ a: 1 }, { a: "1" }).diffs[0].kind, "type");
  assert.equal(compare({ a: null }, { a: 0 }).diffs[0].kind, "type");
  assert.equal(compare({ a: true }, { a: 1 }).diffs[0].kind, "type");
  const r = compare({ a: [1] }, { a: { 0: 1 } });
  assert.equal(r.equivalent, false, "an array and an object with the same entries are not the same structure");
  assert.equal(r.diffs[0].kind, "type"); assert.equal(r.diffs[0].path, "a");
  assert.equal(compare({ a: { 0: 1 } }, { a: [1] }).equivalent, false);
});
test("the tolerance boundary is inclusive and non-finite numbers never pass", () => {
  assert.equal(compare({ a: 1 }, { a: 1.5 }, 0.5).equivalent, true, "a difference exactly equal to the tolerance is within it");
  assert.equal(compare({ a: 1 }, { a: 1.5001 }, 0.5).equivalent, false);
  assert.equal(compare({ a: 1 }, { a: NaN }).equivalent, false, "NaN is not within any tolerance");
  assert.equal(compare({ a: Infinity }, { a: 1 }).equivalent, false);
  assert.equal(compare({ a: 1 }, { a: 1 }, 0).equivalent, true, "tolerance 0 means exact");
});
test("worst is the first largest difference; counts say what was compared", () => {
  const r = compare({ a: 0, b: 0, c: 0 }, { a: 0.001, b: 0.001, c: 0 });
  assert.equal(r.worst, "a", "a tie keeps the first path"); assert.equal(r.maxAbs, 0.001);
  assert.equal(r.numbers, 3); assert.equal(r.strings, 0);
  const s = compare({ a: "x", b: "y", n: 1 }, { a: "x", b: "y", n: 1 });
  assert.equal(s.strings, 2); assert.equal(s.numbers, 1);
});
test("ignored keys are exactly the documented ones, at any depth, and look-alikes are compared", () => {
  const ign = { seconds: 1, elapsedSec: 1, durationMs: 1, buildMs: 1, startedAt: "a", commit: "a", revision: "a", environment: { x: 1 }, version: "1", versions: { a: 1 }, torch: "1", torchVersion: "1", transformers: "1", transformersVersion: "1" };
  const other = { seconds: 2, elapsedSec: 2, durationMs: 2, buildMs: 2, startedAt: "b", commit: "b", revision: "b", environment: { x: 2 }, version: "2", versions: { a: 2 }, torch: "2", torchVersion: "2", transformers: "2", transformersVersion: "2" };
  assert.equal(compare({ k: 0, run: { ...ign } }, { k: 0, run: { ...other } }).equivalent, true, "every documented key is ignored, nested too");
  for (const name of ["secondsX", "mySeconds", "decision", "commitment", "atlas", "Ms2", "latency"]) assert.equal(compare({ [name]: "a" }, { [name]: "b" }).equivalent, false, name + " is a real field and must be compared");
  assert.equal(compare({ a: { missingOnlyHere: 1, commit: "x" }, k: 1 }, { a: { commit: "y" }, k: 1 }).equivalent, false, "a missing key that is not ignored is a difference");
  assert.equal(compare({ k: 1, commit: "x" }, { k: 1 }).equivalent, true, "a missing ignored key is not");
});
test("the command line: exit code 0 only for an equivalent pair; --out and --require are honoured", () => {
  const { spawnSync } = require("node:child_process"), fs = require("node:fs"), os = require("node:os"), path = require("node:path");
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "cmp-")), put = (n, o) => { const f = path.join(d, n); fs.writeFileSync(f, JSON.stringify(o)); return f; };
  const A = put("a.json", base()), B = put("b.json", base()), C = put("c.json", Object.assign(base(), { extra: 1 })), D = put("d.json", { status: "blocked", error: "Unexpected scene catalog", validation: [] });
  const cli = (...a) => spawnSync(process.execPath, [path.join(__dirname, "..", "tools", "qa", "compare-numeric-reports.js"), ...a], { encoding: "utf8" });
  try {
    const out = path.join(d, "r.json"), ok = cli(A, B, "--out=" + out);
    assert.equal(ok.status, 0, ok.stdout + ok.stderr); assert.equal(JSON.parse(ok.stdout).equivalent, true); assert.equal(JSON.parse(fs.readFileSync(out, "utf8")).equivalent, true);
    const bad = cli(A, C); assert.equal(bad.status, 1, "a different report must exit 1"); assert.match(bad.stdout, /"kind": "key"/);
    assert.equal(cli(A, B, "--tol=0").status, 0);
    assert.equal(cli(D, D, "--require=validation,candidates").status, 1, "two identical stopped runs must not pass --require");
    const stopped = JSON.parse(cli(D, D, "--require=validation").stdout.split("\n[")[0]);
    assert.equal(stopped.reports.A.error, "Unexpected scene catalog", "the stop reason is carried into the report");
    assert.equal(stopped.reports.B.status, "blocked");
    assert.ok(cli(A, path.join(d, "missing.json")).status !== 0, "an unreadable report is an error, not a pass");
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
});
