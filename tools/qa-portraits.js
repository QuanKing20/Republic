// Portrait QA: every presentation x starting look, same skin/eyes/hair colour. NODE_PATH=$(npm root -g) node tools/qa-portraits.js
const { chromium } = require("playwright"), path = require("path"); const out = path.join(__dirname, "..", "qa", "screenshots", "m15"); require("fs").mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 760 } }), errs = []; p.on("pageerror", e => errs.push(e.message));
  await p.goto("file://" + path.join(__dirname, "..", "index.html")); await p.waitForTimeout(300);
  await p.evaluate(() => { document.body.innerHTML = '<div style="background:#0b111a;color:#ccd;font:13px sans-serif;padding:12px">' + [0, 1, 2].map(g => '<div style="display:flex;gap:14px;margin-bottom:10px">' + LK.presets[g].map((pr, i) => { const a = lkRand(7, g); Object.assign(a, { sk: 3, hairC: 2, eyeC: 0 }, pr); delete a.n; return '<div style="text-align:center">' + lkSvg(a, { age: 44, sz: 220, p: "D" }) + '<div>' + LK.gender[g] + ' · ' + pr.n + '</div></div>' }).join("") + '</div>').join("") + '</div>' });
  await p.screenshot({ path: path.join(out, "presentation-presets.png") }); console.log(errs.length ? errs : "no page errors"); await b.close();
})();
