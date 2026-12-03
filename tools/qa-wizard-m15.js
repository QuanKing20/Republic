// M15 character-creation playtest: presentation presets, name suggestions, rapid/odd interaction.
// Run: NODE_PATH=$(npm root -g) node tools/qa-wizard-m15.js
const { chromium } = require("playwright"), path = require("path"), url = "file://" + path.resolve(__dirname, "../index.html");
const out = path.resolve(__dirname, "../qa/screenshots/m15"); require("fs").mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1400, height: 900 } }), errs = [];
  p.on("pageerror", e => errs.push(e.message)); p.on("console", m => m.type() == "error" && errs.push(m.text()));
  await p.goto(url); await p.waitForTimeout(400);
  await p.click("text=New career"); await p.waitForTimeout(300);
  await p.screenshot({ path: path.join(out, "wiz1-identity.png") });
  console.log("presentation chips on step 1:", (await p.$$('[data-g="g"]')).length);
  for (const v of [0, 2, 1, 0, 2, 1]) {
    await p.click(`[data-g="g"][data-v="${v}"]`); await p.click("text=/Suggest/i"); await p.waitForTimeout(60);
    console.log("presentation", v, "->", await p.inputValue("#ng-nm"));
    await p.screenshot({ path: path.join(out, "wiz1-presentation-" + v + ".png") });
  }
  await p.click("#wnext"); await p.waitForTimeout(250);
  await p.click('[data-g="sk"][data-v="3"]'); await p.waitForTimeout(80);
  console.log("presentation after feature edit:", await p.evaluate(() => NG.app.g), "skin:", await p.evaluate(() => NG.app.sk));
  await p.screenshot({ path: path.join(out, "wiz2-appearance.png") });
  console.log("errors:", errs.length ? errs : "none");
  await b.close();
})();
