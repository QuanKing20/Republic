// CH153: the national race marks down a President with little public service, but nothing told the player before filing.
// The Elections tab now says so.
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
test("the Elections tab tells the player what low experience costs before filing", { skip: pw ? false : "playwright is not installed", timeout: 120000 }, async () => {
  const b = await pw.chromium.launch();
  try {
    const p = await open(b);
    const r = await p.evaluate(() => {
      G.yrs = 1; const one = expLine(); G.yrs = 2; const two = expLine(); G.yrs = 8; const eight = expLine(); G.yrs = 14; const fourteen = expLine();
      return { one, two, eight, fourteen };
    });
    assert.match(r.one, /^Experience: after 1 year of public service, voters mark you down 3\.7 points in the national race; the penalty ends at about 13 years\.$/);
    assert.match(r.two, /after 2 years .* 3\.4 points/); assert.match(r.eight, /after 8 years .* 1\.6 points/);
    assert.match(r.fourteen, /with 14 years of public service, voters no longer mark you down and it adds 0\.2 points/);
    await p.evaluate(() => { G.me.age0 = 50; for (let i = 0; i < 12; i++) fund(); G.cap = 9; cdAsk("pres"); cdFile("pres"); globalThis.__m = msg + "|" + (G.camp && G.camp.k) + "|" + G.cash; G.yrs = 0.5; tab = "Elections"; render(); });
    await p.waitForFunction(() => /Experience: after/.test(document.body.innerText), null, { timeout: 5000 }).catch(() => {});
    const txt2 = await p.evaluate(() => document.body.innerText);
    const txt = txt2; assert.ok(await p.evaluate(() => !!(G.camp && G.camp.k == "pres")), "filing failed: " + await p.evaluate(() => globalThis.__m)); assert.match(txt, /Experience: after 0 years of public service, voters mark you down 3\.9 points/, txt.slice(txt.indexOf("National race"), txt.indexOf("National race") + 600));
  } finally { await b.close(); }
});
