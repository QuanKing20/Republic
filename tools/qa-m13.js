// M13 graphical QA: wizard beliefs, career-protection prompt, History tab, state panel. NODE_PATH=$(npm root -g) node tools/qa-m13.js [W H]
const { chromium } = require("playwright"), path = require("path"), W = +process.argv[2] || 1920, H = +process.argv[3] || 1080;
const out = path.join(__dirname, "..", "qa", "screenshots", "m13"); require("fs").mkdirSync(out, { recursive: true }); let bad = 0, n = 0;
const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) bad++; };
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: W, height: H } }), errs = [];
  const shot = async name => { n++; await p.screenshot({ path: path.join(out, `${String(n).padStart(2, "0")}-${name}-${W}.png`) }) };
  p.on("pageerror", e => errs.push(e.message)); await p.goto("file://" + path.join(__dirname, "..", "index.html")); await p.waitForTimeout(300);
  await p.click("text=New career"); await p.fill("#ng-nm", "Marisol Okafor"); await p.click("#wnext"); await p.click("#wnext");
  await shot("beliefs-step"); ok((await p.textContent(".pol")).length > 0, "policy selections render on the beliefs step");
  await p.click('[data-g="pa"][data-v="I"]'); await shot("independent-option"); ok(await p.evaluate(() => NG.pa) == "I", "an independent can be chosen");
  await p.click('[data-g="pa"][data-v="D"]'); await p.click("#wnext"); await p.click("#wnext"); await p.click("#wnext"); await p.click("#wnext"); await p.waitForTimeout(500);
  await p.click("text=Got it").catch(() => { });
  for (let i = 0; i < 14; i++) { await p.click("#bar button.big").catch(() => { }); await p.waitForTimeout(120); if (await p.locator(".night").count()) { await p.waitForTimeout(1900); if (await p.locator("text=Skip to results").count()) await p.click("text=Skip to results"); if (await p.locator("text=Continue").count()) await p.click("text=Continue"); } }
  await p.click('.nv[title="History"]'); await p.waitForTimeout(300); await shot("history"); ok((await p.locator(".ale").count()) > 5, "the record has entries after three years");
  await p.click("#al-q"); await p.keyboard.type("legislature", { delay: 25 }); ok(await p.evaluate(() => document.activeElement.id) == "al-q", "search keeps focus while filtering");
  await shot("history-search"); await p.selectOption("#al-s", "TX"); await p.waitForTimeout(250); await shot("history-state"); ok((await p.textContent("body")).includes("Cares most about"), "a state's governor and legislature panel opens");
  await p.keyboard.press("Escape"); await p.evaluate(() => { tab = "Legislature"; render() }); await shot("chamber");
  await p.evaluate(() => { MN.on = 0; wzBegin() }); await p.waitForTimeout(250); await shot("replace-career-prompt"); ok((await p.textContent("body")).includes("Replace your current career"), "starting a new career asks before replacing the running one");
  console.log(errs.length ? "PAGE ERRORS:\n" + errs.join("\n") : "no page errors"); await b.close(); if (bad || errs.length) { console.log(bad + " FAILED"); process.exit(1); }
})();
