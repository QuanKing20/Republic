"use strict";
// On a real desktop a scroll bar is a visible gray bar. Pages before the first day that fit must not show one (found 2027-01-02: one lay across the desk on the load page).
const test = require("node:test"), assert = require("node:assert/strict");
let chromium = null; try { chromium = require("playwright").chromium; } catch (e) { /* skip */ }
test("launcher: pages that fit the window show no scroll bar, at screen scale 1 and 2", { skip: chromium ? false : "playwright is not installed", timeout: 120000 }, async () => {
  const { openLauncher } = require("./helpers/launcher"), g = await openLauncher(), b = await chromium.launch({ args: ["--disable-gpu"], ignoreDefaultArgs: ["--hide-scrollbars"] });
  try {
    await Promise.all([[1706, 919, 1], [1706, 919, 2], [1440, 900, 1], [1280, 720, 1], [1280, 720, 2]].map(async ([width, height, deviceScaleFactor]) => {
      const p = await b.newPage({ viewport: { width, height }, deviceScaleFactor }); await p.goto(g.url); await p.waitForSelector(".pr-pp");
      const steps = { title: "1", load: "mnGo('load')", name: "mnGo('main');startFresh();ngPid('pilot3009');NG.nm='Dana Reyes';NG.age=41;NG.st='OH';wzSet(1)", "no party yet": "wzSet(2)", democrat: "ngParty('D')", republican: "ngParty('R')", independent: "ngParty('I')", background: "ngParty('D');wzSet(3)", "home state": "wzSet(4)", review: "wzSet(5)" };
      for (const [name, code] of Object.entries(steps)) {
        await p.evaluate(c => { (0, eval)(c); }, code); await p.waitForTimeout(500);
        const bars = await p.evaluate(() => [...document.querySelectorAll("#app, #app *")].filter(e => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && ((/auto|scroll/.test(s.overflowX) && e.scrollWidth > e.clientWidth) || (/auto|scroll/.test(s.overflowY) && e.scrollHeight > e.clientHeight)); }).map(e => (e.id || e.className) + " " + (e.scrollWidth - e.clientWidth) + " wide, " + (e.scrollHeight - e.clientHeight) + " tall"));
        assert.deepEqual(bars, [], `${width}x${height} at scale ${deviceScaleFactor}, ${name}`);
      }
      assert.ok(await p.evaluate(() => { wzSet(0); return document.querySelector("#stp").scrollHeight > document.querySelector("#stp").clientHeight; }), "the wall of faces does scroll, so the check can see a bar");
    }));
  } finally { await b.close(); await g.close(); }
});
