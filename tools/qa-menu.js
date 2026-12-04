// Screenshots of the opening screens at several window sizes: NODE_PATH=$(npm root -g) node tools/qa-menu.js
const { chromium } = require("playwright"), path = require("path");
(async () => {
  const b = await chromium.launch(), out = path.join(__dirname, "..", "qa", "screenshots", "ui", "menu");
  for (const [w, h] of [[1600, 900], [1280, 720], [390, 800]]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 }); await p.goto("file://" + path.join(__dirname, "..", "index.html")); await p.waitForTimeout(700);
    await p.screenshot({ path: path.join(out, `main-${w}.png`) });
    await p.evaluate(() => { mnNew && mnNew() }); await p.waitForTimeout(500); await p.screenshot({ path: path.join(out, `new-${w}.png`) }); await p.close();
  }
  await b.close();
})();
