// M16 candidacy screenshots at several sizes. Run: NODE_PATH=$(npm root -g) node tools/qa-candidacy.js
const { chromium } = require("playwright"), path = require("path"), url = "file://" + path.resolve(__dirname, "../index.html");
const out = path.resolve(__dirname, "../qa/screenshots/m16"); require("fs").mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch(), errs = [];
  for (const [w, h] of [[1440, 900], [900, 800], [420, 860]]) {
    const p = await b.newPage({ viewport: { width: w, height: h } }); p.on("pageerror", e => errs.push(e.message)); p.on("console", m => m.type() == "error" && errs.push(m.text()));
    await p.goto(url); await p.waitForTimeout(300);
    await p.click("text=New career"); await p.fill("#ng-nm", "Marisol Quinn"); for (let i = 0; i < 2; i++) await p.click("#wnext");
    await p.click('[data-g="pa"][data-v="D"]'); await p.click("#wnext"); await p.click('[data-g="bg"]').catch(() => { }); await p.click("#wnext"); await p.click("#wnext"); await p.click("#wnext"); await p.waitForTimeout(400);
    await p.click("text=Got it").catch(() => { });
    await p.click('.nv[title="Elections"]'); await p.waitForTimeout(200);
    await p.screenshot({ path: path.join(out, `elections-${w}.png`), fullPage: true });
    await p.click("button[onclick=\"cdSel('uss')\"]"); await p.click("button[onclick=\"cdAsk('uss')\"]").catch(() => { }); await p.waitForTimeout(150);
    await p.screenshot({ path: path.join(out, `declare-${w}.png`), fullPage: true });
    for (let i = 0; i < 8; i++) await p.click("button[onclick=\"cdSel('pres')\"]").catch(() => { });
    await p.close();
  }
  console.log("errors:", errs.length ? errs : "none"); await b.close();
})();
