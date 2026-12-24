// Wording found by looking at every tab as a legislator, governor and president:
// no "above" for equal numbers, no "Next: Next", no run-together bill titles (the last needs a browser and is skipped without Playwright).
const test = require("node:test"), assert = require("node:assert");
const path = require("node:path"), { pathToFileURL } = require("node:url");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();

test("equal unemployment is not 'above the national'; the bar label drops the doubled 'Next'", () => {
  const g = load();
  g.run(`newGame({st:"OH",pt:"D",sd:21,nm:"QA",start:"office",age:50});G.intro=0;MN.on=0;G.off=1;setExec("gov",G.me);for(const id in G.S)G.S[id].u=4.1;`);
  const h = g.run("distH()");
  assert.doesNotMatch(h, /above the national 4\.1%/);
  assert.match(h, /the same as the national 4\.1%/);
  assert.equal(g.run(`nxLabel("Next election you can enter: President, November 2032")`), "You can run for President, November 2032");
  assert.equal(g.run(`nxLabel("General election")`), "General election");
});

let pw = null; try { pw = require("playwright"); } catch (e) { }
test("the executive record separates bills awaiting signature", { skip: pw ? false : "playwright is not installed" }, async () => {
  const URL = pathToFileURL(path.join(__dirname, "..", "desktop-preview", "index.html")).href;
  const b = await pw.chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  try {
    await p.goto(URL); await p.waitForTimeout(400);
    await p.evaluate(() => {
      newGame({ st: "OH", pt: "D", sd: 21, ix: -40, se: "comp", nm: "Dana Whitfield", age: 50, app: lkRand(21, 2), bg: "teacher", pri: ["edu", "hlt"], start: "office" });
      G.intro = 0; MN.on = 0; G.off = 1; setExec("gov", G.me);
      for (let i = 0; i < 3; i++) { tick(1); G.en = null; }
      for (const t of ["Education Funding Act", "Clinic Access Act"]) { const bl = mkB(t, [{ t: "sp", k: "edu", d: 44, o: 1 }], G.me, h0(), G.bid++); fileBill(bl, "SH", false); bl.st = "exec"; bl.lvl = "S"; bl.fin = bl.p; bl.wait = 1; }
      G.cap = 4; render();
    });
    await p.locator(".rail nav").getByRole("button", { name: "Executive", exact: true }).first().click(); await p.waitForTimeout(400);
    const ex = await p.evaluate(() => document.querySelector("#main-content").innerText);
    assert.doesNotMatch(ex, /Education Funding ActClinic Access Act|Clinic Access ActEducation Funding Act/, "bill titles run together");
    assert.match(ex, /Education Funding Act; Clinic Access Act|Clinic Access Act; Education Funding Act/);
  } finally { await b.close(); }
});
