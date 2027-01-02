// CH153: "Open the budget desk" resolved the decision but the Executive screen kept its Budget section closed, so the desk never appeared.
const { advClick } = require("./_adv");
const test = require("node:test"), assert = require("node:assert/strict"), path = require("path");
const { pathToFileURL } = require("node:url");
let pw = null; try { pw = require("playwright"); } catch (e) { }
const ROOT = path.join(__dirname, "..");
test("the budget desk opens and comes into view from its decision", { skip: pw ? false : "playwright is not installed", timeout: 120000 }, async () => {
  const b = await pw.chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  try {
    p.setDefaultTimeout(10000);
    await p.goto(pathToFileURL(path.join(ROOT, "desktop-preview/index.html")).href);
    await p.locator('button[onclick="mnNew()"]').click();
    const fresh = p.locator('button[onclick="startFresh()"]');
    await p.locator('button[onclick="startFresh()"], #pfg, #ng-nm').first().waitFor({ state: "visible" });
    if (await fresh.isVisible()) { await fresh.click(); await p.locator("#pfg, #ng-nm").first().waitFor({ state: "visible" }); }
    if (await p.locator("#pfg").isVisible()) { await p.locator('#pfg button[data-g="pid"]').first().click(); await p.locator("#wnext").click(); }
    await p.locator("#ng-nm").fill("Dana Whitfield"); await p.locator("#wnext").click();
    await p.click('[data-g="pa"][data-v="D"]'); await p.click("#wnext"); await p.click('[data-g="bg"][data-v="owner"]'); await p.click("#wnext");
    await p.locator('[data-g="start"][data-v="office"]').click(); await p.locator("#ng-st").selectOption("OH"); await p.locator("#wnext").click();
    await p.evaluate(() => { const d = document.querySelector("details.wz-adv"); if (d) d.open = true; }); await p.locator("#ng-sd").fill("80"); await p.locator("#wnext").click();
    await p.locator("#main-content").waitFor({ state: "visible" }); await p.locator("#st-go").click();
    await p.evaluate(() => { G.off = 1; syncSeat(); setExec("gov", G.me); G.cap = 9; render(); });
    await p.evaluate(() => { QREP = null; render(); }); await advClick(p); await p.waitForTimeout(500);
    await p.evaluate(() => { tab = "Office"; render(); }); await p.waitForTimeout(300);
    for (let i = 0; i < 12; i++) {
      if (await p.evaluate(() => !!(G.ex.bud && G.ex.bud.st === "draft"))) break;
      await p.evaluate(() => { QREP = null; render(); }); await advClick(p); await p.waitForTimeout(300);
      for (let k = 0; k < 3; k++) { const c = p.getByRole("button", { name: /^(Continue|Close|Got it|Skip to results)/ }); if (await c.first().isVisible().catch(() => 0)) { await c.first().click().catch(() => { }); await p.waitForTimeout(100); } else break; }
    }
    assert.ok(await p.evaluate(() => G.ex.bud && G.ex.bud.st === "draft"), "a budget must open within 12 quarters");
    await p.evaluate(() => { tab = "Executive"; render(); }); await p.waitForTimeout(300);
    // while the decision waits at the top, the desk below stays closed: the page says it once (DQuann, 2026-12-29: no repeated facts)
    assert.equal(await p.locator('.xg-levers button[onclick^="bSubmit"]').count(), 0);
    // the decision's own button resolves it and keeps the desk open and in view
    await p.evaluate(() => { XGV.open = {}; render(); });
    const bt = p.locator(".xg-t", { hasText: /budget/i }); if (await bt.count()) { await bt.first().click(); await p.waitForTimeout(200); } // each matter has its own tab
    await p.getByRole("button", { name: "Open the budget desk" }).first().click(); await p.waitForTimeout(500);
    assert.ok(await p.locator('.xg-levers button[onclick^="bSubmit"]').first().isVisible());
    const box = await p.locator('.xg-levers .xg-acc[open]').first().boundingBox();
    assert.ok(box && box.y < 600 && box.y + 40 > 0, "the budget section must be scrolled into view, top at " + (box && box.y));
  } finally { await b.close(); }
});
