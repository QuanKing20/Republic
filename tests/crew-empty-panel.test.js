// CH153: with no volunteers a new citizen's crew panel used to repeat "Another leader needs a larger volunteer organization (3+; now 0)"
// four times, although there is no first leader. It now says once what is needed and how to get it. Skips without Playwright.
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
const panel = p => p.evaluate(() => { document.querySelectorAll("main.view details").forEach(d => { d.open = true; }); const x = document.querySelector("main.view").innerText, i = x.search(/your crew\n/i); return i < 0 ? "" : x.slice(i, i + 700); });
test("a citizen with no volunteers sees one clear crew note, then per-program lines once there is capacity", { skip: pw ? false : "playwright is not installed", timeout: 120000 }, async () => {
  const b = await pw.chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  try {
    p.setDefaultTimeout(10000); await open(p, "citizen");
    const t0 = await panel(p);
    assert.match(t0, /No program has a leader yet/); assert.match(t0, /reaches 3 \(now 0\)/);
    assert.doesNotMatch(t0, /Another leader needs/, "there is no first leader yet");
    await p.evaluate(() => { oo().org = 4; render(); }); await p.waitForTimeout(250);
    const t1 = await panel(p);
    assert.equal((t1.match(/No one runs it yet\./g) || []).length, 4);
  } finally { await b.close(); }
});
