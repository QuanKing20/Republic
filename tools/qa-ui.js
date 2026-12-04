// UI/UX QA: screenshots of every main screen. Usage: NODE_PATH=$(npm root -g) node tools/qa-ui.js <folder> [width]
const { chromium } = require("playwright"), path = require("path"), fs = require("fs"), url = "file://" + path.resolve(__dirname, "../index.html");
const dir = process.argv[2] || "before", W = +process.argv[3] || 1440, out = path.resolve(__dirname, "../qa/screenshots/ui", dir); fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch(), errs = [], p = await b.newPage({ viewport: { width: W, height: 900 } });
  p.on("pageerror", e => errs.push(e.message)); p.on("console", m => m.type() == "error" && errs.push(m.text()));
  const shot = async n => p.screenshot({ path: path.join(out, `${W}-${n}.png`), fullPage: true });
  await p.goto(url); await p.waitForTimeout(400); await shot("menu");
  await p.click("text=New career"); await p.waitForTimeout(200); await shot("wiz1"); await p.fill("#ng-nm", "Elena Park");
  for (let i = 0; i < 2; i++) { await p.click("#wnext"); await p.waitForTimeout(150); await shot("wiz" + (i + 2)); }
  await p.click('[data-g="pa"][data-v="D"]'); await p.click("#wnext"); await shot("wiz4"); await p.click('[data-g="bg"]').catch(() => { });
  for (let i = 0; i < 3; i++) { await p.click("#wnext").catch(() => { }); await p.waitForTimeout(150); await shot("wiz" + (i + 5)); }
  await p.waitForTimeout(500); await shot("start");
  await p.click("text=Got it").catch(() => { }); await shot("office");
  const tabs = (await p.$$eval(".nv", e => e.map(x => x.getAttribute("title") || x.innerText))).filter(Boolean);
  console.log("tabs:", tabs.join(" | "));
  for (const t of tabs) { if (/menu|save|settings|how|help/i.test(t)) continue; await p.click(`.nv[title="${t}"]`).catch(() => { }); await p.waitForTimeout(250); await shot(t.replace(/\W+/g, "_")); }
  console.log("errors:", errs.length ? errs : "none"); await b.close();
})();
