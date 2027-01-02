// CH153: the inbox item for a Supreme Court vacancy named three nominees with no hint of how the
// confirming chamber would vote, while the Executive desk showed it. Each option now carries the outlook.
// (Run in a confirmation state, New Jersey: Ohio appoints without a confirmation vote, so it shows no outlook by design.)
const test = require("node:test"), assert = require("node:assert/strict"), path = require("path");
const { pathToFileURL } = require("node:url");
let pw = null; try { pw = require("playwright"); } catch (e) { }
const ROOT = path.join(__dirname, "..");
test("a court vacancy item shows the confirmation outlook of every nominee", { skip: pw ? false : "playwright is not installed", timeout: 180000 }, async () => {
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
    await p.locator('[data-g="start"][data-v="office"]').click(); await p.locator("#ng-st").selectOption("NJ"); await p.locator("#wnext").click();
    await p.evaluate(() => { const d = document.querySelector("details.wz-adv"); if (d) d.open = true; }); await p.locator("#ng-sd").fill("80"); await p.locator("#wnext").click();
    await p.locator("#main-content").waitFor({ state: "visible" }); await p.locator("#st-go").click();
    const r = await p.evaluate(() => {
      G.off = 1; syncSeat(); setExec("gov", G.me);
      const r0 = render; render = () => { };
      try { ctNom("S", { i: 0, q: G.n.q }); } finally { render = r0; }
      const it = G.inbox.find(x => x.sub == "nom" && x.st == "open" && /Supreme/.test(x.t));
      const n = G.ex.nom.find(x => x.id === it.nid);
      return { opts: it.opts.map(o => o.l), proj: n.proj.map(o => [o.y, o.n, o.ok]), names: n.cands.map(m => m.nm) };
    });
    assert.equal(r.opts.length, 4);
    for (let i = 0; i < 3; i++) {
      const [y, nn, ok] = r.proj[i];
      assert.ok(r.opts[i].startsWith("Nominate " + r.names[i]), r.opts[i]);
      assert.ok(r.opts[i].includes(`outlook ${y}–${nn}, ${ok ? "likely confirmed" : "likely rejected"}`), "option shows the projection: " + r.opts[i]);
    }
    assert.ok(r.opts[3].includes("staff"), "the staff-pick option stays");
  } finally { await b.close(); }
});
