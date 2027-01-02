// CH153: a legislator whose own seat was on the same ballot and who lost the race for another office was told "You keep
const { advClick } = require("./_adv");
// your current office" while the same night removed them from it.
const test = require("node:test"), assert = require("node:assert/strict"), path = require("path");
const { pathToFileURL } = require("node:url");
let pw = null; try { pw = require("playwright"); } catch (e) { }
const ROOT = path.join(__dirname, "..");
async function open(b) {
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
  return p;
}
test("losing a race for another office while your own seat is on the ballot says you are out of office", { skip: pw ? false : "playwright is not installed", timeout: 240000 }, async () => {
  const b = await pw.chromium.launch();
  try {
    const p = await open(b);
    const step0 = async () => { await advClick(p, { timeout: 3000 }).catch(() => { }); await p.waitForTimeout(250); for (let k = 0; k < 4; k++) { const c = p.getByRole("button", { name: /^(Continue|Close|Got it|Skip to results|Skip|Done|Finish|Next report|Acknowledge)/ }); if (await c.first().isVisible().catch(() => 0)) await c.first().click().catch(() => { }); else break; } };
    await step0(); await step0();
    await p.evaluate(() => { G.me.age0 = 40; G.cap = 9; for (let i = 0; i < 6; i++) fund(); G.me.pet = { ush: 999 }; /* Ohio asks a first-time U.S. House candidate for 50 signatures and a small fee (ORC 3513.05, 3513.10); the game keeps the signatures */ cdAsk("ush"); cdFile("ush"); G.me.fav = 60; G.me.nid = 90; G.me.dl = -45; if (G.me.dst) G.me.dst.dl = -45; if (G.camp) { G.camp.dl = -45; G.camp.hop.D = [G.me]; } /* no rival in the primary: this test is about losing in November */ });
    const filed = await p.evaluate(() => JSON.stringify({ run: G.run, camp: G.camp && G.camp.k, off: G.off, q: G.n.q, msg: typeof msg === "string" ? msg : "" }));
    let r = null;
    const grab = async () => { if (!r) r = await p.evaluate(() => G.en && G.en.k === "ush" && G.en.cons ? { cons: G.en.cons, off: G.off } : null); };
    const step = async () => { await advClick(p, { timeout: 3000 }).catch(() => { }); await grab(); await p.waitForTimeout(250); for (let k = 0; k < 4 && !r; k++) { const c = p.getByRole("button", { name: /^(Continue|Close|Got it|Skip to results|Skip|Done|Finish|Next report|Acknowledge)/ }); if (await c.first().isVisible().catch(() => 0)) await c.first().click().catch(() => { }); else break; await grab(); } };
    for (let i = 0; i < 14 && !r; i++) await step();
    assert.ok(r, "the House night was reached; filed " + filed + "; " + await p.evaluate(() => JSON.stringify({ run: G.run, off: G.off, q: G.n.q, en: G.en && { k: G.en.k, yr: G.en.yr, cons: G.en.cons }, camp: G.camp && G.camp.k })));
    assert.ok(r.off < 0, "the seat ended with the election: " + r.off);
    assert.doesNotMatch(r.cons, /keep your current office/, r.cons);
    assert.match(r.cons, /^You lost\. Your record, relationships and name recognition carry into your next campaign/, r.cons);
  } finally { await b.close(); }
});
