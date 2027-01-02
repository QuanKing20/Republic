// CH153: at 1152x720 (a 720 px screen, or 125% zoom on 900 px) the People roster must show colleague portraits above
// the quarter bar without scrolling. Playwright is optional; the test skips where it is not installed.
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
test("density rule ships in the desktop preview and its inventory hash is current", () => {
  const css = fs.readFileSync(path.join(ROOT, "desktop-preview/src/ch152-desktop-density.css"), "utf8");
  assert.match(css, /data-screen="People"\] \.people-summary/);
  const inv = JSON.parse(fs.readFileSync(path.join(ROOT, "desktop-preview/tools/runtime-profile/inventory.json"), "utf8"));
  const h = require("crypto").createHash("sha256").update(fs.readFileSync(path.join(ROOT, "desktop-preview/src/ch152-desktop-density.css"))).digest("hex");
  assert.equal(inv["src/ch152-desktop-density.css"], h);
});
test("People shows a colleague portrait above the quarter bar at 1152x720", { skip: pw ? false : "playwright is not installed", timeout: 120000 }, async () => {
  const b = await pw.chromium.launch(), p = await b.newPage({ viewport: { width: 1152, height: 720 } });
  try {
    p.setDefaultTimeout(10000);
    await startCareer(p);
    await p.locator(".rail nav").getByRole("button", { name: /People/ }).click();
    await p.waitForTimeout(500);
    const m = await p.evaluate(() => {
      const bar = document.getElementById("bar").getBoundingClientRect().top;
      const card = document.querySelector("main.view[data-screen=People] .people-grid img, main.view[data-screen=People] .people-grid .pt");
      return { bar, top: card ? card.getBoundingClientRect().top : null };
    });
    assert.ok(m.top !== null, "no portrait in the People grid");
    assert.ok(m.top < m.bar - 150, `first portrait starts at ${m.top}px; quarter bar at ${m.bar}px`);
  } finally { await b.close(); }
});
test("Chamber 'Open profile' looks inactive until a member is chosen, keeps focus after the dossier closes, and opens the dossier", { skip: pw ? false : "playwright is not installed", timeout: 120000 }, async () => {
  const b = await pw.chromium.launch(), p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  try {
    p.setDefaultTimeout(10000); await startCareer(p);
    await p.locator(".rail nav").getByRole("button", { name: /Chamber/ }).click();
    const btn = p.locator("#lgx-profile");
    assert.equal(await btn.getAttribute("aria-disabled"), "true", "button must not look live with no member chosen");
    await btn.click({ force: true }); await p.waitForTimeout(150);
    assert.equal(await p.evaluate(() => document.activeElement && document.activeElement.id), "lgx-member", "clicking with no member chosen moves to the member list");
    assert.equal(await p.evaluate(() => PRO == null), true, "no dossier may open without a member");
    await p.selectOption("#lgx-member", { index: 3 });
    assert.equal(await btn.getAttribute("aria-disabled"), "false");
    await btn.click(); await p.waitForTimeout(300);
    assert.ok(await p.evaluate(() => PRO != null), "dossier did not open");
    await p.locator(".drawer .x").first().click(); await p.waitForTimeout(300);
    assert.equal(await p.evaluate(() => PRO == null), true, "dossier did not close");
    assert.ok(await btn.count() === 1, "the opener must exist after the drawer closes (it is re-rendered)");
    await btn.focus();
    assert.equal(await p.evaluate(() => document.activeElement && document.activeElement.id), "lgx-profile", "the opener must be focusable after the drawer closes, so focus can return to it");
  } finally { await b.close(); }
});
