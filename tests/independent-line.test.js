// CH153: a defeated primary candidate who petitions onto the ballot as an independent used to overwrite
const { advClick } = require("./_adv");
// another independent already on the ballot without a word. The offer now names the person who holds the
// line, and accepting records that they stepped aside.
const test = require("node:test"), assert = require("node:assert/strict"), path = require("path");
const { pathToFileURL } = require("node:url");
let pw = null; try { pw = require("playwright"); } catch (e) { }
const ROOT = path.join(__dirname, "..");
test("petitioning as an independent names and records the candidate who steps aside", { skip: pw ? false : "playwright is not installed", timeout: 240000 }, async () => {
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
    await p.click('[data-g="pa"][data-v="R"]'); await p.click("#wnext"); await p.click('[data-g="bg"][data-v="owner"]'); await p.click("#wnext");
    await p.locator('[data-g="start"][data-v="office"]').click(); await p.locator("#ng-st").selectOption("NY"); await p.locator("#wnext").click();
    await p.evaluate(() => { const d = document.querySelector("details.wz-adv"); if (d) d.open = true; }); await p.locator("#ng-sd").fill("80"); await p.locator("#wnext").click();
    await p.locator("#main-content").waitFor({ state: "visible" }); await p.locator("#st-go").click();
    const step = async () => { await advClick(p); await p.waitForTimeout(250); for (let k = 0; k < 3; k++) { const c = p.getByRole("button", { name: /^(Continue|Close|Got it|Skip to results|Next report)/ }); if (await c.first().isVisible().catch(() => 0)) { await c.first().click().catch(() => { }); await p.waitForTimeout(80); } else break; } };
    for (let i = 0; i < 3; i++) await step();
    const r = await p.evaluate(() => {
      const r0 = render; render = () => { };
      try {
        fund(); fund(); fund(); G.cap = 9; cdAsk("ush"); cdFile("ush"); G.cash += 150;
        const C = G.camp, me = G.me;
        const npc = Object.assign(freshFor(C.ch, 0, "R"), { p: "I", ideo: 0, amb: .5, yrs: 1, q: .3 });
        C.ind = regCand(C, npc); C.indN = "Forward Alliance"; cs(C, npc);
        hopefuls("ush", "R", 6, true).filter(x => x !== me && !C.hop.R.includes(x)).slice(0, 3).forEach(x => { C.hop.R.push(x); cs(C, x).nid = 95; cs(C, x).fav = 60; });
        me.fav = -60; me.nid = 0;
        return { npc: npc.nm, hop: C.hop.R.length };
      } finally { render = r0; }
    });
    assert.ok(r.hop >= 3, "a multi-candidate primary was set up");
    let it = null;
    for (let i = 0; i < 4 && !it; i++) { await step(); it = await p.evaluate(() => { const x = G.inbox.find(y => y.sub == "ind" && y.st == "open"); return x ? { id: x.id, body: x.body } : null; }); }
    assert.ok(it, "the independent-run offer appears after losing the primary");
    assert.ok(it.body.includes(r.npc) && /steps aside/.test(it.body), "the offer says who holds the independent line: " + it.body);
    const after = await p.evaluate(({ id }) => { inboxAct(id, "yes"); const C = G.camp, x = pool()[ (C.log.map(l => l.t).find(t => /steps aside/.test(t)) ? 0 : 0) ]; return { ind: C.ind === G.me, log: C.log.map(l => l.t), out: C.out }; }, it);
    assert.ok(after.ind && after.out == null, "the player holds the independent line");
    assert.ok(after.log.some(t => t.includes(r.npc) && /steps aside/.test(t)), "the displaced candidate is recorded in the campaign log: " + JSON.stringify(after.log.slice(0, 3)));
    const how = await p.evaluate((nm) => { const m = Object.values(pool()).find(x => x.nm == nm); return m && m.out ? m.out.how : null; }, r.npc);
    assert.equal(how, "retired", "the displaced candidate no longer counts as a live candidate");
  } finally { await b.close(); }
});
