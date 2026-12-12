// Independent review of PR #199 — cases the shared helper does not cover.
//
// These tests assert what a person sees, not what a hit test sees. Each case is a documented browser behaviour:
// a painted cover that does not take the pointer is still opaque; an ancestor with opacity 0 hides its subtree;
// scale(0) removes a control; clip-path cuts painting *and* hit testing; and scrolling an inner pane must be undone.
//
// Controls that must pass even on the reviewed branch (so a failing test means the case, not the fixture):
//   #clear fully visible; #side-btn under a fixed side sheet is obscured (the hit test does catch non-ancestor covers).
const test = require("node:test"), assert = require("node:assert/strict");
const path = require("path"), { pathToFileURL } = require("node:url");
const VIS = require("../tools/qa/visual/visibility");
let pw = null; try { pw = require("playwright"); } catch (e) { }
const requirePw = !!process.env.REQUIRE_PLAYWRIGHT;
const skip = pw ? false : (requirePw ? false : "playwright is not installed");
const PAGE = pathToFileURL(path.join(__dirname, "..", "tools", "qa", "visual", "fixtures", "visibility-gaps.html")).href;

// Runs only where the browser is promised (REQUIRE_PLAYWRIGHT=1, the career-interface job). A bare shard has no
// Playwright and must still pass: it skips both this guard and the browser tests, and the hosted job is the proof.
test("playwright is present where visibility is gated", { skip: pw ? "present" : (requirePw ? false : "not gated here") }, () => {
  assert.ok(pw, "REQUIRE_PLAYWRIGHT=1 but playwright is not installed: the browser half of this suite would skip silently");
});

async function open(b, width = 1000, height = 900) {
  const page = await b.newPage({ viewport: { width, height } });
  await page.goto(PAGE);
  return page;
}
const measure = page => page.evaluate(VIS.measure, { scroller: ".main", dock: "#bar" });
const statusOf = (m, sel) => {
  const it = m.items.find(i => i.sel === sel);
  return it ? VIS.classify(it, m).status : "not measured";
};

test("control cases: the fixture itself is sound (these must pass on any branch)", { skip }, async () => {
  const b = await pw.chromium.launch({ args: ["--allow-file-access-from-files", "--hide-scrollbars"] });
  try {
    const page = await open(b);
    const m = await measure(page);
    assert.equal(VIS.fold(m).top, 60, "sticky ribbon shortens the readable region");
    assert.equal(VIS.fold(m).bottom, 850, "fixed dock bounds the readable region");
    assert.equal(statusOf(m, "#clear"), "fully-visible", "an unobstructed control is fully visible");
    assert.equal(statusOf(m, "#side-btn"), "obscured", "a non-ancestor fixed sheet that covers a control is detected");
    assert.ok(m.items.some(i => i.sel === "#side-btn"), "the control under the side sheet is measured");
  } finally { await b.close(); }
});

test("a painted cover with pointer-events:none is opaque to a person, not to elementFromPoint", { skip }, async () => {
  const b = await pw.chromium.launch({ args: ["--allow-file-access-from-files", "--hide-scrollbars"] });
  try {
    const page = await open(b);
    const m = await measure(page);
    // Hit testing at every point of #pe-btn returns the button, because the cover does not take the pointer.
    assert.equal(statusOf(m, "#pe-btn"), "obscured", "a control under an opaque painted cover was called visible");
  } finally { await b.close(); }
});

test("an ancestor with opacity 0 hides its subtree", { skip }, async () => {
  const b = await pw.chromium.launch({ args: ["--allow-file-access-from-files", "--hide-scrollbars"] });
  try {
    const page = await open(b);
    const m = await measure(page);
    const s = statusOf(m, "#ghost-btn");
    assert.ok(s === "hidden" || s === "obscured", "a control inside opacity:0 was called " + s);
  } finally { await b.close(); }
});

test("a control collapsed by scale(0) must not disappear from the census", { skip }, async () => {
  const b = await pw.chromium.launch({ args: ["--allow-file-access-from-files", "--hide-scrollbars"] });
  try {
    const page = await open(b);
    const m = await measure(page);
    const it = m.items.find(i => i.sel === "#zero-btn");
    assert.ok(it, "a control inside scale(0) is absent from the measured items, so no report can name it");
    assert.ok(["hidden", "off-screen"].includes(VIS.classify(it, m).status), "it was classified " + VIS.classify(it, m).status);
  } finally { await b.close(); }
});

test("clip-path cuts painting and hit testing; an ancestor hit is not the control", { skip }, async () => {
  const b = await pw.chromium.launch({ args: ["--allow-file-access-from-files", "--hide-scrollbars"] });
  try {
    const page = await open(b);
    const m = await measure(page);
    const s = statusOf(m, "#cp-btn");
    assert.ok(s === "partially-visible" || s === "obscured" || s === "clipped", "a control half cut by clip-path was called " + s);
  } finally { await b.close(); }
});

test("R-1: an overflow ancestor that contains the control is not a clip", { skip }, async () => {
  const b = await pw.chromium.launch({ args: ["--allow-file-access-from-files", "--hide-scrollbars"] });
  try {
    const page = await open(b);
    const m = await measure(page);
    assert.equal(statusOf(m, "#cozy-btn"), "fully-visible", "an overflow ancestor that changes nothing was called a clip");
    const it = m.items.find(i => i.sel === "#glyph");
    assert.ok(it, "the SVG glyph is measured");
    assert.equal(VIS.classify(it, m).status, "fully-visible", "a glyph inside its svg viewport is not clipped by svg{overflow:hidden}");
    assert.equal(it.clip.by, null, "the svg root is named as a clip only when it cuts the glyph");
  } finally { await b.close(); }
});

test("R-2: a non-rectangular clip-path makes an ancestor hit a cover", { skip }, async () => {
  const b = await pw.chromium.launch({ args: ["--allow-file-access-from-files", "--hide-scrollbars"] });
  try {
    const page = await open(b);
    const m = await measure(page);
    const it = m.items.find(i => i.sel === "#circ-btn");
    assert.ok(it, "the control inside circle() is measured");
    assert.equal(it.clip.confine, true, "a non-inset clip-path sets confine");
    assert.equal(VIS.classify(it, m).status, "obscured", "the clipped-out corner was called " + VIS.classify(it, m).status);
  } finally { await b.close(); }
});

test("trapped() restores every scroller it moves, not only the column", { skip }, async () => {
  const b = await pw.chromium.launch({ args: ["--allow-file-access-from-files", "--hide-scrollbars"] });
  try {
    const page = await open(b);
    const m = await measure(page);
    const item = m.items.find(i => i.sel === "#pane-b");
    assert.ok(item, "#pane-b is measured");
    assert.equal(item.share, 0, "the pane control starts outside its scrollport");
    const before = await page.evaluate(() => document.querySelector("#pane").scrollTop);
    const out = await VIS.trapped(page, m, { scroller: ".main", only: [{ sel: "#pane-b", name: "Pane, below the scrollport", rect: item.rect, status: "off-screen" }] });
    const after = await page.evaluate(() => document.querySelector("#pane").scrollTop);
    assert.deepEqual(out, [], "the pane can bring its control clear, so it is not trapped");
    assert.equal(after, before, "trapped() left the inner pane scrolled to " + after + " (it was " + before + ")");
  } finally { await b.close(); }
});
