// CH153: the Volunteers chip showed an internal score with two decimals (8.46) next to a people-count label. Skips without Playwright.
const { advClick } = require("./_adv");
const test = require("node:test"), assert = require("node:assert/strict"), path = require("path");
const { pathToFileURL } = require("node:url");
let pw = null; try { pw = require("playwright"); } catch (e) { }
const ROOT = path.join(__dirname, "..");
test("the Volunteers chip shows a whole number and the stored value is unchanged", { skip: pw ? false : "playwright is not installed", timeout: 120000 }, async () => {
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
    await p.click('[data-g="pa"][data-v="R"]'); await p.click("#wnext"); await p.click('[data-g="bg"][data-v="owner"]'); await p.click("#wnext");
    await p.locator('[data-g="start"][data-v="organizer"]').click(); await p.locator("#ng-st").selectOption("WA"); await p.locator("#wnext").click();
    await p.evaluate(() => { const d = document.querySelector("details.wz-adv"); if (d) d.open = true; }); await p.locator("#ng-sd").fill("61"); await p.locator("#wnext").click();
    await p.locator("#main-content").waitFor({ state: "visible" }); await p.locator("#st-go").click();
    for (let i = 0; i < 3; i++) { await p.evaluate(() => { QREP = null; render(); }); await advClick(p); await p.waitForTimeout(300); }
    await p.evaluate(() => { G.me.oo.org = 8.46; render(); }); await p.waitForTimeout(300);
    const txt = await p.evaluate(() => [...document.querySelectorAll("*")].filter(e => e.children.length === 0 && /^Volunteers$/.test(e.textContent.trim())).map(e => e.parentElement.textContent.replace(/\s+/g, " ").trim())[0]);
    assert.ok(txt, "the Volunteers chip must be on screen");
    assert.match(txt, /Volunteers\s*8(?![.\d])/, "chip text was: " + txt);
    assert.equal(await p.evaluate(() => G.me.oo.org), 8.46, "display only: the stored value must not change");
  } finally { await b.close(); }
});
