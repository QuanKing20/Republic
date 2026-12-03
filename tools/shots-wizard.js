// M12 wizard screenshots + interaction checks (Playwright). Usage: NODE_PATH=$(npm root -g) node tools/shots-wizard.js [W H]
const { chromium } = require("playwright"), path = require("path"), url = "file://" + path.resolve(__dirname, "../index.html");
const W = +process.argv[2] || 1920, H = +process.argv[3] || 1080, out = path.resolve(__dirname, "../qa/screenshots/m12/after");
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: W, height: H } }), errs = [];
  p.on("pageerror", e => errs.push(e.message)); p.on("console", m => m.type() == "error" && errs.push(m.text()));
  await p.goto(url); await p.waitForTimeout(500);
  const s = n => p.screenshot({ path: path.join(out, `${n}-${W}.png`) });
  await s("menu");
  await p.click("text=New career"); await p.waitForTimeout(300); await s("wiz1-identity");
  // typing keeps focus and updates preview live
  await p.click("#ng-nm"); await p.fill("#ng-nm", ""); await p.keyboard.type("Dana Whitfield", { delay: 20 });
  const foc = await p.evaluate(() => document.activeElement.id), pn = await p.textContent(".pvn");
  console.log("focus after typing:", foc, "| preview name:", pn);
  await p.click("#wnext"); await p.waitForTimeout(200); await s("wiz2-appearance");
  await p.click('[data-g="sk"][data-v="5"]'); await p.click('[data-k="tabHair"]'); await p.click('[data-g="hair"][data-v="5"]'); await p.waitForTimeout(150);
  await p.click("text=Attire"); await p.click('[data-g="glasses"][data-v="1"]'); await s("wiz2b-attire");
  await p.click("#wnext"); await p.waitForTimeout(200); await s("wiz3-beliefs");
  await p.click("#wnext"); await p.waitForTimeout(200); await s("wiz4-background");
  await p.click("#wnext"); await p.waitForTimeout(200); await s("wiz5-constituency");
  await p.click("#wnext"); await p.waitForTimeout(200); await s("wiz6-summary");
  await p.click("#wnext"); await p.waitForTimeout(800); await s("game-office");
  console.log("errors:", errs.length ? errs : "none");
  await b.close();
})();
