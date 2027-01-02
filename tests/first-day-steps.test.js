// CH153: the first-day briefing told a new player to answer an inbox that was empty and its steps were plain text; the rail
// digits (keyboard shortcuts) read like unread counts; nothing explained the top bar. Steps are now honest buttons.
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
test("the first-day briefing only asks for the inbox when something waits, steps are buttons, shortcuts are not counts", { skip: pw ? false : "playwright is not installed", timeout: 120000 }, async () => {
  const b = await pw.chromium.launch();
  try {
    const p = await open(b);
    const txt = () => p.evaluate(() => document.body.innerText);
    let t = await txt();
    assert.match(t, /Meet your (speaker|leader|majority leader|minority leader|president)/i, t.slice(t.indexOf("FIRST DAY"), t.indexOf("FIRST DAY") + 900));
    assert.doesNotMatch(t, /Answer your inbox/);
    assert.doesNotMatch(t, /Along the top: the schedule is how many actions/, "the long explanation is folded away on the first screen");
    assert.match(t, /How the office works/);
    await p.evaluate(() => { document.querySelector(".fd-more").open = true; });
    t = await txt();
    assert.match(t, /Along the top: the schedule is how many actions/, "opening the fold shows it");
    await p.evaluate(() => { post("con", { t: "A letter", body: "x", opts: [{ id: "ok", l: "Noted" }] }); render(); });
    t = await txt();
    assert.match(t, /Answer your inbox\s+1 matter is waiting for you/, t.slice(t.indexOf("FIRST DAY"), t.indexOf("FIRST DAY") + 900));
    // a step button works
    await p.getByRole("button", { name: "Open the Drafting desk" }).click();
    assert.equal(await p.evaluate(() => tab), "Draft");
    // a menu item shows its shortcut only while the pointer is on it (a column of digits read as counts)
    const op = () => p.evaluate(() => { const e = [...document.querySelectorAll(".rail .nv")].find(x => x.getAttribute("data-key") === "8"); return +getComputedStyle(e, "::after").opacity; });
    await p.mouse.move(700, 400);
    assert.equal(await op(), 0, "shortcut hidden while the rail is not hovered");
    await p.hover(".rail .nv >> nth=3"); await p.waitForTimeout(300); assert.equal(await op(), 0, "the other items keep theirs hidden");
    await p.hover('.rail .nv[data-key="8"]'); await p.waitForTimeout(300);
    assert.ok(await op() > 0.5, "shortcut shown on the item under the pointer");
    assert.match(await p.evaluate(() => document.querySelector('.rail .nv[data-key="8"]').title), /keyboard shortcut: press 8/);
  } finally { await b.close(); }
});
