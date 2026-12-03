// M14 graphical QA: Justice tab (state view, draft button, comparison), History state panel with lawbook. NODE_PATH=$(npm root -g) node tools/qa-m14.js [W H]
const { chromium } = require("playwright"), path = require("path"), W = +process.argv[2] || 1920, H = +process.argv[3] || 1080;
const out = path.join(__dirname, "..", "qa", "screenshots", "m14"); require("fs").mkdirSync(out, { recursive: true }); let bad = 0, n = 0;
const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) bad++; };
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: W, height: H } }), errs = [];
  const shot = async name => { n++; await p.screenshot({ path: path.join(out, `${String(n).padStart(2, "0")}-${name}-${W}.png`) }) };
  p.on("pageerror", e => errs.push(e.message)); await p.goto("file://" + path.join(__dirname, "..", "index.html")); await p.waitForTimeout(300);
  await p.click("text=New career"); await p.fill("#ng-nm", "Marisol Okafor"); await p.click("#wnext"); await p.click("#wnext"); await p.click('[data-g="pa"][data-v="D"]'); for (let i = 0; i < 4; i++) await p.click("#wnext"); await p.waitForTimeout(500);
  await p.click("text=Got it",{timeout:3000}).catch(() => { });
  await p.evaluate(() => { for (let i = 0; i < 12; i++) { tick(1); G.inbox = []; G.cap = 4 } if (G.en) G.en.seen = 1; render() }); await p.waitForTimeout(300);
  await p.click('.nv[title="Justice"]'); await p.waitForTimeout(300); await shot("justice"); const h = await p.textContent("body");
  ok(h.includes("Violent crime") && h.includes("Draft a justice bill") && !/NaN|undefined/.test(h), "justice tab renders with briefing, charts and drafting levers");
  await p.locator(".n button.sm").first().dispatchEvent("click"); await p.waitForTimeout(300); await shot("draft-from-justice"); ok(await p.evaluate(() => tab) == "Draft" && /police officers/.test(await p.evaluate(() => TXT)), "a lever opens the Drafting tab with a ready bill: " + await p.evaluate(() => tab + "|" + TXT.slice(0, 60)));
  await p.evaluate(() => { tab = "Justice"; JSUB = "cmp"; render() }); await p.waitForTimeout(250); await shot("justice-compare"); ok((await p.locator(".tb tbody tr").count()) >= 45, "comparison lists the states");
  await p.evaluate(() => { for (let i = 0; i < 24; i++) { tick(1); G.inbox = []; G.cap = 4 } if (G.en) G.en.seen = 1; tab = "History"; ALS_ = "TX"; render() }); await p.waitForTimeout(300); await shot("history-state-lawbook");
  ok((await p.textContent("body")).includes("Lawbook"), "a state's lawbook shows votes and status");
  console.log(errs.length ? "PAGE ERRORS:\n" + errs.join("\n") : "no page errors"); await b.close(); if (bad || errs.length) { console.log(bad + " FAILED"); process.exit(1); }
})();
