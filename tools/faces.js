// Renders a contact sheet of generated portraits to check the art. Usage: node tools/faces.js out.png
const { chromium } = require("playwright"), path = require("path");
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1500, height: 900 } });
  await p.goto("file://" + path.join(__dirname, "..", "index.html")); await p.waitForTimeout(300);
  await p.evaluate(() => { document.body.innerHTML = '<div id="x" style="display:flex;flex-wrap:wrap;gap:10px;padding:10px;background:#0d121a"></div>'; const o = []; for (let i = 0; i < 24; i++) { const m = { id: 100 + i * 17, nm: i % 2 ? "Dana X" : "Marcus X", p: i % 3 ? "D" : "R", yrs: (i % 6) * 6 }; o.push(portrait(m, 170)); } document.getElementById("x").innerHTML = o.join(""); });
  await p.screenshot({ path: process.argv[2] || "/tmp/faces.png" }); await b.close();
})();
