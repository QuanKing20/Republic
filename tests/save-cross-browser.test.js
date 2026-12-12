// The cross-browser save runner writes committed records: one for the accepted nominee correction (PR #198), one for
// the Legislature candidate (PR #200), and the consolidated-candidate acceptance records for frozen PR #204. This test
// guards the records and runs the runner again on Chromium against the current tree, so the tool cannot silently stop
// measuring.
//
// A known gap is a defect in the measured candidate, not a tool failure: it is marked `known` in the record and listed
// in the engine's `gaps`. Anything else that fails is a regression in this tool or in the save paths.
const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("fs"), path = require("path"), os = require("os"), { execFileSync } = require("child_process");

const ROOT = path.join(__dirname, "..");
const DIR = path.join(ROOT, "QA/screenshots/save-integrity");
const CONSOLIDATED = "7bcdea6c06f2eafc04cd1d395e71b2c377547e8b";
// The 22 cases the toolkit shipped with. Every consolidated record must still carry all of them.
const REQUIRED_22 = [
  "localStorage is available", "career starts and saves", "Save & load panel writes and reads a slot",
  "save and load cycles keep the exact save", "the slots are released for the next cases",
  "format-10 legacy save loads and migrates", "format-9 legacy save loads and migrates", "packed legacy save loads",
  "a damaged slot is refused and the career stays", "an interrupted write keeps the previous save",
  "a full quota refuses the save and keeps the slots", "a long career fits only packed and loads exactly",
  "a reload keeps the packed save", "a confirmed nominee survives a load as one record",
  "IndexedDB is available and the adapter is ready", "the adapter reads a localStorage save as legacy",
  "a career starts on the IndexedDB path", "IndexedDB save and load cycles keep the exact save",
  "an interrupted IndexedDB write keeps the committed save", "IndexedDB keeps the save across a reload",
  "a database that never opens fails the save, not the game", "without IndexedDB the default save path still works",
];
const RECORDS = {
  "nominee-198": { target: "freebuff/nominee-save-determinism", gaps: [], checks: 22, modes: null, revision: null },
  // PR #200 branched before PR #198, so it still splits a confirmed nominee. The record must say so, not hide it.
  "legislature-200": { target: "work/career-legislature-closure", gaps: ["a confirmed nominee survives a load as one record"], checks: 22, modes: null, revision: null },
  // Frozen consolidated candidate: 22 required cases, the district case, and the adapter mirror cases, on two paths.
  "consolidated-204": { target: "claude/project-thread-vwdema", gaps: [], checks: 28, modes: ["local", "idb"], revision: CONSOLIDATED, quarters: 200 },
  "consolidated-204-q400": { target: "claude/project-thread-vwdema", gaps: [], checks: 28, modes: ["local", "idb"], revision: CONSOLIDATED, quarters: 400 },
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
    if (want.revision) assert.equal(e.target.revision, want.revision, "the record is not the frozen revision");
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
      assert.equal(engine.checks.length, want.checks, engine.browser + ": the check list changed size");
      assert.equal(engine.longCareer.ok, true, engine.browser + ": the long career did not round-trip");
      for (const name of REQUIRED_22) assert.ok(engine.checks.some(c => c.name === name), engine.browser + ": the required case is missing: " + name);
      if (want.modes) {
        assert.deepEqual(e.modes, want.modes, "the record must name both storage paths");
        assert.equal(e.quarters, want.quarters, "wrong career length");
        assert.equal(engine.checks.filter(c => c.mode === "local").length, 15, engine.browser + ": localStorage case count");
        assert.equal(engine.checks.filter(c => c.mode === "idb").length, 13, engine.browser + ": IndexedDB case count");
        assert.equal(engine.checks.filter(c => c.name === "a saved district survives a load").length, 2, engine.browser + ": the district case must run on both paths");
      }
    }
    // The same measurements on every engine, so a green Chromium run cannot hide a Firefox or WebKit difference.
    const names = e.engines[0].checks.map(c => c.name);
    for (const engine of e.engines) assert.deepEqual(engine.checks.map(c => c.name), names, engine.browser + ": different checks");
    assert.ok(names.includes("a full quota refuses the save and keeps the slots"), "the quota case is missing");
    assert.ok(names.includes("an interrupted write keeps the previous save"), "the interrupted write case is missing");
    assert.ok(names.includes("without IndexedDB the default save path still works"), "the fallback case is missing");
  });
}

test("the consolidated long-career record measures both career lengths on both paths", () => {
  const e = JSON.parse(fs.readFileSync(path.join(DIR, "long-career-consolidated-204.json"), "utf8"));
  assert.equal(e.schema, "republic.save.long-career/1", "wrong schema");
  assert.equal(e.target.revision, CONSOLIDATED, "the record is not the frozen revision");
  assert.equal(e.target.dirty, false, "the record was produced from a dirty tree");
  assert.equal(e.ok, true, "the record is a failing run: regenerate it, never hand-edit it");
  assert.deepEqual(e.engines.map(x => x.browser), ["chromium", "firefox", "webkit"]);
  assert.deepEqual(e.quarters, [200, 400], "both career lengths are required");
  for (const engine of e.engines) {
    assert.deepEqual(engine.errors, [], engine.browser + ": the page raised errors");
    assert.deepEqual(Object.keys(engine.modes), ["local", "idb"], engine.browser + ": both storage paths are required");
    for (const mode of ["local", "idb"]) {
      const m = engine.modes[mode];
      assert.equal(m.ok, true, engine.browser + " " + mode + ": a measurement failed");
      assert.deepEqual(m.samples.map(s => s.quarters), [200, 400], engine.browser + " " + mode + ": wrong career lengths");
      for (const s of m.samples) {
        assert.equal(s.saved, true, engine.browser + " " + mode + ": the save was refused");
        assert.equal(s.loadOk, true, engine.browser + " " + mode + ": the save did not load");
        assert.equal(s.exactAfterLoad, true, engine.browser + " " + mode + ": the loaded career is not the saved one");
        assert.equal(s.coldLoadOk, true, engine.browser + " " + mode + ": the reloaded page did not load a slot");
        assert.equal(s.coldQuarter, s.quarters, engine.browser + " " + mode + ": a cold load returned the wrong quarter");
        assert.ok(s.plainBytes > 0 && s.storedBytes > 0, engine.browser + " " + mode + ": no size measured");
        assert.ok(s.stateBytes > 0 && s.objects > 0 && s.tickMs > 0, engine.browser + " " + mode + ": incomplete measurement");
        if (mode === "local") {
          assert.equal(s.packedAsStored, true, engine.browser + " local: a long career must be stored packed");
          assert.ok(s.storedBytes < s.plainBytes, engine.browser + " local: the packed save is not smaller");
        } else {
          assert.equal(s.packedAsStored, false, engine.browser + " idb: the adapter stores plain text");
          assert.equal(s.storedBytes, s.plainBytes, engine.browser + " idb: the record is not the exact save");
        }
      }
    }
    if (engine.browser === "chromium") assert.ok(engine.modes.local.samples.every(s => s.heapBytes > 0), "Chromium must report a heap");
    else assert.ok(engine.modes.local.samples.every(s => s.heapBytes === null), engine.browser + ": no heap is available, so it must be null");
  }
});

test("the runner passes on Chromium against this tree, on both storage paths", { skip, timeout: 900000 }, () => {
  const out = path.join(os.tmpdir(), "republic-xb-live-" + process.pid + ".json");
  const tool = path.join(ROOT, "tools/qa/save/cross-browser-save.js");
  try {
    const stdout = execFileSync(process.execPath, [tool, "--root=" + ROOT, "--label=live-test", "--browser=chromium", "--mode=both", "--cycles=2", "--quarters=60", "--json=" + out], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 840000 });
    const summary = JSON.parse(fs.readFileSync(out, "utf8"));
    assert.equal(summary.ok, true, "the live run reported a failure: " + stdout.slice(-800));
    assert.equal(summary.engines.length, 1);
    assert.equal(summary.engines[0].failed, 0, "a check failed live: " + JSON.stringify(summary.engines[0].gaps));
    assert.equal(summary.engines[0].checks.length, 28, "the live run must cover both storage paths");
  } finally {
    try { fs.unlinkSync(out); } catch (e) { }
  }
});
