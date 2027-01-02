"use strict";
const nodeTest = require("node:test"), assert = require("node:assert/strict");
const path = require("path"), { pathToFileURL } = require("url");
let chromium = null; try { chromium = require("playwright").chromium; } catch (e) { /* skip */ }
const SKIP = chromium ? false : "playwright is not installed";
const test = (n, f) => nodeTest(n, { skip: SKIP, timeout: 240000 }, f);
// The Office layout the player gets is desktop-preview with the launcher's default flags.
const SHIPPED = new URL(require("../desktop-preview/tools/runtime-profile/launch.cjs").start(path.join(__dirname, "..", "desktop-preview"), { testPort: 47865, desktop: true }).url).search;
async function open(browser, q = "") {
  const p = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  await p.goto(pathToFileURL(path.join(__dirname, "..", "desktop-preview", "index.html")).href + (q || "?plain=1")); await p.waitForTimeout(600);
  await p.evaluate(() => { MN.on = 0; /* who wins depends on the career, so seeds are tried until one is still in office */ for (const sd of [5, 12, 14, 19, 2, 4, 7, 9, 11, 21]) { startFresh(); newGame({ st: "OH", pt: "D", sd, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" }); G.intro = 0; for (let i = 0; i < 8; i++) { try { if (G.en) enClose(); G.inbox = []; G.mm = []; tick(1); } catch (e) { /* keep going */ } } if (G.en) enClose(); if (G.off >= 0) return; } throw new Error("no career kept its seat"); });
  return p;
}

async function go(tab,q){const browser=await chromium.launch({args:["--allow-file-access-from-files"]});const p=await open(browser,q);await p.evaluate(t=>{tab=t;render();},tab);await p.waitForTimeout(500);return [browser,p];}
// Economy, Energy and Justice: since 2026-12-29 the title shares one line with the page buttons and the verdict below is the large heading (the "Life before politics" standard).
// Since 2026-12-30 one title size for every page, on the same dark ground; the drawing stands in its own band at the right.
test("every main screen uses the same banner: one title size, a compact head, no page with a tall painting", async () => {
  const [b, p] = await go("People");
  try {
    const bad = [], sizes = {};
    for (const t of ["People", "Draft", "Laws", "State", "News", "Courts", "Justice", "Economy", "Energy", "History", "Legislature"]) {
      await p.evaluate(x => { tab = x; render(); }, t); await p.waitForTimeout(350);
      const r = await p.evaluate(() => { const h = document.querySelector("main.view").querySelector("header.scene,header.economic-mast,header.cir-mast"); if (!h) return null; const T = h.querySelector("h1,h2"); return { h: h.getBoundingClientRect().height, fs: parseFloat(getComputedStyle(T).fontSize) }; });
      if (!r || r.h < 34 || r.h > 150) bad.push(t + ":" + JSON.stringify(r)); else sizes[t] = r.fs;
    }
    assert.deepEqual(bad, [], "banners differ: " + bad.join("; "));
    assert.equal(new Set(Object.values(sizes)).size, 1, "one title size: " + JSON.stringify(sizes)); assert.ok(sizes.People >= 28);
  } finally { await b.close(); }
});
test("Office: the room is the page background, decisions are papers, figures are new facts, the district has a map", async () => {
  const [b, p] = await go("Office");
  try {
    // figures show only what has moved or who stands out, so this career gets one warm tie
    // (with two figures in the header the painting stands aside: window-fit.css), so the change in approval is left out
    await p.evaluate(() => { G.apH = []; members("SH").find(m => !m.P).rel = 20; render(); }); await p.waitForTimeout(800);
    const r = await p.evaluate(() => {
      const v = document.querySelector("main.view[data-screen=Office]"), cs = getComputedStyle(v.querySelector(":scope>.bk i") || v), it = document.querySelector(".office-desk .it"), ics = getComputedStyle(it), f = [...document.querySelectorAll(".office-head-figs dd")], m = document.querySelector(".dist-map svg"), fig = document.querySelector(".office-head-figs");
      return { bgImg: cs.backgroundImage, att: cs.backgroundAttachment, paper: ics.backgroundImage, ink: ics.color, nf: f.length, fs: f.length ? parseFloat(getComputedStyle(f[0]).fontSize) : 0, mapW: m ? m.getBoundingClientRect().width : 0, labels: [...document.querySelectorAll(".office-head-figs dt")].map(e => e.textContent), repeats: /job approval|campaign funds|budget/i.test(fig ? fig.textContent : "") && !/since last quarter/i.test(fig.textContent) };
    });
    assert.match(r.bgImg, /assets\/scenes\/[a-z-]+\.webp/, "the scene painting is the page background: " + r.bgImg);
    assert.equal(r.att, "scroll", "and leaves with the header instead of standing behind the cards");
    assert.match(r.paper, /gradient/, "the first decision is a paper");
    const lum = c => { const [a, b2, d] = c.match(/\d+/g).slice(0, 3).map(Number); return (0.2126 * a + 0.7152 * b2 + 0.0722 * d) / 255; };
    assert.ok(lum(r.ink) < 0.2, "ink on the paper is dark: " + r.ink);
    assert.ok(r.nf >= 1 && r.fs >= 36, "figures are large: " + r.nf + " at " + r.fs);
    assert.ok(!r.repeats, "figures do not repeat the top bar: " + r.labels.join("; "));
    assert.ok(r.mapW >= 380, "the district map fills its card: " + r.mapW);
    await p.waitForTimeout(1200);
    const settled = await p.evaluate(() => [...document.querySelectorAll(".office-head-figs dd[data-count]")].map(e => (e.dataset.pre || "") + e.dataset.count === e.textContent));
    assert.ok(settled.every(Boolean), "counted figures settle on the stored value");
  } finally { await b.close(); }
});
test("Office: the first request and its buttons are visible without scrolling at 1440x900 (the 1280x720 screen only has to render them)", async () => {
  for (const [w, h] of [[1440, 900], [1280, 720]]) {
    const [b, p] = await go("Office", SHIPPED);
    try {
      await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(500);
      const r = await p.evaluate(() => { const it = document.querySelector(".office-desk .it, .dk-read"), bt = it && it.querySelector("button:not(.lnk)"); const bar = document.querySelector(".statusbar,.command-bar,[class*=command]"); return { top: bt ? bt.getBoundingClientRect().bottom : null, ih: window.innerHeight }; });
      assert.ok(r.top != null, "request has buttons");
      if (w === 1440) assert.ok(r.top < r.ih - 60, `buttons end at ${r.top} of ${r.ih}`);
      else assert.ok(r.top > 0, "buttons exist on the short screen");
    } finally { await b.close(); }
  }
});
test("Elections, Chamber, Drafting, Laws and People use their scene painting at the top of the page", async () => {
  const [b, p] = await go("Elections");
  try {
    const bad = [];
    for (const t of ["Elections", "Legislature", "Draft", "Laws", "People", "Stories", "State", "News"]) {
      await p.evaluate(x => { tab = x; render(); }, t); await p.waitForTimeout(700);
      const r = await p.evaluate(() => { const room = document.querySelector("main.view>.bk"), own = room && (room.querySelector("i") || room), high = own ? own.getBoundingClientRect().height : 0, cs = getComputedStyle(own || document.querySelector("main.view")); /* since 2027-01-01 a page's place is a layer of its own, back.js */ return { img: cs.backgroundImage, att: cs.backgroundAttachment, high, race: !!document.querySelector(".el-vs"), stage: [...document.querySelectorAll("#main-content .bst .bst-pic")].some(e => e.offsetWidth > 150 && e.offsetHeight > 150 && e.querySelector("img,svg")) }; });
      if (t === "Elections" && r.race) { if (r.img !== "none" && r.high < 500) bad.push("a race under way starts at the top, so no strip of a picture shows behind it"); continue; } // a whole place that the race is run in is not a strip
      if (["People", "Stories"].includes(t) && r.stage) { if (r.img !== "none" && r.high < 500) bad.push(t + ": a person stands large on the stage, so no strip of a picture shows behind"); continue; } // stage.js
      if (!/assets\/scenes\/[a-z-]+\.webp/.test(r.img) || r.att !== "scroll") bad.push(t + ": " + r.img.slice(0, 80) + " " + r.att);
    }
    assert.deepEqual(bad, [], bad.join("; "));
  } finally { await b.close(); }
});
