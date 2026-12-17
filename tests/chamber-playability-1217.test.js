"use strict";
// CH27/CH29 playability: three measured defects (campaign task tiles, Legislature agenda, Press fold) and their accessibility floor.
// Browser file: skips with a reason when Playwright is absent, like tests/shell-1216.test.js. Geometry is measured, not eyeballed.
// CH29 correction: the legislative guidance paragraph stays visible; it is not replaced by display:none.
const nodeTest = require("node:test"), assert = require("node:assert");
const { chromium, open } = require("../tools/qa/shell-1216/lib.cjs");
const SKIP = chromium ? false : "playwright is not installed";
const test = (name, fn) => nodeTest(name, { skip: SKIP, timeout: 240000 }, fn);
let browser;
if (chromium) { nodeTest.before(async () => { browser = await chromium.launch({ args: ["--allow-file-access-from-files"] }); }); nodeTest.after(async () => { await browser.close(); }); }
const go = async (p, t, pw) => { await p.evaluate(({ t, pw }) => { tab = t; PRO = null; if (typeof PWV !== "undefined") PWV = pw || 0; render(); }, { t, pw }); await p.waitForTimeout(300); };
const SIZES = [[1280, 720], [1440, 900], [1920, 1080], [2560, 1600]];
const GUIDANCE = "Work the legislation you have introduced, or draft a new proposal. A vote or signature is never guaranteed.";

for (const size of SIZES) {
  test(`Elections ${size.join("x")}: campaign task tiles keep a readable text column and the button inside the tile`, async () => {
    const { p } = await open(browser, "legislator", undefined, size); await go(p, "Elections");
    const r = await p.evaluate(() => [...document.querySelectorAll(".view .career-task")].map(t => {
      const d = t.firstElementChild.getBoundingClientRect(), b = t.querySelector("button").getBoundingClientRect(), tb = t.getBoundingClientRect(), s = t.querySelector("small");
      return { w: d.width, lines: s ? Math.round(s.getBoundingClientRect().height / parseFloat(getComputedStyle(s).lineHeight)) : 0, inside: b.left >= tb.left - 1 && b.right <= tb.right + 1, below: b.top >= d.bottom - 1 };
    }));
    assert.ok(r.length >= 4, "expected the four campaign strategy tiles, got " + r.length);
    for (const x of r) { assert.ok(x.w >= 200, "text column collapsed to " + x.w); assert.ok(x.lines <= 3, "description runs " + x.lines + " lines"); assert.ok(x.inside, "button outside its tile"); assert.ok(x.below, "button should sit below the text in a tile"); }
    assert.deepStrictEqual(p.errors, []); await p.close();
  });
}

test("Legislature 1440x900: the agenda is one slim band, the chamber floor starts in the upper half, and the guidance stays visible", async () => {
  const { p } = await open(browser, "legislator", undefined, [1440, 900]); await go(p, "Legislature");
  const r = await p.evaluate(() => {
    const a = document.querySelector(".view .career-brief").getBoundingClientRect(), f = document.querySelector(".view svg").closest(".c").getBoundingClientRect(), h = document.querySelector(".career-brief-head").getBoundingClientRect(), btn = document.querySelector(".career-task button"), p = document.querySelector(".career-brief-head p"), pr = p.getBoundingClientRect(), cs = getComputedStyle(p);
    return { agenda: a.height, head: h.height, floorTop: f.top, btn: !!btn && btn.getBoundingClientRect().width > 0, pText: p.textContent.trim(), pDisplay: cs.display, pVisibility: cs.visibility, pWidth: pr.width, pHeight: pr.height };
  });
  assert.ok(r.head <= 70, "agenda head " + r.head); assert.ok(r.agenda <= 190, "agenda " + r.agenda); assert.ok(r.floorTop <= 500, "floor starts at " + r.floorTop); assert.ok(r.btn, "Draft a bill stays reachable");
  assert.strictEqual(r.pText, GUIDANCE, "legislative guidance text changed");
  assert.notStrictEqual(r.pDisplay, "none", "legislative guidance must stay in layout"); assert.strictEqual(r.pVisibility, "visible", "legislative guidance must stay visible");
  assert.ok(r.pWidth >= 120 && r.pHeight >= 16, "legislative guidance is too small to read: " + JSON.stringify({ w: r.pWidth, h: r.pHeight }));
  await p.close();
});

test("Legislature: an agenda row keeps its text and its action on one row", async () => {
  const { p } = await open(browser, "legislator", undefined, [1440, 900]);
  await go(p, "Legislature");
  const g = await p.evaluate(() => { const t = document.querySelector(".career-task"), d = t.firstElementChild.getBoundingClientRect(), b = t.querySelector("button").getBoundingClientRect(); return { sameRow: b.top < d.bottom && b.bottom > d.top, w: d.width }; });
  assert.ok(g.sameRow && g.w > 300, JSON.stringify(g)); await p.close();
});

test("Press 1440x900: wire items sit in two columns without overlap and the lead headline is above the fold", async () => {
  const { p } = await open(browser, "legislator", undefined, [1440, 900]); await go(p, "News");
  const r = await p.evaluate(() => { const items = [...document.querySelectorAll(".view .ticker>span")].map(e => e.getBoundingClientRect()), lead = document.querySelector(".press-lead-title h3").getBoundingClientRect(), tk = document.querySelector(".ticker"); let overlap = 0; for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) { const a = items[i], b = items[j]; if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) overlap++; } return { n: items.length, overlap, cols: new Set(items.map(i => Math.round(i.left))).size, leadBottom: lead.bottom, grid: getComputedStyle(tk).display }; });
  assert.strictEqual(r.grid, "grid"); assert.ok(r.n >= 2); assert.strictEqual(r.overlap, 0); assert.strictEqual(r.cols, 2); assert.ok(r.leadBottom <= 800, "lead headline ends at " + r.leadBottom);
  await p.close();
});

test("accessibility floor on the three screens: named controls, 30 px targets (24 px name links), keyboard reach, no sideways scroll at 200 percent", async () => {
  for (const [name, t, size] of [["Elections", "Elections", [1440, 900]], ["Legislature", "Legislature", [1440, 900]], ["Press", "News", [1440, 900]], ["Elections@200%", "Elections", [720, 450]], ["Press@200%", "News", [720, 450]], ["Legislature@200%", "Legislature", [720, 450]]]) {
    const { p } = await open(browser, "legislator", undefined, size); await go(p, t);
    const r = await p.evaluate(() => { const v = document.querySelector("main.view,.view"), bs = [...v.querySelectorAll("button,a[href],select,input")].filter(e => e.getBoundingClientRect().width > 0); return { unnamed: bs.filter(e => !(e.getAttribute("aria-label") || e.textContent.trim() || e.getAttribute("title") || e.labels?.length)).length, small: bs.filter(e => e.tagName === "BUTTON" && e.getBoundingClientRect().height < (e.classList.contains("lnk") ? 24 : 30)).map(e => e.textContent.trim().slice(0, 24)), over: document.documentElement.scrollWidth - document.documentElement.clientWidth, n: bs.length }; });
    assert.strictEqual(r.unnamed, 0, name + " has unnamed controls"); assert.deepStrictEqual(r.small, [], name + " has targets under 30 px (24 px for name links)"); assert.ok(r.over <= 1, name + " scrolls sideways by " + r.over); assert.ok(r.n > 0);
    await p.keyboard.press("Tab"); await p.keyboard.press("Tab");
    const f = await p.evaluate(() => { const a = document.activeElement; if (!a || a === document.body) return null; const cs = getComputedStyle(a); return (parseFloat(cs.outlineWidth) > 0 && cs.outlineStyle !== "none") || cs.boxShadow !== "none"; });
    assert.ok(f, name + ": focused control shows no focus indicator");
    assert.deepStrictEqual(p.errors, []); await p.close();
  }
});

test("rendering the three screens does not change game state or consume the random stream", async () => {
  const { p } = await open(browser, "legislator", undefined, [1440, 900]);
  const r = await p.evaluate(() => { const g0 = JSON.stringify(G), r0 = R; for (const t of ["Elections", "Legislature", "News"]) { tab = t; PRO = null; render(); } return { same: JSON.stringify(G) === g0, rnd: R === r0 }; });
  assert.ok(r.same && r.rnd); await p.close();
});
