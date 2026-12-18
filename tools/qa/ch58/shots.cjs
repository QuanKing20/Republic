"use strict";
// CH58 before/after captures + geometry measurements. Usage: node shots.cjs <gameRoot> <outDir> <before|after> [query]
const fs = require("fs"), path = require("path");
const { SIZES, chromium, open, game, creator } = require("./common.cjs");
const [root, outDir, label, extra = ""] = [path.resolve(process.argv[2]), path.resolve(process.argv[3]), process.argv[4], process.argv[5] || ""];
fs.mkdirSync(outDir, { recursive: true });
const q = extra;
const SCREENS = [["News", "press"], ["Executive", "executive"], ["Draft", "drafting"]];
(async () => {
  const b = await chromium.launch(); const m = [];
  for (const [w, h, dpr] of SIZES) {
    for (const [tabName, id] of SCREENS) {
      const p = await open(b, root, w, h, dpr, "?look=dusk&theme=foundation" + q); await game(p, tabName);
      const geo = await p.evaluate(id => {
        const r = {};
        if (id === "press") { r.ordinals = [...document.querySelectorAll(".mp-no,.ca-story-no")].map(e => { const b = e.getBoundingClientRect(), cs = getComputedStyle(e), lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2, inner = b.height - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom); return [e.textContent, +b.width.toFixed(1), Math.round(inner / lh)]; }); r.wrapped = r.ordinals.filter(o => o[2] > 1).length; }
        if (id === "executive") { const s = [...document.querySelectorAll(".cir-exec-record > section")].find(x => /Before the court/.test(x.textContent)); r.court = s ? { text: s.innerText, items: s.querySelectorAll("li").length } : null; }
        if (id === "drafting") { const a = [...document.querySelectorAll("button")].find(e => /Analyze bill/.test(e.textContent)), f = document.querySelector(".foot"), br = a.getBoundingClientRect(); r.analyze = { top: +br.top.toFixed(1), bottom: +br.bottom.toFixed(1), footTop: +f.getBoundingClientRect().top.toFixed(1), clear: br.bottom <= f.getBoundingClientRect().top + 0.5 }; }
        return r;
      }, id);
      const el = tabName === "Executive" ? await p.evaluate(() => { const s = document.querySelector(".cir-exec-record"); if (s) s.scrollIntoView({ block: "center" }); return !!s; }) : 0;
      await p.waitForTimeout(150);
      await p.mouse.move(w - 2, h - 2); await p.screenshot({ path: path.join(outDir, `${label}-${id}-${w}x${h}.png`) });
      m.push({ label, id, size: `${w}x${h}`, ...geo, errors: p.errs.length }); await p.context().close();
    }
  }
  // creator at four desktop sizes and 200% emulation (Review step, portrait chosen)
  for (const [w, h, dpr, tag] of [...SIZES.map(s => [...s, null]), [720, 450, 2, "200pct-1440x900"], [640, 360, 2, "200pct-1280x720"], [960, 540, 2, "200pct-1920x1080"]]) {
    const p = await open(b, root, w, h, dpr, "?ch42=off" + q); await creator(p);
    await p.locator("#pfg button.pfo").nth(1).click(); await p.waitForTimeout(200);
    for (let i = 0; i < 5; i++) { if (i === 1) await p.fill("#ng-nm", "Dana Whitfield"); await p.locator("#wnext").click(); await p.waitForTimeout(160); }
    await p.mouse.move(w - 2, h - 2); await p.waitForTimeout(200);
    const geo = await p.evaluate(() => {
      const btn = [...document.querySelectorAll(".op-route button")].map(e => { const r = e.getBoundingClientRect(); return { t: e.textContent.trim(), l: +r.left.toFixed(1), r: +r.right.toFixed(1), top: +r.top.toFixed(1), h: +r.height.toFixed(1) }; });
      const touching = btn.filter((x, i) => btn[i + 1] && Math.abs(btn[i + 1].top - x.top) < 2 && Math.abs(btn[i + 1].l - x.r) < 0.5).length;
      const dts = [...document.querySelectorAll("#pv dl dt")].map(e => ({ t: e.textContent, h: +e.getBoundingClientRect().height.toFixed(1), lh: parseFloat(getComputedStyle(e).lineHeight) || 0 }));
      return { buttons: btn, touching, dtWrapped: dts.filter(d => d.h > (d.lh || 20) * 1.6).map(d => d.t), dts };
    });
    const f = path.join(outDir, `${label}-creator-${tag || `${w}x${h}`}.png`);
    await p.screenshot({ path: f });
    await p.evaluate(() => { for (const e of [document.scrollingElement, ...document.querySelectorAll(".op,.op-stage,.op-C,#app,body")]) if (e) e.scrollTop = e.scrollHeight; window.scrollTo(0, 1e6); }); await p.waitForTimeout(200);
    await p.screenshot({ path: f.replace(".png", "-bottom.png") });
    m.push({ label, id: "creator", size: tag || `${w}x${h}`, ...geo, errors: p.errs.length }); await p.context().close();
  }
  fs.writeFileSync(path.join(outDir, `${label}-measurements.json`), JSON.stringify(m, null, 1));
  console.log("errors:", m.reduce((a, x) => a + x.errors, 0), "shots", m.length);
  await b.close();
})();
