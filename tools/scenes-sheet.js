// Contact sheet of every procedural scene. Usage: NODE_PATH=$(npm root -g) node tools/scenes-sheet.js
const { chromium } = require("playwright"), path = require("path");
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1400, height: 1500 } });
  await p.goto("file://" + path.join(__dirname, "..", "index.html")); await p.waitForTimeout(300);
  await p.evaluate(() => { document.getElementById("app").innerHTML = '<div style="padding:20px;background:#0a0f17">' + ["office","chamber","court","hq","press","ceremony","crisis","people"].map(k => sceneH(k, k.toUpperCase(), "Scene " + k, "A short caption that sits over the art.", "", 3)).join("") + "</div>"; });
  await p.screenshot({ path: path.join(__dirname, "..", "qa", "screenshots", "m12", "after", "scenes-sheet.png"), fullPage: true }); await b.close();
})();
