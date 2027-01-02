// CH153: "Approve as drafted" on a department's proposed rule was caught by the generic "go" handler:
const { advClick } = require("./_adv");
// the item closed with "You took it up." and the rule was never finalized.
const test = require("node:test"), assert = require("node:assert/strict"), path = require("path");
const { pathToFileURL } = require("node:url");
let pw = null; try { pw = require("playwright"); } catch (e) { }
const ROOT = path.join(__dirname, "..");
test("approving a proposed rule finalizes it", { skip: pw ? false : "playwright is not installed", timeout: 180000 }, async () => {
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
    let id = null;
    for (let i = 0; i < 12 && id == null; i++) {
      id = await p.evaluate(() => { const it = G.inbox.find(x => x.st == "open" && x.sub == "rule" && Math.abs(x.rule[1]) > .15); return it ? it.id : null; });
      if (id != null) break;
      await advClick(p); await p.waitForTimeout(300);
      for (let k = 0; k < 3; k++) { const c = p.getByRole("button", { name: /^(Continue|Close|Got it|Skip to results)/ }); if (await c.first().isVisible().catch(() => 0)) { await c.first().click().catch(() => { }); await p.waitForTimeout(100); } else break; }
    }
    assert.notEqual(id, null, "a proposed rule must reach the desk within 12 quarters");
    const r = await p.evaluate(id => { const n0 = G.ex.ord.length; G.cap = 9; inboxAct(id, G.inbox.find(x => x.id == id).opts[0].id); const it = G.inbox.find(x => x.id == id); return { n: G.ex.ord.length - n0, res: it.res, st: it.st }; }, id);
    assert.equal(r.st, "done"); assert.equal(r.n, 1, "approving must issue the rule");
    assert.match(r.res, /Rule finalized/);
  } finally { await b.close(); }
});
