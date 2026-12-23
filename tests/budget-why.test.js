// CH153: a draft budget that fails in a chamber showed only the vote count. The desk now says what pulls against it.
const test = require("node:test"), assert = require("node:assert/strict"), path = require("path");
const { pathToFileURL } = require("node:url");
let pw = null; try { pw = require("playwright"); } catch (e) { }
const ROOT = path.join(__dirname, "..");
async function game(browser, st, party, seed) {
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  p.setDefaultTimeout(10000);
  await p.goto(pathToFileURL(path.join(ROOT, "desktop-preview/index.html")).href);
  await p.locator('button[onclick="mnNew()"]').click();
  const fresh = p.locator('button[onclick="startFresh()"]');
  await p.locator('button[onclick="startFresh()"], #pfg, #ng-nm').first().waitFor({ state: "visible" });
  if (await fresh.isVisible()) { await fresh.click(); await p.locator("#pfg, #ng-nm").first().waitFor({ state: "visible" }); }
  if (await p.locator("#pfg").isVisible()) { await p.locator('#pfg button[data-g="pid"]').first().click(); await p.locator("#wnext").click(); }
  await p.locator("#ng-nm").fill("Dana Whitfield"); await p.locator("#wnext").click();
  await p.click(`[data-g="pa"][data-v="${party}"]`); await p.click("#wnext"); await p.click('[data-g="bg"][data-v="owner"]'); await p.click("#wnext");
  await p.locator('[data-g="start"][data-v="office"]').click(); await p.locator("#ng-st").selectOption(st); await p.locator("#wnext").click();
  await p.locator("#ng-sd").fill(String(seed)); await p.locator("#wnext").click();
  await p.locator("#main-content").waitFor({ state: "visible" });
  await p.evaluate(() => { G.off = 1; syncSeat(); setExec("gov", G.me); render(); });
  for (let i = 0; i < 12; i++) {
    if (await p.evaluate(() => !!(G.ex.bud && G.ex.bud.st === "draft"))) break;
    await p.click("#bar button.big"); await p.waitForTimeout(300);
    for (let k = 0; k < 3; k++) { const c = p.getByRole("button", { name: /^(Continue|Close|Got it|Skip to results)/ }); if (await c.first().isVisible().catch(() => 0)) { await c.first().click().catch(() => { }); await p.waitForTimeout(100); } else break; }
  }
  assert.ok(await p.evaluate(() => G.ex.bud && G.ex.bud.st === "draft"), "a budget must open");
  await p.evaluate(() => { XGV.open = { bud: true }; tab = "Executive"; render(); }); await p.waitForTimeout(300);
  return p;
}
test("the budget desk explains a failing chamber and stays quiet when the draft passes", { skip: pw ? false : "playwright is not installed", timeout: 240000 }, async () => {
  const b = await pw.chromium.launch();
  try {
    const hostile = await game(b, "OH", "D", 80); // both chambers held by the other party
    const h = await hostile.evaluate(() => ({ fail: Object.entries(bTally().ch).filter(([c, x]) => !x.ok).length, why: [...document.querySelectorAll(".bud-why")].map(e => e.textContent) }));
    assert.ok(h.fail >= 1); assert.ok(h.why.length >= 1 && h.why.join(" ").includes("State House") && h.why.join(" ").includes("State Senate"), "every failing chamber must be explained");
    assert.match(h.why[0], /pulling hardest against you is party loyalty/); assert.match(h.why[0], /other party/);
    const friendly = await game(b, "CA", "D", 82);
    const f = await friendly.evaluate(() => ({ fail: Object.entries(bTally().ch).filter(([c, x]) => !x.ok).length, why: document.querySelectorAll(".bud-why").length }));
    assert.equal(f.fail, 0); assert.equal(f.why, 0);
  } finally { await b.close(); }
});
