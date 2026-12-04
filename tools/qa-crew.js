// QA: a citizen career with a crew, through the real interface. NODE_PATH=$(npm root -g) node tools/qa-crew.js [folder]
const { chromium } = require("playwright"), path = require("path"), fs = require("fs"), url = "file://" + path.resolve(__dirname, "../index.html");
const dir = process.argv[2] || "crew", out = path.resolve(__dirname, "../qa/screenshots/ui", dir); fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch(), errs = [], p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  p.on("pageerror", e => errs.push(e.message)); p.on("console", m => m.type() == "error" && errs.push(m.text()));
  await p.goto(url); await p.waitForTimeout(300); await p.click("text=New career"); await p.fill("#ng-nm", "Marcus Hale");
  for (let i = 0; i < 2; i++) await p.click("#wnext"); await p.click('[data-g="pa"][data-v="D"]'); await p.click("#wnext"); await p.click('[data-g="bg"]').catch(() => { }); await p.click("#wnext"); await p.waitForTimeout(200);
  await p.click('[data-g="start"][data-v="organizer"]'); await p.click("#wnext"); await p.click("#wnext"); await p.waitForTimeout(500);
  const adv = async n => { for (let i = 0; i < n; i++) { await p.evaluate(() => { G.cap = 3; oo().org = Math.max(oo().org, 9); }); await p.evaluate(() => { tick(1); render() }); } };
  await adv(1); await p.screenshot({ path: path.join(out, "1-office.png"), fullPage: true });
  await p.click('.nv[title="Stories"]'); await p.waitForTimeout(300); await p.screenshot({ path: path.join(out, "2-stories.png"), fullPage: true });
  await adv(5); await p.evaluate(() => { tab = "Office"; render() }); await p.screenshot({ path: path.join(out, "3-office-later.png"), fullPage: true });
  await p.evaluate(() => { G.cap = 4; const o = sxOpen().find(x => x.k == "out"); if (o) sxDo(o.id, "proj"); tab = "Stories"; render() });
  await p.screenshot({ path: path.join(out, "4-event.png"), fullPage: true });
  console.log("errors:", errs.length ? errs : "none"); await b.close();
})();
