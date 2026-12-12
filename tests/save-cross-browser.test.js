// The cross-browser save runner writes two committed records: one for the accepted nominee correction (PR #198) and one
// for the Legislature candidate (PR #200), each measured on Chromium, Firefox and WebKit. This test guards the records
// and runs the runner again on Chromium against the current tree, so the tool cannot silently stop measuring.
//
// A known gap is a defect in the measured candidate, not a tool failure: it is marked `known` in the record and listed
// in the engine's `gaps`. Anything else that fails is a regression in this tool or in the save paths.
const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("fs"), path = require("path"), os = require("os"), { execFileSync } = require("child_process");

const ROOT = path.join(__dirname, "..");
const DIR = path.join(ROOT, "QA/screenshots/save-integrity");
const RECORDS = {
  "nominee-198": { target: "freebuff/nominee-save-determinism", gaps: [] },
  // PR #200 branched before PR #198, so it still splits a confirmed nominee. The record must say so, not hide it.
  "legislature-200": { target: "work/career-legislature-closure", gaps: ["a confirmed nominee survives a load as one record"] },
};
const read = label => JSON.parse(fs.readFileSync(path.join(DIR, "cross-browser-save-" + label + ".json"), "utf8"));
let pw = null; try { pw = require("playwright"); } catch (e) { }
const skip = pw ? false : "playwright is not installed";

for (const [label, want] of Object.entries(RECORDS)) {
  test("the " + label + " record is a complete three-engine run", () => {
    const e = read(label);
    assert.equal(e.schema, "republic.save.cross-browser/1", "wrong schema");
    assert.equal(e.label, label);
    assert.match(String(e.target.revision || ""), /^[0-9a-f]{7,40}$/, "the record must name the revision it measured");
    assert.equal(e.target.dirty, false, "the record was produced from a dirty tree");
    assert.ok(!Number.isNaN(Date.parse(e.at)), "no timestamp");
    assert.equal(e.ok, true, "the record is a failing run: regenerate it, never hand-edit it");
    assert.deepEqual(e.engines.map(x => x.browser), ["chromium", "firefox", "webkit"], "all three engines are required");
    for (const engine of e.engines) {
      assert.ok(engine.version, engine.browser + ": no engine version");
      assert.deepEqual(engine.errors, [], engine.browser + ": the page raised errors");
      assert.equal(engine.failed, 0, engine.browser + ": an unexpected check failed");
      assert.deepEqual(engine.gaps, want.gaps, engine.browser + ": the recorded gaps are not the known ones");
      assert.equal(engine.knownGaps, want.gaps.length, engine.browser + ": known gap count");
      assert.equal(engine.checks.length, 22, engine.browser + ": the check list changed size");
      assert.equal(engine.longCareer.ok, true, engine.browser + ": the long career did not round-trip");
    }
    // The same measurements on every engine, so a green Chromium run cannot hide a Firefox or WebKit difference.
    const names = e.engines[0].checks.map(c => c.name);
    for (const engine of e.engines) assert.deepEqual(engine.checks.map(c => c.name), names, engine.browser + ": different checks");
    assert.ok(names.includes("a full quota refuses the save and keeps the slots"), "the quota case is missing");
    assert.ok(names.includes("an interrupted write keeps the previous save"), "the interrupted write case is missing");
    assert.ok(names.includes("without IndexedDB the default save path still works"), "the fallback case is missing");
  });
}

test("the runner passes on Chromium against this tree", { skip, timeout: 600000 }, () => {
  const out = path.join(os.tmpdir(), "republic-xb-live-" + process.pid + ".json");
  const tool = path.join(ROOT, "tools/qa/save/cross-browser-save.js");
  try {
    const stdout = execFileSync(process.execPath, [tool, "--root=" + ROOT, "--label=live-test", "--browser=chromium", "--cycles=2", "--quarters=60", "--json=" + out], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 540000 });
    const summary = JSON.parse(fs.readFileSync(out, "utf8"));
    assert.equal(summary.ok, true, "the live run reported a failure: " + stdout.slice(-800));
    assert.equal(summary.engines.length, 1);
    assert.equal(summary.engines[0].failed, 0, "a check failed live: " + JSON.stringify(summary.engines[0].gaps));
  } finally {
    try { fs.unlinkSync(out); } catch (e) { }
  }
});
