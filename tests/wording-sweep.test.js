// Wording found by looking at every tab as a legislator, governor and president: no run-together bill titles, no "above" for equal numbers, no "Next: Next".
const test = require("node:test"), assert = require("node:assert");
const path = require("node:path"), { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");
const URL = pathToFileURL(path.join(__dirname, "..", "desktop-preview", "index.html")).href;
async function boot(p, role) {
  await p.goto(URL); await p.waitForTimeout(400);
  await p.evaluate(role => {
    newGame({ st: "OH", pt: "D", sd: 21, ix: -40, se: "comp", nm: "Dana Whitfield", age: 50, app: lkRand(21, 2), bg: "teacher", pri: ["edu", "hlt"], start: "office" });
    G.intro = 0; MN.on = 0;
    if (role === "pres") { G.off = 2; syncSeat(); setExec("pres", G.me); } else { G.off = 1; setExec("gov", G.me); }
    for (let i = 0; i < 3; i++) { tick(1); G.en = null; }
    for (const id in G.S) G.S[id].u = 4.1;
    const L = role === "pres" ? "USH" : "SH";
    for (const t of role === "pres" ? [] : ["Education Funding Act", "Clinic Access Act"]) { const b = mkB(t, [{ t: "sp", k: "edu", d: 44, o: 1 }], G.me, h0(), G.bid++); fileBill(b, L, false); b.st = "exec"; b.lvl = role === "pres" ? "F" : "S"; b.fin = b.p; b.wait = 1; }
    G.cap = 4; render();
  }, role);
  await p.waitForTimeout(300);
}
test("wording sweep", async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  try {
    await boot(p, "gov");
    await p.locator(".rail nav").getByRole("button", { name: "Executive", exact: true }).first().click(); await p.waitForTimeout(400);
    const ex = await p.evaluate(() => document.querySelector("#main-content").innerText);
    assert.doesNotMatch(ex, /Education Funding ActClinic Access Act/, "bill titles run together");
    assert.match(ex, /Education Funding Act; Clinic Access Act|Clinic Access Act; Education Funding Act/);
    await p.locator(".rail nav").getByRole("button", { name: "Office", exact: true }).first().click(); await p.waitForTimeout(400);
    const off = await p.evaluate(() => document.querySelector("#main-content").innerText);
    assert.doesNotMatch(off, /Unemployment 4\.1%, above the national 4\.1%/);
    assert.match(off, /the same as the national 4\.1%/);
    assert.equal(await p.evaluate(() => nxLabel("Next election you can enter: President, November 2032")), "You can run for President, November 2032");
    assert.equal(await p.evaluate(() => nxLabel("General election")), "General election");
  } finally { await b.close(); }
});
