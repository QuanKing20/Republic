"use strict";
// The changed-file selector and failure triage decide what to run and what a failure means, so their rules are tested
// with synthetic history and TAP logs rather than by trusting the output of a real run.
const { test } = require("node:test"), assert = require("node:assert");
const { select, cochange } = require("../tools/dev/select");
const triage = require("../tools/dev/triage");

const FILES = ["tests/a.test.js", "tests/b.test.js", "tests/congress.test.js", "tests/pack.test.js", "tests/qa-lab.test.js"];
const base = { testFiles: FILES };

test("selector: a documentation-only change runs no unit tests and says the merge gate still applies", () => {
  const d = select(["docs/STYLE.md", "README.md"], base);
  assert.equal(d.none, true);
  assert.deepEqual(d.files, []);
});

test("selector: unclassified QA screenshots are evidence, not a prose-only exemption", () => {
  const d = select(["qa/screenshots/x.png"], base);
  assert.equal(d.full, true);
  assert.deepEqual(d.files, [...FILES].sort());
});

test("selector: shared harness files always run the whole suite", () => {
  for (const f of ["tests/harness.js", "src/sim.js", "src/util.js", "index.html", "package.json"]) {
    const d = select([f], base);
    assert.equal(d.full, true, f + " must force the full suite");
    assert.deepEqual(d.files, [...FILES].sort());
  }
});

test("selector: a source file with a direct test runs that test, not everything", () => {
  const d = select(["src/congress.js"], base);
  assert.equal(d.full, false);
  assert.deepEqual(d.files, ["tests/congress.test.js"]);
});

test("selector: a source file with no mapping and no history falls back to the full suite", () => {
  const d = select(["src/unknownmodule.js"], base);
  assert.equal(d.full, true);
  assert.match(d.reasons.join(" "), /no recorded test mapping/);
});

test("selector: a path outside source, tools, tests and docs is not guessed at", () => {
  const d = select(["assets/portraits/01.jpg"], base);
  assert.equal(d.full, true);
  assert.match(d.reasons.join(" "), /unclassified path/);
});

test("selector: history must show a source and a test changing together at least twice", () => {
  const once = cochange([{ files: ["src/house.js", "tests/a.test.js"] }]);
  const twice = cochange([{ files: ["src/house.js", "tests/a.test.js"] }, { files: ["src/house.js", "tests/b.test.js"] }, { files: ["src/house.js", "tests/b.test.js"] }]);
  const d1 = select(["src/house.js"], { ...base, edges: once });
  assert.equal(d1.full, true, "a single co-change is not enough to skip the rest");
  const d2 = select(["src/house.js"], { ...base, edges: twice });
  assert.equal(d2.full, false);
  assert.deepEqual(d2.files, ["tests/b.test.js"], "one pairing is noise; a repeat is evidence");
});

test("selector: a changed test runs itself, and a tool runs the tests that load it", () => {
  assert.deepEqual(select(["tests/a.test.js"], base).files, ["tests/a.test.js"]);
  const d = select(["tools/qa/lab/resources.js"], { ...base, toolRefs: new Map([["tools/qa/lab/resources.js", ["tests/qa-lab.test.js"]]]) });
  assert.equal(d.full, false);
  assert.deepEqual(d.files, ["tests/qa-lab.test.js"]);
  assert.equal(select(["tools/qa/lab/unknown.js"], base).full, true, "an unreferenced tool is not skipped");
});

test("triage: each failure kind is named from evidence, not from the test name", () => {
  assert.equal(triage.classifyMessage("Error: JavaScript heap out of memory"), "oom");
  assert.equal(triage.classifyMessage("Error: Cannot find module '../src/gone'"), "missing-module");
  assert.equal(triage.classifyMessage("test timed out after 30000ms"), "timeout");
  assert.equal(triage.classifyMessage("AssertionError [ERR_ASSERTION]: expected 3 to equal 4"), "assertion");
  assert.equal(triage.classifyMessage("Segmentation fault (core dumped)"), "crash");
  assert.equal(triage.classifyMessage("something odd happened"), "failure");
});

test("triage: a TAP log produces grouped kinds, a likely source and a one-file reproduction", () => {
  const log = [
    "TAP version 13",
    "# tests 5",
    "# pass 3",
    "# fail 2",
    "not ok 4 - congress passes the bill",
    "  ---",
    "  error: 'AssertionError [ERR_ASSERTION]: expected 218 to equal 219'",
    "  location: 'src/congress.js:120:9'",
    "  ...",
    "not ok 5 - projects finish in time",
    "  ---",
    "  error: 'test timed out after 30000ms'",
    "  location: 'tests/projects.test.js:44:3'",
    "  ...",
  ].join("\n");
  const s = triage.summarise(triage.parseTap(log), { root: process.cwd() });
  assert.deepEqual(s.totals, { tests: 5, pass: 3, fail: 2 });
  assert.deepEqual(s.byKind, { assertion: 1, timeout: 1 });
  assert.equal(s.failures[0].likelySource, "src/congress.js", "a non-test stack file is reported");
  assert.equal(s.failures[1].likelySource, null, "a test file is not its own likely source");
  assert.equal(s.failures[1].repro, "node --test tests/projects.test.js");
  const md = triage.markdown(s);
  assert.match(md, /\| timeout \| projects finish in time \| - \| `node --test tests\/projects.test.js` \|/);
  assert.match(md, /expected 218 to equal 219/);
});

test("triage: a passing log says so instead of inventing a failure", () => {
  const s = triage.summarise(triage.parseTap("# tests 2\n# pass 2\n# fail 0\nok 1 - one\nok 2 - two"), { root: process.cwd() });
  assert.equal(s.failures.length, 0);
  assert.match(triage.markdown(s), /No failing tests/);
});
