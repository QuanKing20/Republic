// CH153: a newcomer with no campaign funds saw a greyed-out "Rally public support ($8k)" button whose reason was only a hover
// tooltip. The desk now says it in text and says where funds come from.
const test = require("node:test"), assert = require("node:assert/strict"), path = require("path");
const { pathToFileURL } = require("node:url");
let pw = null; try { pw = require("playwright"); } catch (e) { }
const ROOT = path.join(__dirname, "..");
async function open(b) {
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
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
  await p.locator("#ng-sd").fill("80"); await p.locator("#wnext").click();
  await p.locator("#main-content").waitFor({ state: "visible" });
  return p;
}
test("a rally the player cannot afford says why and where to raise funds", { skip: pw ? false : "playwright is not installed", timeout: 120000 }, async () => {
  const b = await pw.chromium.launch();
  try {
    const p = await open(b);
    await p.evaluate(() => { const P = [{ t: "sp", k: "inf", d: 44, o: 1 }]; const bl = mkB("Road Safety Act", P, G.me, h0(), G.bid++); fileBill(bl, "SH", false); G.cash = 0; tab = "Office"; render(); });
    let t = await p.evaluate(() => document.body.innerText);
    assert.match(t, /You have \$0k; a rally needs \$8k\. Raise funds from the Elections tab\./, t.slice(t.indexOf("YOUR MOVE"), t.indexOf("YOUR MOVE") + 500));
    await p.evaluate(() => { G.cash = 20; render(); });
    t = await p.evaluate(() => document.body.innerText);
    assert.doesNotMatch(t, /a rally needs \$8k/);
  } finally { await b.close(); }
});
