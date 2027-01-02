// CH153: Sign and Veto on the signature desk both answered "Recorded." with no mark on the button and no hint of what a veto would meet.
const { advClick } = require("./_adv");
const test = require("node:test"), assert = require("node:assert/strict"), path = require("path");
const { pathToFileURL } = require("node:url");
let pw = null; try { pw = require("playwright"); } catch (e) { }
const ROOT = path.join(__dirname, "..");
test("the signature desk says what Sign and Veto will do", { skip: pw ? false : "playwright is not installed", timeout: 180000 }, async () => {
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
    let bid = null;
    for (let i = 0; i < 14 && bid == null; i++) {
      bid = await p.evaluate(() => { const x = G.bills.find(b => b.st == "exec" && b.lvl != "F"); return x ? x.id : null; });
      if (bid != null) break;
      await advClick(p); await p.waitForTimeout(300);
      for (let k = 0; k < 3; k++) { const c = p.getByRole("button", { name: /^(Continue|Close|Got it|Skip to results)/ }); if (await c.first().isVisible().catch(() => 0)) { await c.first().click().catch(() => { }); await p.waitForTimeout(100); } else break; }
    }
    assert.notEqual(bid, null, "a bill must reach the governor's desk within 14 quarters");
    const run = v => p.evaluate(([id, v]) => { const r0 = render; let m = ""; render = () => { m = msg; r0(); }; try { xSet(id, v); } finally { render = r0; } return { m, a: G.act["x" + id] }; }, [bid, v]);
    const s = await run(1); assert.equal(s.a, 1); assert.match(s.m, /You will sign/); assert.match(s.m, /becomes law when the quarter ends/);
    const v = await run(0); assert.equal(v.a, 0); assert.match(v.m, /You will veto/); assert.match(v.m, /override/);
    // the older setAct entry point (used by the Executive screens) gives the same explanation
    const w = await p.evaluate(id => { const r0 = render; let m = ""; render = () => { m = msg; r0(); }; try { setAct("x" + id, 1); } finally { render = r0; } return m; }, bid); assert.match(w, /You will sign/);
    await run(0);
    // the pressed choice is visible on the desk
    await p.evaluate(() => { tab = "Legislature"; G.foc = null; render(); });
    const marks = await p.evaluate(() => [...document.querySelectorAll(".main button")].filter(b => b.getAttribute("aria-pressed") === "true").map(b => (b.querySelector("b") || b).textContent.trim()).filter(t => /^(Sign|Veto)\b/.test(t)));
    assert.deepEqual(marks, ["Veto (chosen)"]); // the signing sheet says it in words
  } finally { await b.close(); }
});
