// CH153: one unfunded infrastructure step used to win almost every opposition chamber; the deficit term now charges deficit-minded members for any net increase, so the step works best when paid for.
const { advClick } = require("./_adv");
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
  await p.evaluate(() => { const d = document.querySelector("details.wz-adv"); if (d) d.open = true; }); await p.locator("#ng-sd").fill(String(seed)); await p.locator("#wnext").click();
  await p.locator("#main-content").waitFor({ state: "visible" }); await p.locator("#st-go").click();
  await p.evaluate(() => { G.off = 1; syncSeat(); setExec("gov", G.me); render(); });
  for (let i = 0; i < 12; i++) {
    if (await p.evaluate(() => !!(G.ex.bud && G.ex.bud.st === "draft"))) break;
    await advClick(p); await p.waitForTimeout(300);
    // close what the quarter opened: a second sheet can follow the first a moment later, so stop only after the page stayed clear twice
    for (let k = 0, clear = 0; k < 24 && clear < 2; k++) { const c = p.locator("[role=dialog]").getByRole("button", { name: /^(Continue|Close|Got it|Skip to results)/ }).last(); if (await c.isVisible().catch(() => 0)) { clear = 0; await c.click({ timeout: 2000 }).catch(() => { }); } else clear++; await p.waitForTimeout(150); }
  }
  assert.ok(await p.evaluate(() => G.ex.bud && G.ex.bud.st === "draft"), "a budget must open");
  await p.evaluate(() => { XGV.open = { bud: true }; tab = "Executive"; render(); }); await p.waitForTimeout(300);
  return p;
}
test("an unfunded step costs deficit-minded members votes; the same step paid for by a cut still wins", { skip: pw ? false : "playwright is not installed", timeout: 240000 }, async () => {
  const b = await pw.chromium.launch();
  try {
    const p = await game(b, "OH", "D", 83); // a seed whose real starting chambers (Ohio, both held by the other party) a paid-for step can still carry
    const r = await p.evaluate(() => {
      const B = G.ex.bud, K = BAREA, ok = () => bTally().ok;
      for (const k of K) B.req[k] = 0;
      const base = ok(); B.req.inf = 1; const unfunded = ok();
      // the term itself: a right-leaning member's deficit worry at a net increase of one step
      const m = members("SH").filter(x => !x.P && x.ideo >= 0)[0], l = bsup(m, B.req, B.l).P.find(t => t[0] === "Deficit worries")[1];
      let paid = false; for (const k of K) { if (k === "inf") continue; B.req.inf = 1; B.req[k] = -1; if (ok()) paid = true; B.req[k] = 0; }
      for (const k of K) B.req[k] = 0; bTally();
      return { base, unfunded, paid, l };
    });
    assert.equal(r.base, false); assert.equal(r.unfunded, false, "a single unfunded step must not carry the opposition chamber"); assert.equal(r.paid, true, "a paid-for step must still be able to win");
    assert.ok(Math.abs(r.l + 0.22) < 1e-9, "one unfunded step weighs 0.22 on a deficit-minded member, got " + r.l);
  } finally { await b.close(); }
});
