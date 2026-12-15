"use strict";
// Measures the baseline and the prototypes on the same seeded careers: render cost, heap, DOM size, text contrast,
// smallest text, visible content height under the sticky chrome, and interaction smoke tests. Usage: node tools/graphics/measure.js <out.json>
const { chromium } = require("playwright"), path = require("path"), fs = require("fs"), { pathToFileURL } = require("node:url");
const out = process.argv[2] || "measure.json", base = pathToFileURL(path.join(__dirname, "..", "..", "index.html")).href;
const SETUP = "newGame({st:'AL',pt:'R',sd:21,nm:'Dana Whitfield',ix:30,start:'office',pri:['edu','inf'],se:'comp'});G.intro=0;tick(3);if(G.en)G.en.seen=1;try{enClose()}catch(e){}tab='Office';render()";
const TABS = ["Office", "People", "Legislature", "Elections", "Economy", "News"];
function contrastProbe() { // WCAG contrast of every visible text element against its nearest opaque background
  const parse = c => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(",").map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 } };
  const lum = ({ r, g, b }) => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4) }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b) };
  const bgOf = e => { let c = { r: 0, g: 0, b: 0 }, stack = []; for (let n = e; n; n = n.parentElement) { const x = parse(getComputedStyle(n).backgroundColor); if (x && x.a > 0) { stack.push(x); if (x.a >= .98) break } } let base = { r: 13, g: 18, b: 26 }; for (let i = stack.length - 1; i >= 0; i--) { const s = stack[i]; base = { r: s.r * s.a + base.r * (1 - s.a), g: s.g * s.a + base.g * (1 - s.a), b: s.b * s.a + base.b * (1 - s.a) } } return base };
  let n = 0, fail = 0, worst = 99, worstTxt = "", under12 = 0, minFs = 99;
  for (const e of document.querySelectorAll("body *")) {
    if (!e.offsetParent && getComputedStyle(e).position !== "fixed") continue;
    if (![...e.childNodes].some(t => t.nodeType == 3 && t.textContent.trim())) continue;
    const cs = getComputedStyle(e), fg = parse(cs.color); if (!fg || cs.visibility === "hidden") continue;
    const bg = bgOf(e), l1 = lum({ r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a) }), l2 = lum(bg), cr = (Math.max(l1, l2) + .05) / (Math.min(l1, l2) + .05);
    const fs = parseFloat(cs.fontSize); n++; minFs = Math.min(minFs, fs); if (fs < 12) under12++;
    const big = fs >= 24 || (fs >= 18.66 && +cs.fontWeight >= 700); if (cr < (big ? 3 : 4.5)) { fail++; if (cr < worst) { worst = cr; worstTxt = e.textContent.trim().slice(0, 30) } }
  }
  return { texts: n, contrastFail: fail, worst: +worst.toFixed(2), worstTxt, under12, minFs };
}
(async () => {
  const b = await chromium.launch(), res = {};
  for (const v of ["", "a", "b"]) {
    const name = v || "baseline", ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }), p = await ctx.newPage(), errs = [];
    p.on("pageerror", e => errs.push(e.message)); p.on("console", m => m.type() == "error" && errs.push(m.text()));
    const cdp = await ctx.newCDPSession(p); await cdp.send("Performance.enable");
    await p.goto(base + (v ? "?proto=" + v : "")); await p.waitForTimeout(400); await p.evaluate(SETUP); await p.waitForTimeout(300);
    const r = { tabs: {} };
    for (const t of TABS) {
      await p.evaluate(t => { tab = t; PRO = null; render() }, t); await p.waitForTimeout(250);
      const timing = await p.evaluate(() => { const ts = []; for (let i = 0; i < 25; i++) { const t0 = performance.now(); render0(); ts.push(performance.now() - t0) } ts.sort((a, b) => a - b); return { median: +ts[12].toFixed(1), p95: +ts[23].toFixed(1) } });
      const heap = (await cdp.send("Performance.getMetrics")).metrics.find(m => m.name === "JSHeapUsedSize").value;
      const dom = await p.evaluate(() => document.querySelectorAll("*").length);
      const cr = await p.evaluate(`(${contrastProbe})()`);
      const chrome = await p.evaluate(() => { const bar = document.querySelector("#bar"), rb = document.querySelector(".top.dossier-ribbon"), nav = document.querySelector(".rail"); const fixedTop = [rb, nav].filter(e => e && ["fixed", "sticky"].includes(getComputedStyle(e).position)).map(e => e.getBoundingClientRect()); const top = fixedTop.length ? Math.max(...fixedTop.map(r => r.bottom)) : 0; return { top: Math.round(top), bar: Math.round(bar.getBoundingClientRect().height) } });
      r.tabs[t] = { render: timing, heapMB: +(heap / 1048576).toFixed(1), dom, ...cr, chrome };
    }
    // content visible at 1280x720 and at 200% zoom (640x360 CSS px)
    for (const [label, w, h] of [["1280x720", 1280, 720], ["zoom200", 640, 360]]) {
      await p.setViewportSize({ width: w, height: h }); await p.evaluate(() => { tab = "Office"; render() }); await p.waitForTimeout(300);
      r[label] = await p.evaluate(() => { const bar = document.querySelector("#bar").getBoundingClientRect(); const rb = document.querySelector(".top.dossier-ribbon").getBoundingClientRect(), rail = document.querySelector(".rail").getBoundingClientRect(); const sticky = e => ["fixed", "sticky"].includes(getComputedStyle(e).position); let top = 0; if (sticky(document.querySelector(".top.dossier-ribbon"))) top = Math.max(top, rb.bottom); if (sticky(document.querySelector(".rail")) && rail.height < innerHeight / 2) top = Math.max(top, rail.bottom); return { visibleContentPx: Math.round(innerHeight - top - bar.height), stickyTop: Math.round(top), bar: Math.round(bar.height), hScroll: document.documentElement.scrollWidth > innerWidth + 1 } });
    }
    await p.setViewportSize({ width: 1440, height: 900 });
    // interaction smoke: navigate by clicking, open a dossier, advance a quarter, keyboard focus is visible
    const smoke = {};
    await p.evaluate(() => { tab = "Office"; render() });
    const navBtn = p.locator('.nv[aria-label="People"]'); await navBtn.click(); await p.waitForTimeout(200); smoke.navPeople = await p.evaluate(() => tab === "People");
    await p.locator(".person-card").first().click(); await p.waitForTimeout(300); smoke.dossier = await p.evaluate(() => PRO !== null); await p.keyboard.press("Escape"); await p.waitForTimeout(150);
    const q0 = await p.evaluate(() => G.n.q); await p.click("#bar button.big"); await p.waitForTimeout(600); if (await p.locator(".night").count()) { try { await p.click("text=Skip to results", { timeout: 2500 }) } catch (e) {} try { await p.click("text=Continue", { timeout: 2500 }) } catch (e) {} } smoke.advance = await p.evaluate(q => G.n.q > q, q0);
    await p.evaluate(() => { document.activeElement && document.activeElement.blur() }); await p.keyboard.press("Tab"); await p.keyboard.press("Tab"); await p.keyboard.press("Tab");
    smoke.focusVisible = await p.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return false; const cs = getComputedStyle(e); return cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0 });
    r.smoke = smoke; r.errors = errs; res[name] = r; await ctx.close();
  }
  fs.writeFileSync(out, JSON.stringify(res, null, 1)); console.log(JSON.stringify(res, null, 1).slice(0, 200)); await b.close();
})();
