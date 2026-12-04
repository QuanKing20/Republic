// QA: the drafting desk as a member and as a citizen, fresh and stale analysis, final check. NODE_PATH=$(npm root -g) node tools/qa-draft.js [folder]
const { chromium } = require("playwright"), path = require("path"), fs = require("fs"), url = "file://" + path.resolve(__dirname, "../index.html");
const out = path.resolve(__dirname, "../qa/screenshots/ui", process.argv[2] || "draft"); fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch(), errs = [], p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  p.on("pageerror", e => errs.push(e.message)); p.on("console", m => m.type() == "error" && errs.push(m.text()));
  await p.goto(url); await p.waitForTimeout(300);
  const shot = async n => { await p.waitForTimeout(250); await p.screenshot({ path: path.join(out, n + ".png"), fullPage: true }) };
  await p.evaluate(() => { newGame({ st: "OH", pt: "D", sd: 21, nm: "Dana Whitfield", ix: -40, start: "office", pri: ["edu"], se: "comp" }); tab = "Draft"; render() });
  await p.waitForTimeout(300); await shot("01-empty-desk");
  await p.fill("#ttl", "Fish & Game Conservation Act"); await p.fill("#tx", "Spend $400 million on education. Raise sales tax by 0.5 points. Colonize the moon.");
  await p.click("text=Analyze bill"); await shot("02-analysis-with-rejected");
  await p.fill("#tx", "Spend $400 million on education. Raise sales tax by 0.5 points."); await shot("03-stale-after-edit");
  await p.click("text=Analyze bill"); await p.click("text=Review for introduction"); await shot("04-final-check");
  await p.evaluate(() => { G.off = 4; syncSeat(); ICH = "USH"; render() }); await p.fill("#tx", "Spend $400 million on education."); await p.click("text=Analyze bill"); await shot("05-federal-analysis");
  await p.evaluate(() => { newGame({ st: "OH", pt: "D", sd: 4, nm: "Pat Lee", ix: -40, start: "citizen", pri: ["edu"], se: "comp" }); tab = "Draft"; TTL = "Practice Act"; TXT = "Spend $200 million on education."; render(); an() }); await shot("06-citizen-practice");
  console.log("errors:", errs.length ? errs : "none"); await b.close();
})();
