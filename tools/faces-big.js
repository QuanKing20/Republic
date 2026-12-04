// Large portrait contact sheet for art review: presentations x starting looks, plus one person aging. Usage: NODE_PATH=$(npm root -g) node tools/faces-big.js [out.png]
const { chromium } = require("playwright"), path = require("path");
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1500, height: 1320 } });
  await p.goto("file://" + path.join(__dirname, "..", "index.html")); await p.waitForTimeout(300);
  await p.evaluate(() => {
    const row = (title, items) => `<h4 style="color:#c9a24e;font:600 12px sans-serif;margin:10px 0 4px">${title}</h4><div style="display:flex;gap:10px">${items.join("")}</div>`;
    const card = (a, age, cap) => `<div style="text-align:center;color:#aab;font:11px sans-serif">${lkSvg(a, { age, sz: 170, p: "D" })}<br>${cap}</div>`;
    let h = '<div style="background:#0d121a;padding:10px">';
    for (const g of [0, 1, 2]) h += row(["Feminine", "Neutral", "Masculine"][g], LK.presets[g].map((pr, i) => card({ ...lkRand(30 + g * 5 + i, g), ...pr }, 42, pr.n)).concat([card({ ...lkRand(90 + g, g), ...LK.presets[g][0], sk: 5, hairC: 0 }, 47, "deep skin"), card({ ...lkRand(70 + g, g), ...LK.presets[g][1], sk: 1, hairC: 6 }, 35, "light, blond")]));
    h += row("Hairstyles 12-15 and 7, 10 (fade, pixie, shoulder layers, locs)", [[12, 2], [13, 0], [14, 0], [15, 1], [7, 0], [10, 0]].map(([hr, g], i) => card({ ...lkRand(200 + i, g), hair: hr, facial: 0 }, 38, LK.hairs[hr])));
    const base ={ ...lkRand(12, 0), ...LK.presets[0][0] };
    h += row("One person: 28, 40, 52, 64, 76", [28, 40, 52, 64, 76].map(a => card(base, a, a)));
    document.body.innerHTML = h + "</div>";
  });
  await p.screenshot({ path: process.argv[2] || "qa/screenshots/m15/faces-big.png" }); await b.close();
})();
