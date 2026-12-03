// Graphical playtest: drives the real game in Chromium like a player and saves screenshots to ./qa/screenshots.
// Usage: node tools/playtest.js   (needs Playwright + Chromium; the game itself needs neither.)
const { chromium } = require("playwright"), path = require("path"), fs = require("fs");
const out = path.join(__dirname, "..", "qa", "screenshots"); fs.mkdirSync(out, { recursive: true });
const url = "file://" + path.join(__dirname, "..", "index.html"), log = [], errs = [];
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  p.on("pageerror", e => errs.push(e.message)); p.on("console", m => { if (m.type() == "error") errs.push("console: " + m.text()); });
  let n = 0; const shot = async (name, full) => { n++; const f = String(n).padStart(2, "0") + "-" + name + ".png"; await p.screenshot({ path: path.join(out, f), fullPage: !!full }); log.push("screenshot " + f); };
  const tab = async t => { await p.click(`.nv[title="${t}"]`); await p.waitForTimeout(250); };
  const adv = async k => { for (let i = 0; i < k; i++) { await p.click("#bar button.big"); await p.waitForTimeout(150); if (await p.locator(".night").count()) { await p.waitForTimeout(1900); if (await p.locator("text=Skip to results").count()) await p.click("text=Skip to results"); if (await p.locator("text=Continue").count()) await p.click("text=Continue"); await p.waitForTimeout(200); } } };
  await p.goto(url); await p.waitForTimeout(400); await shot("setup-opening");
  await p.click("text=New career"); await p.fill("#ng-nm", "Dana Whitfield"); await p.click("#wnext"); await p.click("#wnext");
  await p.click('[data-g="pa"][data-v="R"]'); await p.click("#wnext"); await p.click('[data-g="bg"][data-v="owner"]'); await p.click("#wnext");
  await p.click('.usmap path[data-id="AL"]'); await p.waitForTimeout(200); await shot("setup-alabama-republican"); await p.click("#wnext"); await p.click("#wnext"); await p.waitForTimeout(500); log.push("started career in Alabama");
  await p.click("text=Got it").catch(() => { }); await p.click("button:has-text('Infrastructure')").catch(() => { }); await p.waitForTimeout(200); await shot("office-first-day", true);
  await p.waitForTimeout(200); await shot("office", true);
  await tab("Drafting"); await p.fill("#tx", "Title: Rural Road Repair Act\nSpend $150 million on roads. Raise sales tax by 0.2 points."); await p.click("text=Analyze bill"); await p.waitForTimeout(400); await shot("drafting-desk", true);
  await p.click("text=Introduce bill"); await p.waitForTimeout(400); await shot("chamber-after-intro", true);
  await adv(1); await tab("Office"); await shot("office-quarter-2", true);
  await tab("Chamber"); await p.click("button:has-text('Run the campaign')").catch(() => log.push("no campaign button yet")); await p.waitForTimeout(300); await shot("chamber-campaign", true);
  const talk = p.locator("button:has-text('Talk')").first(); if (await talk.count()) { await talk.click(); await p.waitForTimeout(400); await shot("negotiation-conversation", true); log.push("opened a negotiation"); } else log.push("no one to talk to yet");
  await p.evaluate(() => { cvAct && G.cv && G.cv.opts.length && 0; }); 
  await p.locator(".seat").nth(12).click({ force: true }); await p.waitForTimeout(400); await shot("politician-dossier"); await p.keyboard.press("Escape");
  await tab("People"); await shot("people", true);
  await tab("Nation"); await shot("nation-map", true);
  await adv(3); await tab("Press"); await shot("press-ledger", true); await p.click("text=The Free Dispatch"); await p.waitForTimeout(200); await shot("press-dispatch", true);
  await tab("Laws"); await shot("laws"); await tab("Elections"); await shot("elections", true);
  await p.click("text=How to play"); await p.waitForTimeout(300); await shot("help-drawer"); await p.keyboard.press("Escape");
  await adv(6); await tab("Office"); await shot("office-year-2", true);
  await p.setViewportSize({ width: 1024, height: 768 }); await p.waitForTimeout(200); await shot("narrow-window-office");
  fs.writeFileSync(path.join(out, "playtest-log.txt"), log.join("\n") + "\nPAGE ERRORS: " + (errs.length ? errs.join("; ") : "none") + "\n");
  console.log(log.join("\n")); console.log("page errors:", errs.length ? errs : "none"); await b.close();
})();
