// Captures "before" screenshots of the opening and main tabs at a given viewport. Usage: node tools/shots-before.js outdir W H
const { chromium } = require("playwright"), path = require("path"), fs = require("fs");
const out = process.argv[2], W = +process.argv[3] || 1920, H = +process.argv[4] || 1080; fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: W, height: H } });
  await p.goto("file://" + path.join(__dirname, "..", "index.html")); await p.waitForTimeout(400);
  await p.screenshot({ path: path.join(out, `setup-${W}.png`) });
  await p.click('.usmap path[data-id="OH"]'); await p.fill('input[maxlength="30"]', "Dana Whitfield"); await p.click("text=Begin your career"); await p.waitForTimeout(600);
  await p.click("text=Got it").catch(() => { });
  for (const t of ["Office", "Chamber", "People", "Drafting", "Nation", "Economy", "Elections", "Press"]) { await p.click(`.nv[title="${t}"]`).catch(() => { }); await p.waitForTimeout(250); await p.screenshot({ path: path.join(out, `${t.toLowerCase()}-${W}.png`) }); }
  await b.close();
})();
