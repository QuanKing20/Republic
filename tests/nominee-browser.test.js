// The Node tests call loadText directly. This test drives the path a player takes: the Save & Load panel, its slot
// picker, its Save and Load buttons, five times, with a confirmed executive nominee and a confirmed state Supreme
// Court justice in the career. After every cycle the save text, the quarter and both person records must be unchanged.
// Playwright is installed by the career-interface workflow; elsewhere the test skips rather than fails.
const test = require("node:test"), assert = require("node:assert/strict");
let pw = null; try { pw = require("playwright"); } catch (e) { }
const skip = pw ? false : "playwright is not installed";

test("five save and load cycles through the Save & load panel keep one record per person", { skip, timeout: 180000 }, async () => {
  const { run } = require("../tools/qa/save/nominee-browser");
  const r = await run({ cycles: 5 });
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
