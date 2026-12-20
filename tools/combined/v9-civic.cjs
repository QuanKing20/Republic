// Captures Elections, Office and Press at 1280/1920/2560 from the repository build, with or without the V9 civic overlay.
// Usage: node tools/combined/v9-civic.cjs <outDir> [--base] [--tabs=Elections,Office,Press]
const { chromium } = require("playwright"), path = require("path"), fs = require("fs"), { pathToFileURL } = require("url");
const root = path.join(__dirname, "..", ".."), out = process.argv[2], base = process.argv.includes("--base");
const tabs = ((process.argv.find(a => a.startsWith("--tabs=")) || "--tabs=Elections,Office,Press").slice(7)).split(",");
if (!out) { console.error("usage: node tools/combined/v9-civic.cjs <outDir> [--base]"); process.exit(2); }
fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [];
  p.setDefaultTimeout(8000); p.on("pageerror", e => errs.push(e.message));
  await p.goto(pathToFileURL(path.join(root, "index.html")).href); await p.waitForTimeout(400);
  if (!base) {
    await p.addStyleTag({ path: path.join(__dirname, "v9-civic", "vw-civic.css") });
    await p.addScriptTag({ path: path.join(__dirname, "v9-civic", "vw-civic.js") });
  }
  await p.locator('button[onclick="mnNew()"]').click();
  const fresh = p.locator('button[onclick="startFresh()"]'), portrait = p.locator('#pfg button[data-g="pid"]'), name = p.locator("#ng-nm");
  await p.locator('button[onclick="startFresh()"], #pfg, #ng-nm').first().waitFor({ state: "visible" });
  if (await fresh.isVisible()) { await fresh.click(); await p.locator("#pfg, #ng-nm").first().waitFor({ state: "visible" }); }
  const painted = await p.locator("#pfg").isVisible();
  if (painted) { await portrait.first().click(); await p.locator("#wnext").click(); }
  await name.fill("Dana Whitfield"); await p.locator("#wnext").click(); if (!painted) await p.locator("#wnext").click();
  await p.locator('[data-g="pa"][data-v="R"]').waitFor({ state: "visible" });
  await p.click('[data-g="pa"][data-v="R"]'); await p.click("#wnext"); await p.click('[data-g="bg"][data-v="owner"]'); await p.click("#wnext");
  await p.locator('[data-g="start"][data-v="office"]').click(); await p.locator("#ng-st").selectOption("AL"); await p.locator("#wnext").click(); await p.locator("#ng-sd").fill("21"); await p.locator("#wnext").click();
  await p.locator("#main-content").waitFor({ state: "visible" });
  const got = p.getByRole("button", { name: "Got it", exact: true }); if (await got.isVisible()) await got.click();
  for (let i = 0; i < 4; i++) { await p.click("#bar button.big"); await p.waitForTimeout(150); if (await p.locator(".night").count()) { await p.waitForTimeout(1900); if (await p.locator("text=Skip to results").count()) await p.click("text=Skip to results"); if (await p.locator("text=Continue").count()) await p.click("text=Continue"); } }
  const tab = async t => { await p.locator(".rail nav").getByRole("button", { name: t, exact: true }).click(); await p.waitForTimeout(400); };
  const report = [];
  for (const [w, h] of [[1280, 800], [1920, 1080], [2560, 1440]]) for (const t of tabs) {
    await p.setViewportSize({ width: w, height: h }); await tab(t);
    await p.screenshot({ path: `${out}/${t}-${w}.jpg`, type: "jpeg", quality: 82 });
    const m = await p.evaluate(() => ({ sh: document.querySelector(".main")?.scrollHeight || 0, over: document.documentElement.scrollWidth - document.documentElement.clientWidth }));
    await p.setViewportSize({ width: w, height: Math.min(5000, m.sh + 100) }); await p.waitForTimeout(300);
    await p.screenshot({ path: `${out}/${t}-${w}-full.jpg`, type: "jpeg", quality: 72 });
    report.push({ tab: t, width: w, horizontalOverflowPx: m.over });
  }
  fs.writeFileSync(path.join(out, "report.json"), JSON.stringify({ overlay: !base, pageErrors: errs, report }, null, 1));
  console.log(JSON.stringify({ overlay: !base, pageErrors: errs, maxOverflow: Math.max(...report.map(r => r.horizontalOverflowPx)) }));
  await b.close();
})();
