// CH153: when a legislative election hands a chamber to the other party, the news and the player's election-night
// summary said nothing about it: the player found out from a bill that would not move. Now both say so.
const test = require("node:test"), assert = require("node:assert/strict"), path = require("path");
const { pathToFileURL } = require("node:url");
let pw = null; try { pw = require("playwright"); } catch (e) { }
const ROOT = path.join(__dirname, "..");
async function run(b, st, seed, mood) {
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
  await p.locator('[data-g="start"][data-v="office"]').click(); await p.locator("#ng-st").selectOption(st); await p.locator("#wnext").click();
  await p.locator("#ng-sd").fill(String(seed)); await p.locator("#wnext").click();
  await p.locator("#main-content").waitFor({ state: "visible" });
  const step = async () => { await p.click("#bar button.big"); await p.waitForTimeout(250); for (let k = 0; k < 4; k++) { const c = p.getByRole("button", { name: /^(Continue|Close|Got it|Skip to results|Next report)/ }); if (await c.first().isVisible().catch(() => 0)) { await c.first().click().catch(() => { }); await p.waitForTimeout(80); } else break; } };
  for (let i = 0; i < 4; i++) await step();
  const before = await p.evaluate((mood) => { G.me.dl = 30; if (G.me.dst) G.me.dst.dl = 30; if (G.camp) G.camp.dl = 30; const h = G.S[G.home]; h.mood = mood; G.n.mood = mood; return G.ld.SH.maj; }, mood);
  for (let i = 0; i < 3; i++) await step();
  return await p.evaluate((before) => ({ before, after: G.ld.SH.maj, held: G.off >= 0, cons: G.en && G.en.cons || "", news: G.news.map(n => n.h) }), before);
}
test("a chamber that changes hands is announced and explained to the player", { skip: pw ? false : "playwright is not installed", timeout: 240000 }, async () => {
  const b = await pw.chromium.launch();
  try {
    const r = await run(b, "MI", 81, 1);
    assert.equal(r.before, "D"); assert.equal(r.after, "R"); assert.ok(r.held, "the player kept the seat");
    assert.ok(r.news.includes("Republicans take control of the State House"), "news: " + r.news.slice(0, 8).join(" | "));
    assert.match(r.cons, /The State House has changed hands: Republicans now hold the majority under .+, so your bills move only if their leader schedules them/);
    const c = await run(b, "OH", 80, -1); // the majority does not change
    assert.equal(c.before, c.after);
    assert.ok(!c.news.some(t => /take control of the/.test(t)) && !/changed hands/.test(c.cons), "no swing, no announcement");
  } finally { await b.close(); }
});
