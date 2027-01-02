// CH153: a president's Chamber and People screens opened on the State House; they now open on Congress. Skips without Playwright.
const test = require("node:test"), assert = require("node:assert/strict"), path = require("path");
const { pathToFileURL } = require("node:url");
let pw = null; try { pw = require("playwright"); } catch (e) { }
const ROOT = path.join(__dirname, "..");
test("president opens on the U.S. House, governor on the State House, in Chamber and People", { skip: pw ? false : "playwright is not installed", timeout: 120000 }, async () => {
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
    const on = async t => { await p.evaluate(t => { tab = t; render(); }, t); await p.waitForTimeout(250); return p.evaluate(t => t == "People" ? PCH : CHV, t); };
    const set = async (lvl, ex) => p.evaluate(([l, ex]) => { G.off = l; syncSeat(); setExec(ex, G.me); CHVO = undefined; PCH = ""; render(); }, [lvl, ex]);
    await set(2, "pres");
    assert.equal(await on("Legislature"), "USH", "president Chamber");
    assert.equal(await on("People"), "USH", "president People");
    await set(1, "gov");
    assert.equal(await on("Legislature"), "SH", "governor Chamber");
    assert.equal(await on("People"), "SH", "governor People");
  } finally { await b.close(); }
});
