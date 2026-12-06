// Screenshot harness for visual review: a labelled career, every main tab, at several widths.
// Usage: node tools/shots.js <outdir> [start] [state] [party] [seed] [state2]
//   e.g. node tools/shots.js qa/screenshots/fb/before citizen OH D 8
// Forcing state (for review, never in the game): `declared` files a campaign and gives schedule slots so the
// Elections screen can be seen the way a player sees it mid-race.
const path = require("path"), fs = require("fs");
const { chromium } = (() => { try { return require("playwright") } catch (e) { return require("playwright-core") } })();
const out = path.resolve(process.argv[2] || "qa/screenshots/fb/shots");
const start = process.argv[3] || "citizen", st = process.argv[4] || "OH", pt = process.argv[5] || "D", seed = +process.argv[6] || 8;
const url = "file://" + path.resolve(__dirname, "../index.html");
fs.mkdirSync(out, { recursive: true });
const WIDTHS = [[1440, 900], [1024, 820], [420, 860]];
(async () => {
  const b = await chromium.launch(), errs = [];
  for (const [w, h] of WIDTHS) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    p.setDefaultTimeout(4000);
    p.on("pageerror", e => errs.push(`${w}: ${e.message}`));
    p.on("console", m => m.type() === "error" && errs.push(`${w} console: ${m.text()}`));
    await p.goto(url);
    await p.waitForTimeout(250);
    await p.evaluate(([start, st, pt, seed]) => {
      Object.assign(NG, { nm: "Review Tester", st, pa: pt, cp: pt, start, se: "comp", sd: seed, age: 34 });
      newGame(cfgOf());
      if (typeof MN !== "undefined") { MN.on = 0; MN.v = ""; }
      render();
    }, [start, st, pt, seed]);
    await p.waitForTimeout(300);
    await p.click("text=Got it").catch(() => { });
    if (start === "citizen" || start === "organizer") {
      await p.evaluate(() => { G.run = "seat"; ensureCamp(1); G.cap = 6; G.cash = 42000; G.me.gr.sig = 120; render(); });
      await p.waitForTimeout(150);
    }
    const tabs = await p.$$eval(".nv", els => els.map(e => e.getAttribute("title") || e.getAttribute("aria-label")).filter(Boolean));
    for (const t of tabs) {
      if (/menu|save|settings|guide|how to/i.test(t)) continue;
      await p.click(`.nv[title="${t}"]`, { timeout: 1500 }).catch(() => { });
      await p.waitForTimeout(120);
      const slug = t.replace(/\W+/g, "_").toLowerCase();
      await p.screenshot({ path: path.join(out, `${w}-${slug}.png`), fullPage: true });
    }
    // A few states the tabs alone do not reach: a race at election night, a bill being drafted, a floor vote.
    for (const [name, code] of [
      ["election-night", "if(typeof G!=='undefined'&&G.en===undefined){};G.me&&(G.me.crew&&(G.me.crew.on=1));render()"],
      ["drafting", "tab='Drafting';if(typeof dfSet==='function')dfSet('Expand Medicaid coverage for working families in '+ST[G.me.st].n);render()"],
    ]) {
      await p.evaluate(c => { try { eval(c) } catch (e) { } }, code).catch(() => { });
      await p.waitForTimeout(120);
      await p.screenshot({ path: path.join(out, `${w}-${name}.png`), fullPage: true }).catch(() => { });
    }
    if (errs.length) fs.writeFileSync(path.join(out, "errors.txt"), errs.join("\n"));
    await p.close();
  }
  await b.close();
  console.log("wrote " + WIDTHS.length + " widths to " + out + (errs.length ? " with " + errs.length + " errors" : ""));
})();
