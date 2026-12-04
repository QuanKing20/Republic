// Portrait sheet: 16 legislators at large size plus the player at four ages. NODE_PATH=$(npm root -g) node tools/qa-faces2.js <folder>
const { chromium } = require("playwright"), path = require("path"), fs = require("fs"), dir = process.argv[2] || "after", out = path.resolve(__dirname, "../qa/screenshots/ui", dir); fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1300, height: 900 } }), errs = []; p.on("pageerror", e => errs.push(e.message));
  await p.goto("file://" + path.resolve(__dirname, "../index.html")); await p.waitForTimeout(300);
  await p.click("text=New career"); await p.fill("#ng-nm", "Elena Park"); for (let i = 0; i < 2; i++) await p.click("#wnext"); await p.click('[data-g="pa"][data-v="D"]'); await p.click("#wnext"); await p.click('[data-g="bg"]').catch(() => { }); for (let i = 0; i < 3; i++) await p.click("#wnext"); await p.waitForTimeout(400);
  const html = await p.evaluate(() => { const ms = G.leg.filter(m => !m.P).slice(0, 16); return '<div style="background:#0b111a;padding:14px;display:grid;grid-template-columns:repeat(8,150px);gap:10px">' + ms.map(m => '<div style="text-align:center;color:#ccd;font:12px sans-serif">' + portraitSvg(m, 140) + '<br>' + m.nm + '</div>').join("") + '</div>'; });
  await p.evaluate(h => { document.body.innerHTML = h; document.body.style.zoom = 1; }, html); await p.screenshot({ path: path.join(out, "faces-sheet.png") });
  console.log(errs.length ? errs : "no page errors"); await b.close();
})();
