"use strict";
// Chamber 19 real-interaction check: clicks and keys on the redesigned screens, page errors, History state purity, response time.
const { chromium } = require("playwright"), path = require("path"), fs = require("fs");
const out = process.argv[2] || "qa/chamber-19/interact.json";
(async () => {
  const b = await chromium.launch(), res = [], ok = (name, pass, extra) => res.push({ name, pass: !!pass, ...extra });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } }), errs = [];
  p.on("pageerror", e => errs.push(e.message)); p.on("console", m => { if (m.type() === "error") errs.push(m.text()); });
  await p.goto("file://" + path.resolve("index.html") + "?nat=2"); await p.waitForTimeout(300);
  await p.evaluate(() => { const c = Object.assign(NGD(), { sd: 21, nm: "Dana Whitfield", st: "OH", pt: "D" }); MN.on = 0; newGame(c); for (let i = 0; i < 5; i++) nq(1); render(); });
  const go = async t => { await p.evaluate(t => { tab = t; HSUB = "world"; render(); }, t); await p.waitForTimeout(120); };
  const time = async (fn) => { const t0 = Date.now(); await fn(); return Date.now() - t0; };
  // Nation: chip, tile click, keyboard
  await go("State");
  let ms = await time(async () => { await p.click('.nv-metrics button:has-text("Poverty")'); await p.waitForTimeout(30); });
  ok("metric chip repaints the map", await p.evaluate(() => MET === "pov"), { ms });
  ms = await time(async () => { await p.click('.nv-tile[aria-label^="Texas"]'); });
  ok("tile click selects the state", await p.evaluate(() => SSEL === "TX" && document.querySelector(".nv-folio h3").textContent === "Texas"), { ms });
  await p.focus('.nv-rk[aria-label^="Iowa"]'); await p.keyboard.press("Enter");
  ok("rank-strip bar selectable by keyboard", await p.evaluate(() => SSEL === "IA"));
  await p.click('.nv-tabs button:has-text("Albers map")'); await p.waitForTimeout(120);
  ok("switch to the Albers map", await p.evaluate(() => !!document.querySelector(".nv-stage .usmap")));
  // Economy: sub-tabs and the data table
  await go("Economy");
  for (const t of ["Your state", "Federal budget", "The nation"]) { await p.click(`.nv-tabs button:has-text("${t}")`); await p.waitForTimeout(100); }
  await p.click(".nv-data summary"); ok("numbers table opens", await p.evaluate(() => document.querySelector(".nv-data").open && document.querySelectorAll(".nv-data tbody tr").length > 2));
  await p.keyboard.press("Shift"); await p.focus(".nv-data summary"); const outline = await p.evaluate(() => getComputedStyle(document.querySelector(".nv-data summary")).outlineStyle); ok("summary shows a focus outline", outline !== "none", { outline });
  // Justice
  await go("Justice"); await p.click('.nv-tabs button:has-text("Compare states")'); await p.waitForTimeout(100); await p.click('.nv-tabs button:has-text("Your state")'); await p.waitForTimeout(100);
  ok("Justice flow has no prison stage and a separate stock", await p.evaluate(() => !/In prison now/.test(document.body.innerText) && /Held today/.test(document.body.innerText)));
  // Energy
  await go("Energy"); for (const t of ["The nation", "Policy", "Your grid"]) { await p.click(`:is(.nv-tabrow,.nv-tabs) button:has-text("${t}")`); await p.waitForTimeout(100); }
  // History: purity while navigating
  await go("History");
  const snap = () => p.evaluate(() => JSON.stringify([G, R, DR]));
  const before = await snap();
  await p.selectOption("#al-s", "AL"); await p.waitForTimeout(100); await p.selectOption("#al-s", "OH").catch(() => {}); await p.selectOption("#al-s", ""); await p.waitForTimeout(100);
  for (const k of ["Laws", "Courts", "Everything"]) { await p.click(`.nv-filters .nv-tabs button:has-text("${k}")`); await p.waitForTimeout(80); }
  await p.fill("#al-q", "act"); await p.waitForTimeout(80); await p.fill("#al-q", "");
  const dots = await p.$$(".nv-ev"); if (dots.length) { await dots[0].focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(80); }
  if (dots.length > 2) {
    const roving = await p.evaluate(() => document.querySelectorAll(".nv-ev[tabindex='0']").length); ok("timeline is one tab stop (roving tabindex)", roving === 1, { roving });
    await p.locator(".nv-ev").first().focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(120);
    const a = await p.evaluate(() => NVEV); await p.keyboard.press("ArrowRight"); await p.waitForTimeout(120);
    const b2 = await p.evaluate(() => ({ ev: NVEV, focus: document.activeElement && document.activeElement.id }));
    ok("ArrowRight moves the selection and the focus to the next event", b2.ev !== a && b2.focus === "nvev-" + b2.ev, { a, ...b2 });
    await p.keyboard.press("End"); await p.waitForTimeout(120); const last = await p.evaluate(() => NVLIST[NVLIST.length - 1] === NVEV); ok("End jumps to the last event", last);
    await p.click(".nv-evnav button:first-child"); await p.waitForTimeout(100); ok("Earlier button steps back", await p.evaluate(() => NVLIST.indexOf(NVEV) === NVLIST.length - 2));
  }
  await p.click('.nv-tabs button:has-text("Your career")'); await p.waitForTimeout(100); await p.click('.nv-tabs button:has-text("The world")'); await p.waitForTimeout(100);
  ok("History navigation does not change G, R or DR", (await snap()) === before);
  ok("no page errors during the run", errs.length === 0, { errs });
  fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, JSON.stringify(res, null, 1));
  const bad = res.filter(r => !r.pass); console.log(res.length + " interaction checks; failures: " + bad.length); if (bad.length) console.log(JSON.stringify(bad)); await b.close(); process.exit(bad.length ? 1 : 0);
})();
