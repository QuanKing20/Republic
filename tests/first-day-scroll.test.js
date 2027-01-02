// CH153: closing the first-day briefing used to leave a new player scrolled ~500 px down the Office page. Skips without Playwright.
const test = require("node:test"), assert = require("node:assert/strict"), path = require("path");
const { pathToFileURL } = require("node:url");
let pw = null; try { pw = require("playwright"); } catch (e) { }
const ROOT = path.join(__dirname, "..");
test("dismissing the first-day briefing returns to the top of the Office page", { skip: pw ? false : "playwright is not installed", timeout: 120000 }, async () => {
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
    await p.evaluate(() => { const d = document.querySelector("details.wz-adv"); if (d) d.open = true; }); await p.locator("#ng-sd").fill("52"); await p.locator("#wnext").click();
    await p.locator("#main-content").waitFor({ state: "visible" }); await p.locator("#st-go").click();
    const btn = p.getByRole("button", { name: "Continue to your desk" });
    // The welcome page now fits the first screen, so the button is no longer below the fold. Scroll the page down by hand
    // so the test still proves that closing the briefing returns a player who has scrolled to the top.
    await btn.waitFor({ state: "visible" });
    assert.ok(await btn.evaluate(b => b.getBoundingClientRect().bottom <= innerHeight), "the first-day button fits on the first screen at 1280x720");
    await p.evaluate(() => { document.querySelector(".main").scrollTop = 300; });
    assert.ok(await p.evaluate(() => document.querySelector(".main").scrollTop) > 100, "the page must be scrolled for this test to mean anything");
    await btn.scrollIntoViewIfNeeded();
    await btn.click(); await p.waitForTimeout(300);
    assert.equal(await p.evaluate(() => document.querySelector(".main").scrollTop), 0);
  } finally { await b.close(); }
});
