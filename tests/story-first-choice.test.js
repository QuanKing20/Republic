// CH153: on a short desktop window the first choice of a story waiting on the player was below the fold (y=768 at 720 px). Skips without Playwright.
const { advClick } = require("./_adv");
const test = require("node:test"), assert = require("node:assert/strict"), path = require("path");
const { pathToFileURL } = require("node:url");
let pw = null; try { pw = require("playwright"); } catch (e) { }
const ROOT = path.join(__dirname, "..");
test("the first choice of a waiting story is on screen at 1280x720", { skip: pw ? false : "playwright is not installed", timeout: 120000 }, async () => {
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
    const cont = p.getByRole("button", { name: "Continue to your desk" }); if (await cont.isVisible()) await cont.click();
    let n = 0;
    for (let i = 0; i < 16 && !n; i++) {
      n = await p.evaluate(() => sxOpen().filter(s => s.sc == G.home && sxStatus(s).k === "decide").length);
      if (!n) { await advClick(p); await p.waitForTimeout(250); }
    }
    assert.ok(n > 0, "this seed must reach a story that waits on the player");
    await p.evaluate(() => { tab = "Stories"; render(); }); await p.waitForTimeout(400);
    const r = await p.evaluate(() => { const b = document.querySelector(".view[data-screen=Stories] .case .dec .opts button").getBoundingClientRect(); return { top: b.top, bar: document.getElementById("bar").getBoundingClientRect().top }; });
    assert.ok(r.top < r.bar - 40, "first choice at " + Math.round(r.top) + " must sit above the quarter bar at " + Math.round(r.bar));
  } finally { await b.close(); }
});
