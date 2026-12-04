// QA for the audit pass: handbook closed by default, Poll Watch, agenda, state calendar note. NODE_PATH=$(npm root -g) node tools/qa-audit.js
const { chromium } = require("playwright"), path = require("path"), fs = require("fs"), url = "file://" + path.resolve(__dirname, "../index.html");
const out = path.resolve(__dirname, "../qa/screenshots/ui/audit"); fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch(), errs = [], p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  p.on("pageerror", e => errs.push(e.message)); p.on("console", m => m.type() == "error" && errs.push(m.text()));
  await p.goto(url); await p.waitForTimeout(300);
  const shot = async (n, full) => { await p.waitForTimeout(250); await p.screenshot({ path: path.join(out, n + ".png"), fullPage: !!full }); };
  await p.evaluate(() => { newGame({ st: "AL", pt: "D", sd: 8, nm: "Dana Whitfield", ix: -40, start: "office", pri: ["edu", "hlt"], se: "comp" }); G.intro = 0; G.plat = ["edu", "hlt"]; render(); });
  await shot("01-office-agenda", true);
  await p.evaluate(() => { tab = "Elections"; render() }); await shot("02-elections-alabama", true);
  await p.evaluate(() => { tab = "News"; PWV = 1; pwRecord(); render() }); await shot("03-poll-watch", true);
  await p.evaluate(() => { tab = "Draft"; render() }); await shot("04-draft");
  await p.evaluate(() => { openGuide("welcome", 0) }); await shot("05-handbook-index");
  await p.evaluate(() => { closeDw(); tab = "Elections"; openGuide() }); await shot("06-handbook-contextual");
  await p.evaluate(() => { gSearch("quorum"); gGo(GT.find(t => /quorum/i.test(t.h)).id) }); await shot("07-handbook-search");
  const closed = await p.evaluate(() => { openGuide("welcome", 0); return document.querySelectorAll(".gl details[open], .gbd details[open]").length });
  console.log("open sections in the plain handbook:", closed, "errors:", errs.length ? errs : "none"); await b.close();
})();
