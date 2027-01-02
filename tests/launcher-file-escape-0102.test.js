"use strict";
// Closing a person's file with Escape gives the keyboard back to the button that opened it, and the page does not move.
// On Office and Courts the place was lost, and so was a seat on the chamber map opened with Enter.
const test = require("node:test"), assert = require("node:assert/strict");
const { openLauncher } = require("./helpers/launcher.js");
let chromium = null; try { chromium = require("playwright").chromium; } catch (e) { /* the shards without a browser skip it; browser-tests runs it */ }

test("Escape on a person's file returns to what opened it, on every page that opens one", { skip: chromium ? false : "playwright is not installed" }, async () => {
  const L = require("../tools/qa/screens/lib.js"), l = await openLauncher(), b = await chromium.launch();
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); await p.goto(l.url); await p.waitForTimeout(1200);
    await L.career(p, "legislator"); await L.adv(p, 3);
    for (const [screen, sel] of [["Office", "button"], ["Courts", "button"], ["Executive", "button"], ["Legislature", "g.seat"]]) {
      await p.evaluate(t => { G.mm = []; QREP = null; PRO = null; tab = t; render(); appMain().scrollTop = 0; }, screen); await p.waitForTimeout(700);
      const opener = await p.evaluate(sel => { const a = [...document.querySelectorAll(`main.view ${sel}[onclick*="openPro("]`)].filter(x => x.checkVisibility({ visibilityProperty: true }) && x.tabIndex >= 0)[0]; if (!a) return null; a.scrollIntoView({ block: "center" }); a.focus({ preventScroll: true }); return a.getAttribute("onclick"); }, sel);
      assert.ok(opener, `${screen}: something opens a person's file`);
      await p.waitForTimeout(300); const at = await p.evaluate(() => appMain().scrollTop);
      await p.keyboard.press("Enter"); await p.waitForSelector(".drawer");
      await p.keyboard.press("Escape"); await p.waitForSelector(".drawer", { state: "detached" }); await p.waitForTimeout(800);
      const now = await p.evaluate(() => [document.activeElement.getAttribute("onclick"), appMain().scrollTop]);
      assert.equal(now[0], opener, `${screen}: the keyboard is back where it was`);
      assert.ok(Math.abs(now[1] - at) <= 4, `${screen}: the page stayed where it was (${at} to ${now[1]})`);
    }
  } finally { await b.close(); l.close(); }
});
