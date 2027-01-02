"use strict";
// Faults found while the ten worst pages were redrawn (2027-01-01), each kept from coming back: a page wider than its window, cards cut by the bottom bar, paper over the first-day Office, and words lost under a folder.
const { test } = require("node:test"), assert = require("node:assert/strict"), path = require("path");
let chromium = null; try { chromium = require("playwright").chromium; } catch (e) { /* skip */ }
const { start } = require("../desktop-preview/tools/runtime-profile/launch.cjs"), skip = chromium ? false : "playwright is not installed";
test("redrawn pages fit their window, and nothing that can be pressed is hidden", { skip, timeout: 300000 }, async () => {
  const game = start(path.resolve(__dirname, "../desktop-preview"), { testPort: 30847, desktop: true }); await game.listen();
  const B = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    const p = await (await B.newContext({ viewport: { width: 778, height: 745 } })).newPage(), faults = []; p.on("pageerror", e => faults.push(e.message));
    await p.goto(game.origin + "/"); await p.waitForFunction(() => typeof newGame === "function" && typeof MN !== "undefined"); await p.waitForTimeout(600);
    await p.evaluate(() => { MN.on = 0; startFresh(); newGame({ st: "OH", pt: "D", sd: 11, ix: -40, se: "up", nm: "Walter Haas", age: 44, bg: "teacher", pri: ["edu", "hlt"], start: "office" }); G.intro = 0; G.mm = []; });
    const go = async (t, w, h) => { await p.setViewportSize({ width: w, height: h }); await p.evaluate(t => { G.mm = []; QREP = null; tab = t; render(); }, t); await p.waitForTimeout(700); };
    for (const t of ["Justice", "Laws", "Office", "Draft"]) { await go(t, 778, 745); const o = await p.evaluate(() => { const m = document.querySelector("#main-content"); return m.scrollWidth - m.clientWidth; }); assert.ok(o <= 2, t + " is " + o + " px wider than its page at 778x745"); }
    await go("Office", 778, 745);
    assert.equal(await p.evaluate(() => { const l = document.querySelector(".dk-list"); return l ? getComputedStyle(l, "::after").content : "none"; }), "none", "the sheet under the list has come loose and covers the page");
    // out of office with a clear desk: every line on the sheet can be read
    await p.evaluate(() => { window.OLD = G.off; G.off = -1; }); await go("Office", 1706, 919); await p.waitForTimeout(600);
    const faint = await p.evaluate(() => { const lum = c => { const v = c.map(x => { x /= 255; return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }, rgb = s => s.match(/[\d.]+/g).slice(0, 4).map(Number), out = []; let n = 0;
      for (const e of document.querySelectorAll(".dk-read.dk-clear *")) { if (![...e.childNodes].some(t => t.nodeType === 3 && t.data.trim()) || !e.getClientRects().length) continue; let b = e, c; while (b && ((c = rgb(getComputedStyle(b).backgroundColor)).length > 3 && c[3] < .9)) b = b.parentElement; const x = lum(rgb(getComputedStyle(e).color)), y = lum(c), r = (Math.max(x, y) + .05) / (Math.min(x, y) + .05); n++; if (r < 4.5) out.push(r.toFixed(2) + " " + e.textContent.slice(0, 30)); } return { n, out }; });
    assert.ok(faint.n >= 5, "there is a sheet to read"); assert.deepEqual(faint.out, []); await p.evaluate(() => { G.off = window.OLD; });
    // a page is drawn in its final colors: no button may fade over from the colors of the older design (seen on every click, 2027-01-01)
    // every page with a place, each opened from a page lower down with a window over it, which must also leave the new one at its top
    for (const t of await p.evaluate(() => Object.keys(BK_AT))) { await p.evaluate(async t => { tab = t === "History" ? "Laws" : "History"; render(); await new Promise(r => setTimeout(r, 250)); document.querySelector(".shell>.main").scrollTop = 200; document.querySelector(".shell").insertAdjacentHTML("afterend", "<div><button>A window over the page</button></div>"); document.querySelector(".shell+div button").focus(); }, t); const f = await p.evaluate(async t => { G.mm = []; tab = t; render(); await Promise.resolve(); const m = document.querySelector("#main-content"), on = m.classList.contains("bk-on") || !m.querySelector(BK_AT[t][0]) || /^(Stories|Laws)$/.test(t) /* mounts a moment later */; void m.offsetHeight; return { on, top: document.querySelector(".shell>.main").scrollTop, n: document.getAnimations().filter(a => a.transitionProperty && m.contains(a.effect.target)).map(a => a.effect.target.textContent.trim().slice(0, 24) + " " + a.transitionProperty) }; }, t); assert.deepEqual(f, { on: true, top: 0, n: [] }, t + " fades from its old colors"); }
    await go("Draft", 1706, 919);
    const d = await p.evaluate(() => { const e = document.querySelector("section.dfstart"), b = [...e.querySelectorAll("button")].map(x => x.getBoundingClientRect()), c = e.getBoundingClientRect(), t = document.querySelector("#tx").getBoundingClientRect(); return { wide: c.width > 1100, in: b.length >= 3 && b.every(x => x.width > 60 && x.left >= c.left && x.right <= c.right && x.bottom <= c.bottom), below: t.top >= c.bottom }; });
    assert.deepEqual(d, { wide: true, in: true, below: true }, "on the first day the three starter bills lie whole above the blank bill");
    await go("Justice", 1706, 919);
    const j = await p.evaluate(() => { const B = s => document.querySelector(s).getBoundingClientRect(), f = B(".cpj-row"); return { over: [...document.querySelectorAll(".cpj-do button,.cpj-hundred p")].filter(e => e.getBoundingClientRect().height && e.matches("p") && e.getBoundingClientRect().bottom > f.top + 2).length, right: f.right <= innerWidth }; });
    assert.deepEqual(j, { over: 0, right: true }, "the count of a hundred people stays clear of the folder");
    assert.deepEqual(faults, []);
  } finally { await B.close(); game.server.close(); if (game.server.closeAllConnections) game.server.closeAllConnections(); }
});
