// Odd-year election career (Virginia) and filing-fee screens. Run: NODE_PATH=$(npm root -g) node tools/qa-odd.js
const { chromium } = require("playwright"), path = require("path"), url = "file://" + path.resolve(__dirname, "../index.html");
const out = path.resolve(__dirname, "../qa/screenshots/ui/odd"); require("fs").mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch(), errs = [], p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  p.on("pageerror", e => errs.push(e.message)); p.on("console", m => m.type() == "error" && errs.push(m.text()));
  await p.goto(url); await p.waitForTimeout(300);
  await p.evaluate(() => { newGame({ st: "VA", pt: "D", sd: "52", nm: "Marisol Quinn", ix: -20, start: "office", pri: ["edu", "hlt"] }); MN.on = 0; G.cash = 3; tab = "Elections"; render() });
  await p.waitForTimeout(300); await p.click("text=Got it").catch(() => { });
  await p.screenshot({ path: path.join(out, "va-elections.png") });
  await p.evaluate(() => { cdSel("gov"); }); await p.waitForTimeout(150); await p.screenshot({ path: path.join(out, "va-governor.png") });
  await p.evaluate(() => { cdSel("seat"); cdAsk("seat") }); await p.waitForTimeout(150); await p.screenshot({ path: path.join(out, "va-declare.png"), fullPage: true });
  await p.evaluate(() => { cdCancel(); cdAsk("none") }); await p.waitForTimeout(150); await p.screenshot({ path: path.join(out, "va-sit-out.png"), fullPage: true });
  await p.evaluate(() => { cdCancel(); for (let i = 0; i < 3; i++)tick(1); tab = "Elections"; render() }); await p.waitForTimeout(500);
  await p.screenshot({ path: path.join(out, "va-after-2027.png") });
  console.log("year after:", await p.evaluate(() => 2027 + Math.floor(G.n.q / 4) + " q" + G.n.q % 4 + " next " + NEXTY() + " off " + G.off + " fee " + (G.camp ? G.camp.fee : "-")));
  console.log("errors:", errs.length ? errs : "none"); await b.close();
})();
