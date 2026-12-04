// Large portrait detail sheet for art review. Usage: NODE_PATH=$(npm root -g) node tools/qa-paint.js [out.png]
const { chromium } = require("playwright"), path = require("path");
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1500, height: 700 } });
  p.on("console", m => { if (m.type() == "error") console.log("console:", m.text()); }); p.on("pageerror", e => console.log("pageerror:", e.message));
  await p.goto("file://" + path.join(__dirname, "..", "index.html")); await p.waitForTimeout(300);
  await p.evaluate(() => {
    const card = (a, age, sz) => `<div>${lkSvg(a, { age, sz, p: "D" })}</div>`;
    const set = [[{ ...lkRand(30, 0), ...LK.presets[0][0] }, 42], [{ ...lkRand(31, 2), ...LK.presets[2][2] }, 55], [{ ...lkRand(33, 1), ...LK.presets[1][2], sk: 6, hairC: 1 }, 36], [{ ...lkRand(35, 2), ...LK.presets[2][1], sk: 1 }, 68]];
    document.body.innerHTML = '<div style="background:#0d121a;padding:10px;display:flex;gap:10px">' + set.map(([a, g]) => card(a, g, 340)).join("") + "</div>";
  });
  await p.screenshot({ path: process.argv[2] || "/tmp/paint.png" }); await b.close();
})();
