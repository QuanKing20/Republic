"use strict";
// The pages before the first day in a 1024 by 700 window: what the reviewer found there on 2027-01-02 stays fixed.
const test = require("node:test"), assert = require("node:assert/strict"); let chromium = null; try { chromium = require("playwright").chromium; } catch (e) { /* skip */ }
const { openLauncher } = require("./helpers/launcher");
test("1024 by 700: Pick for me is whole, More and World seed stand apart, and no name card stands without its person", { skip: chromium ? false : "playwright is not installed", timeout: 120000 }, async () => {
  const g = await openLauncher(), b = await chromium.launch();
  try {
    const p = await (await b.newContext({ viewport: { width: 1024, height: 700 } })).newPage(), errs = []; p.on("pageerror", e => errs.push(e.message)); p.on("console", m => { if (m.type() === "error") errs.push(m.text()); });
    await p.goto(g.url); await p.waitForFunction(() => typeof mnNew === "function" && document.querySelector(".pr-title"), null, { timeout: 30000 });
    const box = q => p.evaluate(q => { const e = document.querySelector(q); if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom }; }, q);
    assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll(".pr-pp")].flatMap(c => { const k = c.getBoundingClientRect(), w = document.createTreeWalker(c, 4), o = []; while (w.nextNode()) { const r = document.createRange(); r.selectNodeContents(w.currentNode); for (const x of r.getClientRects()) if (x.width > 2 && (x.left < k.left || x.right > k.right)) o.push(w.currentNode.data); } return o; })), [], "every line on a ready-made person's card stays inside the card");
    await p.evaluate(() => mnNew()); await p.waitForSelector(".cw-pick"); const pick = await box(".cw-pick"); assert.ok(pick.l > 0 && pick.r <= 1024, "Pick for me " + JSON.stringify(pick));
    await p.evaluate(() => { startFresh(); ngPid("c102_25"); NG.nm = "Robin Pryor"; NG.age = 56; NG.st = "AK"; ngParty("I"); NG.start = "organizer"; wzSet(5); });
    // Fonts differ between computers, so the same flyer can end 12 pixels above or below the edge: More must show exactly when the flyer is longer than the page, and a window 90 pixels lower is always too short for it.
    const more1 = () => p.evaluate(() => { const f = document.querySelector(".pz-fly").getBoundingClientRect().bottom, s = document.querySelector("#stp").getBoundingClientRect().bottom; return { f, s, shown: !document.querySelector("#pz-down").hidden, font: document.fonts.status }; });
    const agrees = async h => { let m; for (let i = 0; i < 100; i++) { m = await more1(); if (m.shown === m.f > m.s) return m; await p.waitForTimeout(100); } assert.fail(`at ${h} pixels high More shows exactly when the flyer is longer than the page: ${JSON.stringify(m)}`); };
    await p.waitForSelector(".pz-fly"); await agrees(700); await p.setViewportSize({ width: 1024, height: 610 }); await p.waitForFunction(() => innerHeight === 610); assert.ok((await agrees(610)).shown, "a shorter window hides the end of the flyer, so More shows");
    const more = await box("#pz-down"), seed = await box("#pz-seed summary"); assert.ok(more && seed, "both are there"); assert.ok(more.r <= seed.l || seed.r <= more.l, JSON.stringify([more, seed])); await p.setViewportSize({ width: 1024, height: 700 });
    await p.evaluate(() => [...document.querySelectorAll("button")].find(x => /^Begin your career/.test(x.textContent.trim())).click()); await p.waitForSelector("#st-arr .st-fore");
    assert.equal(await box("#st-arr .st-mate"), null, "the two supporters do not fit here"); assert.equal(await box("#st-arr .st-signs"), null, "so their cards are gone too");
    await p.setViewportSize({ width: 1280, height: 720 }); assert.ok(await box("#st-arr .st-mate") && await box("#st-arr .st-signs"), "both are back in a wider window");
    assert.deepEqual(errs, []);
  } finally { await b.close(); await g.close(); }
});
