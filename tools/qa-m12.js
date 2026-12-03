// M12 interaction QA: focus, scroll, persistence, aging, settings, shortcuts. NODE_PATH=$(npm root -g) node tools/qa-m12.js [W H]
const { chromium } = require("playwright"), path = require("path"), W = +process.argv[2] || 1920, H = +process.argv[3] || 1080;
const out = path.join(__dirname, "..", "qa", "screenshots", "m12", "after"); let bad = 0;
const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) bad++; };
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: W, height: H } }), errs = [];
  p.on("pageerror", e => errs.push(e.message)); await p.goto("file://" + path.join(__dirname, "..", "index.html")); await p.waitForTimeout(300);
  await p.click("text=New career"); await p.fill("#ng-nm", ""); await p.type("#ng-nm", "Ruth Calloway", { delay: 15 });
  ok(await p.evaluate(() => document.activeElement.id) == "ng-nm", "name field keeps focus while typing");
  ok((await p.textContent(".pvn")) == "Ruth Calloway", "preview name updates per keystroke");
  const a0 = await p.innerHTML(".pvp");
  await p.click("#wnext"); await p.click('[data-g="hair"]', { timeout: 500 }).catch(() => { }); await p.click('[data-k="tabHair"]'); await p.click('[data-g="hair"][data-v="9"]'); await p.click('[data-g="hairC"][data-v="8"]');
  ok((await p.innerHTML(".pvp")) != a0, "portrait changes live when picking hair");
  await p.click('[data-k="tabAttire"]'); await p.click('[data-g="glasses"][data-v="2"]'); await p.click('[data-g="acc"][data-v="2"]');
  await p.click("text=Randomize"); await p.click("text=Reset"); ok(true, "randomize and reset run");
  await p.click('[data-k="tabFace"]'); await p.focus('[data-g="face"][data-v="2"]'); await p.keyboard.press("Enter");
  ok(await p.evaluate(() => NG.app.face) == 2, "keyboard Enter selects an option");
  // go on: pick Republican, populist, Texas, begin
  await p.click("#wnext"); await p.click('[data-g="pa"][data-v="R"]'); await p.click('[data-g="idn"][data-v="pop"]');
  ok((await p.textContent("#bsum")).includes("Closest identity"), "belief summary renders"); await p.click("#wnext"); await p.click("#wnext");
  await p.selectOption("#ng-st", "TX"); ok(await p.evaluate(() => NG.st) == "TX", "state dropdown works"); await p.click("#wnext"); await p.click("#wnext"); await p.waitForTimeout(500);
  const app0 = await p.evaluate(() => JSON.stringify(G.me.app)), hdr = await p.textContent(".top .who h2");
  ok(hdr == "Ruth Calloway", "career begins with the chosen name"); ok(await p.evaluate(() => G.me.p) == "R" && await p.evaluate(() => G.home) == "TX", "party and state reach the game");
  // scroll preservation across in-page re-renders
  await p.click("text=Got it").catch(() => { }); await p.evaluate(() => window.scrollTo(0, 400)); const y0 = await p.evaluate(() => window.scrollY);
  await p.evaluate(() => render()); ok(Math.abs((await p.evaluate(() => window.scrollY)) - y0) < 3, "scroll position survives a re-render (" + y0 + ")");
  // shortcuts
  await p.evaluate(() => window.scrollTo(0, 0)); await p.keyboard.press("3"); ok(await p.evaluate(() => tab) == "Legislature", "key 3 opens the Chamber"); await p.keyboard.press("]"); ok(await p.evaluate(() => tab) == "People", "] next tab");
  await p.keyboard.press("n"); await p.waitForTimeout(400); ok(await p.evaluate(() => G.n.q) >= 1, "N advances a quarter");
  // persistence and aging
  await p.evaluate(() => sv("1", 1)); await p.reload(); await p.waitForTimeout(300);
  ok((await p.textContent(".mn .menu")).includes("Continue"), "Continue appears after reload"); await p.click("text=Load career"); ok((await p.textContent(".slotc")).includes("Ruth Calloway"), "load screen shows the saved character");
  await p.click(".slotc >> text=Load"); await p.waitForTimeout(300);
  ok(await p.evaluate(() => JSON.stringify(G.me.app)) == app0, "appearance identical after reload"); const age0 = await p.evaluate(() => ageFor(G.me));
  await p.evaluate(() => { G.n.q += 8; render() }); ok((await p.evaluate(() => ageFor(G.me))) == age0 + 2, "two years pass, two years older"); ok(await p.evaluate(() => JSON.stringify(G.me.app)) == app0, "appearance unchanged by aging");
  // export/import round trip
  const txt = await p.evaluate(() => saveText()); await p.evaluate(t => { G = null; loadText(t); render() }, txt); ok(await p.evaluate(() => JSON.stringify(G.me.app)) == app0, "appearance survives export/import text");
  // an unlabelled search box keeps focus and text while the view re-renders
  await p.evaluate(() => { tab = "People"; MN.on = 0; render() }); await p.click('input[placeholder^="Search"]'); await p.keyboard.type("ab", { delay: 30 });
  ok(String(await p.evaluate(() => document.activeElement.placeholder)).startsWith("Search") && (await p.inputValue('input[placeholder^="Search"]')) == "ab", "search box keeps focus and text while typing");
  await p.evaluate(() => document.activeElement.blur());
  // settings
  await p.keyboard.press(","); ok((await p.textContent(".pane h2")) == "Settings", "comma opens settings");
  await p.evaluate(() => { stSet("sc", 125, 1); stSet("ts", 120, 1) }); ok(await p.evaluate(() => document.body.style.zoom) == String(+(1.25 * Math.max(1, Math.min(1.4, W / 1920))).toFixed(3)), "interface scale applies"); await p.screenshot({ path: path.join(out, `settings-${W}.png`) });
  await p.evaluate(() => { stSet("sc", 100, 1); stSet("ts", 100, 1); stSet("rm", 1, 1) }); ok(await p.evaluate(() => document.body.classList.contains("rm")), "reduce motion applies");
  await p.keyboard.press("Escape"); ok(await p.evaluate(() => MN.on) == 0, "Escape leaves settings back to the game");
  await p.evaluate(() => { stSet("rm", 0, 1); tab = "Office"; MN.on = 0; render() });
  console.log(errs.length ? "PAGE ERRORS: " + errs.join(" | ") : "no page errors"); console.log(bad ? bad + " FAILED" : "ALL PASSED"); await b.close(); process.exit(bad ? 1 : 0);
})();
