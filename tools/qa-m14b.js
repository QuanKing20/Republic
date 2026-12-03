// M14 phase 2 graphical QA: Energy tab (grid, nation map, policy), a bill analysis, and an energy story card. NODE_PATH=$(npm root -g) node tools/qa-m14b.js [W H]
const { chromium } = require("playwright"), path = require("path"), W = +process.argv[2] || 1920, H = +process.argv[3] || 1080;
const out = path.join(__dirname, "..", "qa", "screenshots", "m14b"); require("fs").mkdirSync(out, { recursive: true }); let bad = 0, n = 0;
const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) bad++; };
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: W, height: H } }), errs = [];
  const shot = async name => { n++; await p.screenshot({ path: path.join(out, `${String(n).padStart(2, "0")}-${name}-${W}.png`) }) };
  p.on("pageerror", e => errs.push(e.message)); await p.goto("file://" + path.join(__dirname, "..", "index.html")); await p.waitForTimeout(300);
  await p.click("text=New career"); await p.fill("#ng-nm", "Marisol Okafor"); await p.click("#wnext"); await p.click("#wnext"); await p.click('[data-g="pa"][data-v="D"]'); for (let i = 0; i < 4; i++) await p.click("#wnext"); await p.waitForTimeout(500);
  await p.click("text=Got it", { timeout: 3000 }).catch(() => { });
  await p.evaluate(() => { for (let i = 0; i < 40; i++) { tick(1); G.inbox = []; G.cap = 4 } if (G.en) G.en.seen = 1; render() }); await p.waitForTimeout(300);
  await p.click('.nv[title="Energy"]'); await p.waitForTimeout(300); await shot("energy-grid"); let h = await p.textContent("body");
  ok(h.includes("Where the power comes from") && h.includes("Who runs the grid") && !/NaN|undefined/.test(h), "energy tab: briefing, generation chart, organizations");
  await p.evaluate(() => { ENSUB = "map"; render() }); await p.waitForTimeout(250); await shot("energy-map"); ok((await p.locator("svg.usmap path").count()) >= 50, "interactive map of 50 states");
  await p.locator('svg.usmap path[data-id="WV"]').dispatchEvent("click"); await p.waitForTimeout(200); await shot("energy-map-wv"); ok((await p.textContent("body")).includes("West Virginia"), "clicking a state shows its grid");
  await p.evaluate(() => { ENSUB = "law"; render() }); await p.waitForTimeout(250); await shot("energy-policy");
  await p.locator(".n button.sm").nth(3).dispatchEvent("click"); await p.waitForTimeout(250); await p.evaluate(() => an()); await p.waitForTimeout(400); await shot("nuclear-bill-analysis"); ok(/cannot lower prices before it runs/.test(await p.textContent("body")), "nuclear bill analysis says it cannot lower prices at once");
  await p.evaluate(() => { tab = "Energy"; ENSUB = "st"; G.S[G.home].en.rm = .02; const s = STY.grid.mk(); sxRng(() => sxAsk(s, 1)); G.off = 1; tab = "Stories"; render() }); await p.waitForTimeout(300); await shot("grid-story");
  ok((await p.textContent("body")).includes("thin"), "a grid emergency appears as a story with options");
  await p.evaluate(() => { tab = "Justice"; JSUB = "st"; render() }); await p.waitForTimeout(250); await shot("justice");
  console.log(errs.length ? "PAGE ERRORS:\n" + errs.join("\n") : "no page errors"); await b.close(); if (bad || errs.length) { console.log(bad + " FAILED"); process.exit(1); }
})();
