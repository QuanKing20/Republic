// CH153: a state officeholder opens Courts on the state bench and Economy on their state; a citizen opens the federal and national views,
// and a tab the player picks is remembered. Playwright is optional; the test skips where it is not installed.
const test = require("node:test"), assert = require("node:assert/strict"), path = require("path");
const { pathToFileURL } = require("node:url");
let pw = null; try { pw = require("playwright"); } catch (e) { }
const ROOT = path.join(__dirname, "..");
async function open(p, start) {
  await p.goto(pathToFileURL(path.join(ROOT, "desktop-preview/index.html")).href);
  await p.locator('button[onclick="mnNew()"]').click();
  const fresh = p.locator('button[onclick="startFresh()"]');
  await p.locator('button[onclick="startFresh()"], #pfg, #ng-nm').first().waitFor({ state: "visible" });
  if (await fresh.isVisible()) { await fresh.click(); await p.locator("#pfg, #ng-nm").first().waitFor({ state: "visible" }); }
  if (await p.locator("#pfg").isVisible()) { await p.locator('#pfg button[data-g="pid"]').first().click(); await p.locator("#wnext").click(); }
  await p.locator("#ng-nm").fill("Dana Whitfield"); await p.locator("#wnext").click();
  await p.click('[data-g="pa"][data-v="R"]'); await p.click("#wnext"); await p.click('[data-g="bg"][data-v="owner"]'); await p.click("#wnext");
  await p.locator(`[data-g="start"][data-v="${start}"]`).click(); await p.locator("#ng-st").selectOption("AL"); await p.locator("#wnext").click();
  await p.evaluate(() => { const d = document.querySelector("details.wz-adv"); if (d) d.open = true; }); await p.locator("#ng-sd").fill("21"); await p.locator("#wnext").click();
  await p.locator("#main-content").waitFor({ state: "visible" }); await p.locator("#st-go").click();
}
const nav = (p, t) => p.locator(".rail nav").getByRole("button", { name: t, exact: true }).click().then(() => p.waitForTimeout(250));
const on = p => p.evaluate(() => [...document.querySelectorAll("main.view [aria-pressed=true], main.view .subnav button.on")].filter(x => !x.matches(".cp-tile")).map(x => x.innerText.trim()).join("/"));
for (const [start, courts, econ, other] of [["office", "Alabama courts", "Your state", "Federal courts"], ["citizen", "Federal courts", "The nation", "Alabama courts"]]) {
  test(`${start} start: Courts opens on ${courts}, Economy on ${econ}, and a switch is remembered`, { skip: pw ? false : "playwright is not installed", timeout: 120000 }, async () => {
    const b = await pw.chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 720 } });
    try {
      p.setDefaultTimeout(10000); await open(p, start);
      await nav(p, "Courts"); assert.equal(await on(p), courts);
      await nav(p, "Economy"); assert.equal(await on(p), econ);
      await nav(p, "Courts"); await p.getByRole("button", { name: other }).click(); await p.waitForTimeout(200);
      await nav(p, "Economy"); await nav(p, "Courts"); assert.equal(await on(p), other, "the player's own choice must stick");
    } finally { await b.close(); }
  });
}
