// QA: start a career as a private citizen through the real wizard and look at the desk. NODE_PATH=$(npm root -g) node tools/qa-citizen.js <folder> [start=citizen]
const { chromium } = require("playwright"), path = require("path"), fs = require("fs"), url = "file://" + path.resolve(__dirname, "../index.html");
const dir = process.argv[2] || "citizen", start = process.argv[3] || "citizen", out = path.resolve(__dirname, "../qa/screenshots/ui", dir); fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch(), errs = [], p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  p.on("pageerror", e => errs.push(e.message)); p.on("console", m => m.type() == "error" && errs.push(m.text()));
  await p.goto(url); await p.waitForTimeout(300); await p.click("text=New career"); await p.fill("#ng-nm", "Marcus Hale");
  for (let i = 0; i < 2; i++) await p.click("#wnext"); await p.click('[data-g="pa"][data-v="D"]'); await p.click("#wnext"); await p.click('[data-g="bg"]').catch(() => { }); await p.click("#wnext"); await p.waitForTimeout(200);
  await p.click(`[data-g="start"][data-v="${start}"]`); await p.waitForTimeout(200); await p.screenshot({ path: path.join(out, "wizard-start.png"), fullPage: true });
  await p.click("#wnext"); await p.waitForTimeout(200); await p.screenshot({ path: path.join(out, "wizard-summary.png") }); await p.click("#wnext"); await p.waitForTimeout(500);
  await p.screenshot({ path: path.join(out, "office.png"), fullPage: true });
  for (const t of ["Stories", "Elections", "People", "History"]) { await p.click(`.nv[title="${t}"]`); await p.waitForTimeout(250); await p.screenshot({ path: path.join(out, t + ".png"), fullPage: true }); }
  console.log("errors:", errs.length ? errs : "none"); await b.close();
})();
