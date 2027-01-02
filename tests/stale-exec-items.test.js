// CH153: a governor's open briefings stayed in the inbox after the player became President, offering buttons that
// only said "You no longer hold that office". They now expire when the level of government changes.
const test = require("node:test"), assert = require("node:assert/strict"), path = require("path");
const { pathToFileURL } = require("node:url");
let pw = null; try { pw = require("playwright"); } catch (e) { }
const ROOT = path.join(__dirname, "..");
test("state briefings expire when the player becomes President", { skip: pw ? false : "playwright is not installed", timeout: 120000 }, async () => {
  const b = await pw.chromium.launch();
  try {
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
    await p.evaluate(() => { const d = document.querySelector("details.wz-adv"); if (d) d.open = true; }); await p.locator("#ng-sd").fill("80"); await p.locator("#wnext").click();
    await p.locator("#main-content").waitFor({ state: "visible" }); await p.locator("#st-go").click();
    const r = await p.evaluate(() => {
      G.off = 1; syncSeat(); setExec("gov", G.me);
      const st = post("exec", { key: "t-state", sub: "adr", t: "State matter", body: "x", opts: [{ id: "ok", l: "Noted" }], dl: 4 });
      const gov = post("exec", { key: "t-gov", sub: "adr", l: "S", t: "State matter two", body: "x", opts: [{ id: "ok", l: "Noted" }], dl: 4 });
      const before = [st.st, gov.st];
      G.off = 2; syncSeat(); setExec("pres", G.me);
      const fed = post("exec", { key: "t-fed", sub: "adr", t: "Federal matter", body: "x", opts: [{ id: "ok", l: "Noted" }], dl: 4 });
      exStale();
      return { before, level: exLv(), after: [st.st, gov.st, fed.st], res: st.res };
    });
    assert.deepEqual(r.before, ["open", "open"]);
    assert.equal(r.level, "F");
    assert.equal(r.after[0], "expired", JSON.stringify(r)); assert.equal(r.after[1], "expired");
    assert.equal(r.after[2], "open", "the new federal item stays");
    assert.match(r.res, /no longer hold that office/);
  } finally { await b.close(); }
});
