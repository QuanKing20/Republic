// CH153: a signed order stayed on the desk with a Sign button, and signing again stacked another copy of the same order and law.
const { advClick } = require("./_adv");
const test = require("node:test"), assert = require("node:assert/strict"), path = require("path");
const { pathToFileURL } = require("node:url");
let pw = null; try { pw = require("playwright"); } catch (e) { }
const ROOT = path.join(__dirname, "..");
test("a signed order is not signable again until revoked", { skip: pw ? false : "playwright is not installed", timeout: 120000 }, async () => {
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
    await p.evaluate(() => { G.off = 1; syncSeat(); setExec("gov", G.me); G.cap = 9; render(); });
    await advClick(p); await p.waitForTimeout(500); await p.evaluate(() => { if (typeof qrClose === "function") qrClose(); }); await p.waitForTimeout(200); // the quarter report opens over the page and would swallow the click
    await p.evaluate(() => { tab = "Office"; render(); if (dkQueue(officeWork()).some(x => x.k === "xo")) dkSel("xo"); /* the card that holds the orders: an emergency may be open first */ }); await p.waitForTimeout(300);
    const count = () => p.evaluate(() => ({ ords: G.ex.ord.filter(o => o.st == "active").length, laws: (G.S[G.home].laws || []).length, sign: [...document.querySelectorAll(".main button")].filter(b => /^Sign/.test(b.textContent.trim())).map(b => b.getAttribute("aria-label")) }));
    const before = await count();
    assert.ok(before.sign.length >= 1, "the desk must offer an order to sign");
    await p.getByRole("button", { name: /^Sign/ }).first().click(); await p.waitForTimeout(400);
    const one = await count();
    assert.equal(one.ords, before.ords + 1); assert.equal(one.laws, before.laws + 1);
    // another order may take the free place (officeOrdersH offers two at a time), but never the one just signed
    assert.ok(before.sign[0] && before.sign.every(x => /^Sign: ./.test(x)), JSON.stringify(before.sign));
    assert.ok(!one.sign.includes(before.sign[0]), "the signed order must leave the Sign list: " + JSON.stringify(one.sign));
    // the central guard: a second signature is refused with a reason and changes nothing
    const r = await p.evaluate(() => { G.cap = 9; const n0 = G.ex.ord.length, r0 = render; let m = ""; render = () => { m = msg; }; try { xOrder("permit", null); } finally { render = r0; } return { n: G.ex.ord.length - n0, msg: m }; });
    assert.equal(r.n, 0); assert.match(r.msg, /already in force/);
    assert.equal((await count()).laws, one.laws);
  } finally { await b.close(); }
});
