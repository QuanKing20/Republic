// Regression for the Office tab-switch scroll defect: a new tab starts at its top and a same-tab
// re-render keeps the reader's scroll position. Playwright is installed by the career-interface
// workflow; elsewhere the test skips rather than fails.
const test = require("node:test"), assert = require("node:assert/strict");
let pw = null;
try { pw = require("playwright"); } catch (e) { }
const skip = pw ? false : "playwright is not installed";

test("switching tabs starts the new screen at the top and keeps same-screen scroll", { skip, timeout: 60000 }, async () => {
  const { run } = require("../tools/qa/gui/office-tab-scroll");
  const r = await run();
  assert.deepEqual(r.errors, [], "the page raised errors");
  assert.ok(r.checks.inScreenLink.before.top > 100, "precondition: the Office was scrolled");
  assert.equal(r.checks.inScreenLink.after.tab, "News");
  assert.equal(r.checks.inScreenLink.after.top, 0, "Open press must start News at the top");
  assert.ok(r.checks.railSwitch.before.top > 100, "precondition: Elections was scrolled");
  assert.equal(r.checks.railSwitch.after.tab, "Office");
  assert.equal(r.checks.railSwitch.after.top, 0, "the Office tab must start at the top");
  assert.ok(r.checks.railSwitch.after.headY >= 0 && r.checks.railSwitch.after.headY < 300, "the Office header must be visible");
  assert.equal(r.checks.railSwitch.after.focus, "Office", "focus must follow the selected tab button");
  assert.ok(r.checks.sameTabRender.before.top > 100, "precondition: Elections was scrolled");
  assert.ok(Math.abs(r.checks.sameTabRender.after.top - r.checks.sameTabRender.before.top) <= 2, "same-screen re-render must keep scroll");
});
