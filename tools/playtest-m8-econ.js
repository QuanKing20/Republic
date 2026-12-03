// Milestone 8 graphical check of the economy interfaces: Economy tab (nation / state / federal budget), bill-impact panel, Nation map metrics.
// Usage: NODE_PATH=$(npm root -g) node tools/playtest-m8-econ.js [seed] [state]
const { chromium } = require("playwright"), path = require("path"), fs = require("fs");
const out = path.join(__dirname, "..", "qa", "screenshots", "m8"); fs.mkdirSync(out, { recursive: true });
const url = "file://" + path.join(__dirname, "..", "index.html"), errs = [];
const SEED = process.argv[2] || "7", ST = process.argv[3] || "OH";
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  p.on("pageerror", e => errs.push(e.message)); p.on("console", m => { if (m.type() == "error") errs.push("console: " + m.text()); });
  let n = 0; const shot = async (name, full) => { n++; await p.screenshot({ path: path.join(out, String(n).padStart(2, "0") + "-" + name + ".png"), fullPage: !!full }); };
  const tab = async t => { await p.evaluate(t => { PRO = null; tab = t; render(); }, t); await p.waitForTimeout(200); };
  await p.goto(url); await p.waitForTimeout(300);
  await p.click(`.usmap path[data-id="${ST}"]`); await p.fill('input[maxlength="30"]', "Dana Whitfield"); await p.click("text=Democrat"); await p.fill("#sd", SEED).catch(() => { });
  await p.click("text=Begin your career"); await p.waitForTimeout(500);
  await p.click("button:has-text('Education')"); await p.click("button:has-text('Healthcare')"); await p.click("button:has-text('Infrastructure')"); await p.click("text=Got it");
  for (let i = 0; i < 24; i++) { await p.evaluate(() => { tick(1); }); }
  await p.evaluate(() => { try { enSkip(); } catch (e) { } try { enClose(); } catch (e) { } render(); });
  for (let k = 0; k < 0; k++) { const b2 = p.locator('text=Skip to results'); if (await b2.count()) { await b2.first().click(); await p.waitForTimeout(250); } const c2 = p.locator('button:has-text("Continue"), button:has-text("Close"), button:has-text("Done")'); if (await c2.count()) { await c2.first().click({ timeout: 1000 }).catch(() => { }); await p.waitForTimeout(250); } }
  await tab("Economy"); await shot("economy-nation", true);
  await p.evaluate(() => { ESUB = 'st'; render(); }); await p.waitForTimeout(150); await shot("economy-state", true);
  await p.evaluate(() => { ESUB = 'fed'; render(); }); await p.waitForTimeout(150); await shot("economy-federal", true);
  // a federal tariff bill and a state tax bill in the analysis panel
  await tab("Draft");
  await p.fill("textarea", "Raise income tax by 1 point on incomes over $200,000. Pay $1,500 a year to households earning under $30,000.");
  await p.evaluate(() => an()); await p.waitForTimeout(500); await shot("bill-impact", true);
  await tab("State"); await p.selectOption("select", "hd").catch(() => { }); await p.waitForTimeout(200); await shot("map-hardship");
  console.log("page errors:", errs.length ? errs.join(" | ") : "none"); await b.close();
})();
