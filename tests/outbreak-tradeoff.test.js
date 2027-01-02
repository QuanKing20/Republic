// CH153: in an outbreak the mandates option had the lowest economic cost as well as the lowest spread, because the job-cost multiplier was inverted; the text says a mandate "costs jobs".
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
  await advClick(p); await p.waitForTimeout(400);
  for (let k = 0; k < 3; k++) { const c = p.getByRole("button", { name: /^(Continue|Close|Got it|Skip to results)/ }); if (await c.first().isVisible().catch(() => 0)) { await c.first().click().catch(() => { }); await p.waitForTimeout(100); } else break; }
  return p;
}
test("mandates are not free: their economic shock is close to the funded response, and doing little is worst", { skip: pw ? false : "playwright is not installed", timeout: 240000 }, async () => {
  const b = await pw.chromium.launch();
  try {
    const p = await game(b, "OH", "D", 80);
    // force a state outbreak of known severity using the real generator
    const has = await p.evaluate(() => { const seq = [0.001, 0.9, 0.5]; let i = 0; const old = rnd; rnd = () => (i < seq.length ? seq[i++] : old()); try { exOutbreak(); } finally { rnd = old; } return !!G.inbox.find(x => x.sub === "out" && x.st === "open"); });
    assert.ok(has, "the outbreak decision must reach the desk");
    const txt = await p.evaluate(() => saveText());
    const after = {};
    for (const oid of ["man", "fund", "min"]) {
      await p.evaluate(t => { loadText(t); G.cap = 6; }, txt);
      await p.evaluate(oid => { const it = G.inbox.find(x => x.sub === "out" && x.st === "open"), r0 = render; render = () => { }; try { inboxAct(it.id, oid); } finally { render = r0; } }, oid);
      for (let i = 0; i < 2; i++) { await advClick(p); await p.waitForTimeout(300); for (let k = 0; k < 3; k++) { const c = p.getByRole("button", { name: /^(Continue|Close|Got it|Skip to results)/ }); if (await c.first().isVisible().catch(() => 0)) { await c.first().click().catch(() => { }); await p.waitForTimeout(100); } else break; } }
      after[oid] = await p.evaluate(() => G.S[G.home].sh);
    }
    assert.ok(after.man / after.fund > 0.8, "mandates must not cut the shock to well under the funded response: " + JSON.stringify(after));
    assert.ok(after.min > after.man && after.min > after.fund, "a minimal response must be the worst: " + JSON.stringify(after));
  } finally { await b.close(); }
});
