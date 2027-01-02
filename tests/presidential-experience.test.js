// CH153: the presidential Experience term ignored which offices the player held and the national race never told the player
// about it. Governor and Senate years now count 1.6 times, and the Elections tab states the effect before filing.
const test = require("node:test"), assert = require("node:assert/strict"), path = require("path");
const { pathToFileURL } = require("node:url");
let pw = null; try { pw = require("playwright"); } catch (e) { }
const ROOT = path.join(__dirname, "..");
async function open(b) {
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  p.setDefaultTimeout(10000);
  await p.goto(pathToFileURL(path.join(ROOT, "desktop-preview/index.html")).href + "?plain=1");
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
  return p;
}
test("governor and Senate years count extra toward the Presidency, and the player is told", { skip: pw ? false : "playwright is not installed", timeout: 120000 }, async () => {
  const b = await pw.chromium.launch();
  try {
    const p = await open(b);
    const r = await p.evaluate(() => {
      G.yrs = 8; G.off = 0; G.me.hy = { 0: 8 }; const plain = expYrs();
      G.off = 1; G.me.hy = { 1: 8 }; const gov = expYrs();
      G.me.hy = { 1: 4, 5: 4 }; const mixed = expYrs();
      G.me.hy = null; G.off = 1; G.me.yrs = 3; const old = expYrs();
      G.yrs = 16; G.me.hy = { 1: 16 }; const cap = expYrs();
      G.yrs = 1; G.me.hy = { 1: 1 }; const one = expYrs(); const line1 = expLine();
      G.yrs = 14; G.me.hy = { 1: 14 }; const line14 = expLine();
      return { plain, gov, mixed, old, cap, one, line1, line14 };
    });
    assert.equal(r.plain, 8); assert.equal(+r.gov.toFixed(2), 12.8); assert.equal(+r.mixed.toFixed(2), 12.8);
    assert.equal(+r.old.toFixed(2), 9.8, "a save without the record uses the current stint");
    assert.ok(r.cap > 16 && r.one < 2, JSON.stringify(r));
    assert.match(r.line1, /Experience: after 1 year of public service, with years as governor or U\.S\. Senator counting extra \(1\.6 in all\), voters mark you down 3\.5 points/);
    assert.match(r.line14, /with 14 years of public service.* voters no longer mark you down and it adds/);
    // the Elections tab says it before the player files
    await p.evaluate(() => { G.me.age0 = 50; for (let i = 0; i < 12; i++) fund(); G.cap = 9; cdAsk("pres"); cdFile("pres"); G.yrs = 0.5; G.me.hy = null; G.off = 0; tab = "Elections"; render(); });
    await p.waitForFunction(() => /Experience: after/.test(document.body.innerText), null, { timeout: 5000 }).catch(() => {});
    const txt2 = await p.evaluate(() => document.body.innerText);
    const txt = txt2; assert.match(txt, /Experience: after 0 years of public service, voters mark you down 3\.9 points/, txt.slice(txt.indexOf("National race"), txt.indexOf("National race") + 600));
  } finally { await b.close(); }
});
