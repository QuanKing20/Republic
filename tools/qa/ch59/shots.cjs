"use strict";
// Usage: node shots.cjs <gameRoot> <outDir> <label> [query] [tabs,comma] [sizes idx comma]
const fs = require("fs"), path = require("path");
const { SIZES, chromium, open, game } = require("./common.cjs");
const [root, outDir, label, extra = "", tabsArg = "Justice,Economy,Energy,History,Stories,Laws", sizeArg = "1,2"] = [path.resolve(process.argv[2]), path.resolve(process.argv[3]), process.argv[4], process.argv[5] || "", process.argv[6] || "Justice,Economy,Energy,History,Stories,Laws", process.argv[7] || "1,2"];
fs.mkdirSync(outDir, { recursive: true });
(async () => {
  const b = await chromium.launch(); const m = [];
  for (const si of sizeArg.split(",").map(Number)) { const [w, h, dpr] = SIZES[si];
    for (const mode of ["dense", "sparse"]) for (const t of tabsArg.split(",")) {
      const p = await open(b, root, w, h, dpr, "?look=dusk&theme=foundation" + extra); await game(p, t, mode);
      await p.mouse.move(w - 2, h - 2);
      const f = path.join(outDir, `${label}-${mode}-${t}-${w}x${h}.png`);
      await p.screenshot({ path: f });
      const geo = await p.evaluate(() => ({ docH: document.documentElement.scrollHeight, mainH: (document.querySelector("main,#app")||document.body).scrollHeight }));
      m.push({ label, mode, tab: t, size: `${w}x${h}`, ...geo, errors: p.errs.length });
      await p.context().close();
    }
  }
  fs.writeFileSync(path.join(outDir, `${label}-measurements.json`), JSON.stringify(m, null, 1));
  console.log("errors", m.reduce((a, x) => a + x.errors, 0), "shots", m.length); await b.close();
})();
