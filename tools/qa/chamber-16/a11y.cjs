"use strict";
// Chamber 16 keyboard and semantics check: names on every control, Enter/Space selection, zoom (200%) reflow, reduced motion.
const { chromium } = require("playwright"), path = require("path"), fs = require("fs");
const out = process.argv[2] || "qa/chamber-16/a11y.json";
(async () => {
  const b = await chromium.launch(), res = [];
  for (const [vw, vh, tag] of [[1440, 900, "100%"], [720, 450, "200% of 1440"], [640, 360, "200% of 1280"]]) {
    const p = await b.newPage({ viewport: { width: vw, height: vh }, reducedMotion: "reduce" });
    await p.goto("file://" + path.resolve("index.html") + "?nat=2"); await p.waitForTimeout(300);
    await p.evaluate(() => { const c = Object.assign(NGD(), { sd: 21, nm: "Dana Whitfield", st: "OH", pt: "D" }); MN.on = 0; newGame(c); for (let i = 0; i < 5; i++) nq(1); render(); });
    for (const t of ["State", "Economy", "Energy", "Justice", "History"]) {
      await p.evaluate(t => { tab = t; HSUB = "world"; render(); }, t); await p.waitForTimeout(150);
      const r = await p.evaluate(() => { const v = document.querySelector("main.view"), ctl = [...v.querySelectorAll("button,[role=button],input,select")];
        const unnamed = ctl.filter(e => !(e.getAttribute("aria-label") || e.textContent.trim() || e.getAttribute("title") || (e.closest("label")&&e.closest("label").textContent.trim()) || e.getAttribute("placeholder"))).length;
        const notKey = [...v.querySelectorAll("[role=button]")].filter(e => e.tabIndex < 0 && !e.parentElement.querySelector('[role=button][tabindex="0"]')).length; // roving tabindex: one stop per group is correct
        const sc = document.querySelector(".shell > .main") || v; return { controls: ctl.length, unnamed, notKeyboard: notKey, hScroll: sc.scrollWidth > sc.clientWidth + 2, svgImgNoLabel: [...v.querySelectorAll("svg[role=img]")].filter(s => !s.getAttribute("aria-label")).length }; });
      res.push({ zoom: tag, screen: t, ...r });
    }
    if (vw === 1440) {
      await p.evaluate(() => { tab = "State"; render(); }); await p.waitForTimeout(150);
      const before = await p.evaluate(() => SSEL);
      await p.focus('.nv-tile[aria-label*="Texas"]'); await p.keyboard.press("Enter"); await p.waitForTimeout(150);
      res.push({ check: "Enter on a focused tile selects that state", before, after: await p.evaluate(() => SSEL), ok: await p.evaluate(() => SSEL === "TX") });
      await p.focus('.nv-tile[aria-label*="Iowa"]'); await p.keyboard.press("Space"); await p.waitForTimeout(150);
      res.push({ check: "Space selects", ok: await p.evaluate(() => SSEL === "IA") });
    }
    await p.close();
  }
  fs.writeFileSync(out, JSON.stringify(res, null, 1));
  const bad = res.filter(r => r.unnamed || r.notKeyboard || r.hScroll || r.svgImgNoLabel || r.ok === false);
  console.log(res.length + " checks; failures: " + bad.length); if (bad.length) console.log(JSON.stringify(bad)); await b.close(); process.exit(bad.length ? 1 : 0);
})();
