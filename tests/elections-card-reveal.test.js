// CH153: clicking a race card on the Elections tab must show the office brief. The brief is rendered below the card grid,
// more than a screen down at 1280x720, so before this change the click looked like a no-op. Skips without Playwright.
const test = require("node:test"), assert = require("node:assert/strict"), path = require("path"), fs = require("fs");
const { pathToFileURL } = require("node:url");
let pw = null; try { pw = require("playwright"); } catch (e) { }
const ROOT = path.join(__dirname, "..");
async function startCareer(p) {
    await p.goto(pathToFileURL(path.join(ROOT, "desktop-preview/index.html")).href + "?plain=1");
    await p.locator('button[onclick="mnNew()"]').click();
    const fresh = p.locator('button[onclick="startFresh()"]');
    await p.locator('button[onclick="startFresh()"], #pfg, #ng-nm').first().waitFor({ state: "visible" });
    if (await fresh.isVisible()) { await fresh.click(); await p.locator("#pfg, #ng-nm").first().waitFor({ state: "visible" }); }
    if (await p.locator("#pfg").isVisible()) { await p.locator('#pfg button[data-g="pid"]').first().click(); await p.locator("#wnext").click(); }
    await p.locator("#ng-nm").fill("Dana Whitfield"); await p.locator("#wnext").click();
    await p.click('[data-g="pa"][data-v="R"]'); await p.click("#wnext"); await p.click('[data-g="bg"][data-v="owner"]'); await p.click("#wnext");
    await p.locator('[data-g="start"][data-v="office"]').click(); await p.locator("#ng-st").selectOption("AL"); await p.locator("#wnext").click();
    await p.evaluate(() => { const d = document.querySelector("details.wz-adv"); if (d) d.open = true; }); await p.locator("#ng-sd").fill("21"); await p.locator("#wnext").click();
    await p.locator("#main-content").waitFor({ state: "visible" }); await p.locator("#st-go").click();
}
test("the reveal helper is wired to card selection and declaration", () => {
  const src = fs.readFileSync(path.join(ROOT, "desktop-preview/src/candidacy.js"), "utf8");
  assert.match(src, /function cdSel\(k\)\{[^}]*cdReveal\(false\)/);
  assert.match(src, /function cdAsk\(k\)\{[^}]*cdReveal\(true\)/);
});
test("clicking a race card brings its office brief on screen at 1280x720", { skip: pw ? false : "playwright is not installed", timeout: 120000 }, async () => {
  const b = await pw.chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  try {
    p.setDefaultTimeout(10000);
    await startCareer(p);
    await p.locator(".rail nav").getByRole("button", { name: /Elections/ }).click();
    await p.waitForTimeout(400);
    await p.locator("main.view button", { hasText: "U.S. House" }).first().click();
    await p.waitForTimeout(500);
    const m = await p.evaluate(() => ({ top: document.querySelector(".el-detail").getBoundingClientRect().top, act: document.querySelector(".el-detail-act button").getBoundingClientRect().top, bar: document.getElementById("bar").getBoundingClientRect().top }));
    assert.ok(m.top < m.bar - 200, `office brief starts at ${m.top}px; quarter bar at ${m.bar}px`);
    assert.ok(m.act < m.bar - 40, `first action button at ${m.act}px is below the fold (quarter bar at ${m.bar}px)`);
  } finally { await b.close(); }
});
test("keyboard: selecting a race and declaring keep focus in the flow", { skip: pw ? false : "playwright is not installed", timeout: 120000 }, async () => {
  const b = await pw.chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  try {
    p.setDefaultTimeout(10000); await startCareer(p);
    await p.evaluate(() => { G.cash = 20000; render(); });
    await p.locator(".rail nav").getByRole("button", { name: /Elections/ }).click(); await p.waitForTimeout(400);
    await p.locator("main.view button", { hasText: "U.S. House" }).first().focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(400);
    assert.equal(await p.evaluate(() => document.activeElement.id), "el-detail-title", "focus must move to the office brief");
    await p.keyboard.press("Tab");
    assert.match(await p.evaluate(() => document.activeElement.innerText), /Declare candidacy/, "one Tab reaches the declare action");
    await p.keyboard.press("Enter"); await p.waitForTimeout(400);
    assert.match(await p.evaluate(() => document.activeElement.innerText), /Declaring for U\.S\. House/, "focus must move to the confirmation");
  } finally { await b.close(); }
});
