// The Node tests call loadText directly. This test drives the path a player takes: the Save & Load panel, its slot
// picker, its Save and Load buttons, five times, with a confirmed executive nominee and a confirmed state Supreme
// Court justice in the career. After every cycle the save text, the quarter and both person records must be unchanged.
// Playwright is installed by the career-interface workflow; elsewhere the test skips rather than fails.
const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("fs"), path = require("path");
const REL = "QA/screenshots/save-integrity/nominee-browser.json";
const ROOT = path.join(__dirname, "..");
// The evidence this tree ships. Safe to read from disk: the runner writes a failed run to
// nominee-browser.failed.json, and the browser test runs with write:false, so neither can replace it.
function committedEvidence() {
  return JSON.parse(fs.readFileSync(path.join(ROOT, REL), "utf8"));
}
let pw = null; try { pw = require("playwright"); } catch (e) { }
const skip = pw ? false : "playwright is not installed";

test("the committed browser evidence is a passing five-cycle run", () => {
  const e = committedEvidence();
  assert.equal(e.schema, "federalis.save.nominee-browser/1", "wrong evidence schema");
  assert.equal(e.ok, true, "the committed evidence is a failed run: regenerate it, never hand-edit it");
  assert.match(String(e.revision || ""), /^[0-9a-f]{7,40}$/, "the evidence must name the revision that produced it");
  assert.equal(e.dirty, false, "the evidence was produced from a dirty tree");
  assert.ok(!Number.isNaN(Date.parse(e.at)), "no timestamp");
  assert.equal(e.cycles.length, 5, "five cycles are required");
  assert.ok(e.nomineeIds && e.nomineeIds.executive > 0 && e.nomineeIds.judicial > 0, "both nominee kinds are required");
  assert.deepEqual(e.errors, [], "the run recorded page errors");
  for (const c of e.cycles) {
    assert.equal(c.savedStable, true, "cycle " + c.cycle + ": Save did not write the current game");
    assert.equal(c.sameText, true, "cycle " + c.cycle + ": loading changed the save");
    assert.equal(c.sameQuarter, true, "cycle " + c.cycle + ": loading changed the quarter");
    assert.equal(c.viewRendered, true, "cycle " + c.cycle + ": the Office screen did not render");
    assert.equal(c.execShared, true, "cycle " + c.cycle + ": the executive nominee is not the pool record");
    assert.equal(c.judgeShared, true, "cycle " + c.cycle + ": the justice is not the pool record");
    assert.deepEqual(c.duplicates, [], "cycle " + c.cycle + ": a person is stored as two records");
  }
});

test("five save and load cycles through the Save & load panel keep one record per person", { skip, timeout: 180000 }, async () => {
  const { run } = require("../tools/qa/save/nominee-browser");
  // write:false: a test run validates the path, it does not replace the committed evidence.
  const r = await run({ cycles: 5, write: false });
  assert.deepEqual(r.errors, [], "the page raised errors");
  assert.equal(r.cycles.length, 5);
  assert.ok(r.nomineeIds && r.nomineeIds.executive > 0 && r.nomineeIds.judicial > 0, "both nominee kinds must be confirmed before the cycles");
  for (const c of r.cycles) {
    assert.equal(c.savedStable, true, "cycle " + c.cycle + ": the clicked Save did not write the current game");
    assert.equal(c.sameText, true, "cycle " + c.cycle + ": loading changed the save");
    assert.equal(c.sameQuarter, true, "cycle " + c.cycle + ": loading changed the quarter");
    assert.equal(c.viewRendered, true, "cycle " + c.cycle + ": the Office screen did not render after the load");
    assert.equal(c.execShared, true, "cycle " + c.cycle + ": the executive nominee is not the pool record");
    assert.equal(c.judgeShared, true, "cycle " + c.cycle + ": the justice is not the pool record");
    assert.deepEqual(c.duplicates, [], "cycle " + c.cycle + ": a person is stored as two records");
  }
  assert.equal(r.ok, true);
});
