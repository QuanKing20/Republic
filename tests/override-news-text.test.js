// CH153: a veto override in another state was reported as "Speaker X’s the Act in Kentucky" and the governor's record said "Signed the Act". Skips without Playwright.
const { advClick } = require("./_adv");
const test = require("node:test"), assert = require("node:assert/strict"), path = require("path");
const { pathToFileURL } = require("node:url");
let pw = null; try { pw = require("playwright"); } catch (e) { }
const ROOT = path.join(__dirname, "..");
test("a veto override reads as an override in the news and the governor's record", { skip: pw ? false : "playwright is not installed", timeout: 180000 }, async () => {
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
    await p.evaluate(() => { G.off = 1; syncSeat(); setExec("gov", G.me); render(); });
    const news = [];
    for (let q = 0; q < 8; q++) {
      await p.evaluate(() => { G.cap = 4; G.inbox.filter(i => i.st == "open" && i.k == "exec" && i.sub == "rule").forEach(i => { try { inboxAct(i.id, "shelve"); } catch (e) { } }); });
      await advClick(p); await p.waitForTimeout(250);
      for (let k = 0; k < 10; k++) { /* one quarter can bring several cards and then its report */ const c = p.getByRole("button", { name: /^(Continue|Close|Got it|Skip to results)/ }); if (await c.first().isVisible().catch(() => 0)) await c.first().click().catch(() => { }); else break; await p.waitForTimeout(100); }
    }
    const items = await p.evaluate(() => (G.news || []).map(x => x.h + " | " + x.b).concat((G.al && G.al.log ? G.al.log : []).map(x => x.t || x.x || "")));
    assert.ok(items.some(t => /overrides .+’s veto of the/.test(t)), "this seed must produce an override for the test to mean anything");
    assert.ok(items.every(t => !/Speaker [^|]*’s the /.test(t)), "no garbled override sentence: " + items.find(t => /Speaker [^|]*’s the /.test(t)));
  } finally { await b.close(); }
});
