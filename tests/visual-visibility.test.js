// Visibility measurement is shared by every browser runner that claims a control is "visible", "above the dock",
// "in the fold" or "not obscured". These tests pin the geometry rules in pure Node, then prove them on a synthetic
// page that contains one of every case (positive and negative), and finally on the real app: a control scrolled under
// the 94 px ribbon must not be called fully visible.
const test = require("node:test"), assert = require("node:assert/strict");
const path = require("path"), { pathToFileURL } = require("node:url");
const VIS = require("../tools/qa/visual/visibility");
let pw = null; try { pw = require("playwright"); } catch (e) { }
const requirePw = !!process.env.REQUIRE_PLAYWRIGHT;
const skip = pw ? false : (requirePw ? false : "playwright is not installed");

// Runs only where the browser is promised (REQUIRE_PLAYWRIGHT=1, the career-interface job). A bare shard has no
// Playwright and must still pass: it skips both this guard and the browser tests, and the hosted job is the proof.
test("playwright is present where visibility is gated", { skip: pw ? "present" : (requirePw ? false : "not gated here") }, () => {
  assert.ok(pw, "REQUIRE_PLAYWRIGHT=1 but playwright is not installed: the browser half of this suite would skip silently");
});

// ---- pure judgement, no browser
const region = { content: { left: 0, top: 60, right: 800, bottom: 850 } };
const item = over => ({
  sel: "#x", name: "x", rect: { left: 20, top: 100, right: 200, bottom: 130, width: 180, height: 30 },
  visible: { left: 20, top: 100, right: 200, bottom: 130, width: 180, height: 30 }, share: 1,
  style: { display: "block", visibility: "visible", opacity: 1 }, inBar: false, barSel: null,
  clip: { left: 0, top: 60, right: 800, bottom: 850, by: null, scroll: false },
  hits: { n: 35, self: 35, other: 0, by: [], selfShare: 1 }, label: { n: 0, covered: 0, by: [] }, ...over,
});
test("an uncovered control inside the readable region is fully visible", () => {
  assert.equal(VIS.classify(item({}), region).status, "fully-visible");
});
test("a dock edge that cuts the box is partially visible, a covering element is obscured", () => {
  const cut = item({ share: 0.6, visible: { left: 20, top: 100, right: 200, bottom: 118, width: 180, height: 18 } });
  assert.equal(VIS.classify(cut, region).status, "partially-visible");
  const covered = item({ hits: { n: 35, self: 12, other: 23, by: ["#overlay"], selfShare: 0.34 } });
  assert.equal(VIS.classify(covered, region).status, "obscured");
  assert.deepEqual(VIS.classify(covered, region).coveredBy, ["#overlay"]);
});
test("an ancestor clip, a hidden control and an off-screen but scrollable one are named properly", () => {
  const clipped = item({ share: 0.5, clip: { left: 0, top: 60, right: 800, bottom: 850, by: ".clip", scroll: false } });
  assert.equal(VIS.classify(clipped, region).status, "clipped");
  assert.equal(VIS.classify(item({ style: { display: "none", visibility: "visible", opacity: 1 } }), region).status, "hidden");
  const below = item({ share: 0, visible: { left: 20, top: 880, right: 200, bottom: 880, width: 180, height: 0 }, clip: { left: 0, top: 60, right: 800, bottom: 850, by: ".pane", scroll: true } });
  const r = VIS.classify(below, region);
  assert.equal(r.status, "off-screen"); assert.equal(r.reachable, true);
});

// ---- the fixture page: every case at a known scroll position
const PAGE = pathToFileURL(path.join(__dirname, "..", "tools/qa/visual/fixtures/visibility.html")).href;
const scrollTo = (page, sel, offset) => page.evaluate(([sel, offset]) => {
  const el = document.querySelector(sel), main = document.querySelector(".main");
  const top = el.getBoundingClientRect().top - main.getBoundingClientRect().top + main.scrollTop;
  main.scrollTop = Math.max(0, top + offset);
}, [sel, offset]);
const find = (m, sel) => m.items.find(i => i.sel === sel) || (() => { throw Error(sel + " was not measured"); })();
const judged = (page) => page.evaluate(VIS.measure, { scroller: ".main", dock: "#bar" }).then(m => ({ m, all: VIS.classifyAll(m) }));
const status = (all, sel) => all.find(i => i.sel === sel).status;

test("synthetic fixture: fully visible, covered, clipped, hidden and scrollable cases are told apart", { skip }, async () => {
  const b = await pw.chromium.launch({ args: ["--allow-file-access-from-files", "--hide-scrollbars"] });
  const page = await b.newPage({ viewport: { width: 1000, height: 900 } });
  try {
    await page.goto(PAGE);
    const { m, all } = await judged(page);
    assert.equal(VIS.fold(m).top, 60, "the sticky ribbon is chrome, not content");
    assert.equal(VIS.fold(m).bottom, 850, "the fixed dock bounds the readable region");
    assert.equal(status(all, "#clear"), "fully-visible");
    assert.equal(status(all, "#pane-visible"), "fully-visible");
    assert.equal(status(all, "#covered-btn"), "obscured");
    assert.equal(status(all, "#clipped"), "clipped");
    assert.equal(status(all, "#hidden"), "hidden");
    const below = all.find(i => i.sel === "#pane-below");
    assert.equal(below.status, "off-screen"); assert.equal(below.reachable, true, "the inner pane can scroll to it");

    // half of the button under the dock
    await scrollTo(page, "#part-dock", -(850 - 15));
    let r = await judged(page); let part = r.all.find(i => i.sel === "#part-dock");
    assert.equal(part.status, "partially-visible"); assert.ok(part.share > 0.4 && part.share < 0.6, "share " + part.share);
    // wholly under the dock
    await scrollTo(page, "#under-dock", -(850 + 5));
    r = await judged(page); let under = r.all.find(i => i.sel === "#under-dock");
    assert.equal(under.status, "off-screen"); assert.equal(under.reachable, true);
    // half of the button under the sticky ribbon after scrolling
    await scrollTo(page, "#part-ribbon", -(60 - 15));
    r = await judged(page); const rib = r.all.find(i => i.sel === "#part-ribbon");
    assert.equal(rib.status, "partially-visible"); assert.ok(rib.share > 0.4 && rib.share < 0.6, "share " + rib.share);
    // the inner pane can bring its hidden control fully into view (scroll the pane itself back into the region first)
    await scrollTo(page, "#pane", -100);
    await page.evaluate(() => { document.querySelector("#pane").scrollTop = 1000; });
    r = await judged(page); assert.equal(r.all.find(i => i.sel === "#pane-below").status, "fully-visible");
  } finally { await b.close(); }
});

test("R-3: hidden pixels can never exceed the control's own height", () => {
  const lower = { top: 657, bottom: 732, height: 75 };
  assert.equal(VIS.hiddenPx(lower, 649, 60), 75, "a 75 px box cannot lose 84 px");
  const upper = { top: 601, bottom: 650, height: 49 };
  assert.equal(VIS.hiddenPx(upper, 649, 60), 2, "2 px of a 49 px box");
  assert.equal(VIS.hiddenPx({ top: 700, bottom: 800, height: 100 }, 649, 60), 100, "wholly under the dock: at most its height");
});

test("the committed review record agrees with its own statuses", () => {
  const rec = require("../QA/screenshots/visibility-review-2026-12-12.json");
  for (const c of [...rec.screens.captures, ...rec.office.captures]) {
    const sum = Object.values(c.byStatus).reduce((a, n) => a + n, 0);
    assert.equal(c.measured, c.controls + c.glyphs, `${c.screen} ${c.width}: measured is not controls + glyphs`);
    assert.equal(sum, c.measured, `${c.screen} ${c.width}: byStatus sums to ${sum}`);
    assert.ok(c.glyphsCut <= c.glyphs, `${c.screen} ${c.width}: more glyphs cut than measured`);
  }
  for (const c of rec.screens.captures.filter(c => c.screen === "Legislature")) {
    assert.equal(c.glyphsCut, 0, `Legislature ${c.width}: a seat glyph is cut by the fold, not by an ancestor`);
    assert.ok((c.byStatus["partially-visible"] || 0) >= 4, `Legislature ${c.width}: the fold-cut glyphs are not published`);
  }
  for (const v of rec.decisions.views) for (const o of v.options) {
    assert.ok(o.hidden <= o.height, `${v.width} ${o.label}: hidden ${o.hidden} px of a ${o.height} px box`);
  }
});

test("real Office screen: a control scrolled under the ribbon is not fully visible, and the fold is the ribbon-to-dock region", { skip }, async () => {
  const b = await pw.chromium.launch({ args: ["--allow-file-access-from-files", "--hide-scrollbars"] });
  const page = await b.newPage({ viewport: { width: 1440, height: 900 } });
  try {
    await page.goto(pathToFileURL(path.join(__dirname, "..", "index.html")).href);
    await page.waitForFunction(() => typeof render === "function");
    await page.evaluate(() => { mnClose(); newGame({ st: "OH", pt: "D", sd: 21, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu"], start: "office" }); G.intro = 0; G.inbox = []; G.en = null; G.off = 1; syncSeat(); setExec("gov", G.me); G.cap = 9; tab = "Office"; render(); });
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    const base = await page.evaluate(VIS.measure, {});
    assert.ok(VIS.fold(base).top > 50 && VIS.fold(base).top < 150, "ribbon bottom is the content top: " + VIS.fold(base).top);
    assert.ok(VIS.fold(base).bottom < 900 && VIS.fold(base).bottom > 700, "dock top is the content bottom: " + VIS.fold(base).bottom);
    // take a control that is fully visible at rest, then scroll it 15 px under the ribbon
    const target = await page.evaluate(() => {
      const m = document.querySelector(".shell > .main"), top = document.querySelector(".top").getBoundingClientRect().bottom;
      const el = [...document.querySelectorAll("main.view button,main.view a[href]")].find(e => { const r = e.getBoundingClientRect(); return r.width > 40 && r.height > 10 && r.top > top + 120 && r.bottom < document.querySelector("#bar").getBoundingClientRect().top - 120; });
      if (!el) return null; el.id = el.id || "qa-target"; m.scrollTop += el.getBoundingClientRect().top - top + 15;
      el.setAttribute("data-qa", "1"); return el.id;
    });
    assert.ok(target, "the Office screen must offer a control in the middle of the readable region");
    const after = await page.evaluate(VIS.measure, {});
    const hit = after.items.find(i => i.sel === "#" + target);
    assert.ok(hit, "the scrolled control is still measured");
    const r = VIS.classify(hit, after);
    assert.notEqual(r.status, "fully-visible", "a control 15 px under the ribbon is not fully visible: " + r.status);
    assert.ok(r.share > 0.3 && r.share < 0.8, "its readable share is " + r.share);
  } finally { await b.close(); }
});
