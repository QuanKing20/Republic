// M12 "after" screenshots of the opening and every main tab. Usage: NODE_PATH=$(npm root -g) node tools/shots-after.js [W H]
const { chromium } = require("playwright"), path = require("path"), fs = require("fs");
const W = +process.argv[2] || 1920, H = +process.argv[3] || 1080, out = path.join(__dirname, "..", "qa", "screenshots", "m12", "after"); fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: W, height: H } }), errs = [];
  p.on("pageerror", e => errs.push(e.message));
  await p.goto("file://" + path.join(__dirname, "..", "index.html")); await p.waitForTimeout(400);
  await p.click("text=New career"); await p.fill("#ng-nm", "Dana Whitfield");
  for (let i = 0; i < 5; i++) await p.click("#wnext"); await p.waitForTimeout(150); await p.click("#wnext"); await p.waitForTimeout(700);
  await p.click("text=Got it").catch(() => { });
  for (const t of ["Office", "Stories", "Chamber", "People", "Drafting", "Nation", "Executive", "Courts", "Economy", "Laws", "Elections", "Press"]) { await p.click(`.nv[title="${t}"]`).catch(() => { }); await p.waitForTimeout(300); await p.screenshot({ path: path.join(out, `${t.toLowerCase()}-${W}.png`) }); }
  console.log("errors:", errs.length ? errs : "none"); await b.close();
})();
