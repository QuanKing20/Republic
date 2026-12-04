// UI QA part 2: Poll Watch, People meters, tooltips at the top of the page, narrow widths. Usage: NODE_PATH=$(npm root -g) node tools/qa-ui2.js <folder>
const { chromium } = require("playwright"), path = require("path"), fs = require("fs"), url = "file://" + path.resolve(__dirname, "../index.html");
const dir = process.argv[2] || "after", out = path.resolve(__dirname, "../qa/screenshots/ui", dir); fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch(), errs = [], p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  p.on("pageerror", e => errs.push(e.message)); p.on("console", m => m.type() == "error" && errs.push(m.text()));
  await p.goto(url); await p.waitForTimeout(300); await p.click("text=New career"); await p.fill("#ng-nm", "Elena Park");
  for (let i = 0; i < 2; i++) await p.click("#wnext"); await p.click('[data-g="pa"][data-v="D"]'); await p.click("#wnext"); await p.click('[data-g="bg"]').catch(() => { }); for (let i = 0; i < 3; i++) await p.click("#wnext"); await p.waitForTimeout(400);
  await p.evaluate(() => { for (let i = 0; i < 6; i++) tick(1); render(); });
  // tooltips: hover the top-bar chips and check that the tooltip box lies fully inside the viewport
  const chips = await p.$$(".chip"); const bad = [];
  for (const c of chips) { await c.hover(); await p.waitForTimeout(220); const r = await p.evaluate(() => { const t = document.getElementById("tip"), r = t.getBoundingClientRect(); return { on: t.classList.contains("on"), x: r.x, y: r.y, w: r.width, h: r.height, vw: innerWidth, vh: innerHeight, txt: t.textContent.slice(0, 40) }; }); if (!r.on || r.x < 0 || r.y < 0 || r.x + r.w > r.vw || r.y + r.h > r.vh) bad.push(r); }
  console.log("chip tooltips:", chips.length, "bad:", JSON.stringify(bad));
  await p.screenshot({ path: path.join(out, "tooltip-chip.png"), clip: { x: 600, y: 0, width: 840, height: 220 } });
  await p.click('.nv[title="People"]'); await p.waitForTimeout(250); const rb = await p.$(".rb2"); await rb.hover(); await p.waitForTimeout(200); await p.screenshot({ path: path.join(out, "people.png"), clip: { x: 200, y: 60, width: 1240, height: 560 } });
  await p.click('.nv[title="Press"]'); await p.waitForTimeout(200); await p.click("text=Poll Watch"); await p.waitForTimeout(250); await p.screenshot({ path: path.join(out, "pollwatch.png"), fullPage: true });
  for (const w of [900, 420]) { await p.setViewportSize({ width: w, height: 860 }); await p.waitForTimeout(250); await p.screenshot({ path: path.join(out, `pollwatch-${w}.png`), fullPage: true }); const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); console.log("overflow at", w, o); }
  console.log("errors:", errs.length ? errs : "none"); await b.close();
})();
