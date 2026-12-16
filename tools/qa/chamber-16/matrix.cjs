"use strict";
// Chamber 16 matrix: four desktop sizes x roles x screens. Writes JPEG screenshots and a manifest (overflow, errors, render time).
// Usage: node tools/qa/chamber-16/matrix.cjs [outdir] [variant]
const { chromium } = require("playwright"), fs = require("fs"), path = require("path");
const out = process.argv[2] || "qa/chamber-16", variant = process.argv[3] || "1";
const SIZES = [[1280, 720], [1440, 900], [1920, 1080], [2560, 1440]];
const ROLES = { legislator: "", governor: "G.off=1;syncSeat();setExec('gov',G.me)", president: "G.off=2;syncSeat();setExec('pres',G.me)" };
const SCREENS = [["State", "Nation"], ["Economy", "Economy"], ["Energy", "Energy"], ["Justice", "Justice"], ["History", "History"]];
fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch(), man = [];
  for (const [W, H] of SIZES) for (const [role, code] of Object.entries(ROLES)) {
    const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 }), errs = [];
    p.on("pageerror", e => errs.push(e.message)); p.on("console", m => { if (m.type() === "error") errs.push(m.text()); });
    await p.goto("file://" + path.resolve("index.html") + "?nat=" + variant); await p.waitForTimeout(300);
    await p.evaluate(c => { const cfg = Object.assign(NGD(), { sd: 21, nm: "Dana Whitfield", st: "OH", pt: "D" }); MN.on = 0; newGame(cfg); if (c) (0, eval)(c); for (let i = 0; i < 5; i++) nq(1); render(); }, code);
    await p.waitForTimeout(400);
    for (const [tab, label] of SCREENS) {
      await p.evaluate(t => { tab = t; HSUB = "world"; PRO = null; render(); }, tab); await p.waitForTimeout(250);
      const m = await p.evaluate(() => { const v = document.querySelector("main.view"), sc = document.querySelector(".shell > .main") || v; const t0 = performance.now(); for (let i = 0; i < 10; i++) render(); const ms = (performance.now() - t0) / 10;
        const bad = [...v.querySelectorAll("*")].filter(e => e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflowX === "visible" && e.clientWidth > 0 && !e.closest("svg") && e.tagName !== "HTML").length;
        const tiny = [...v.querySelectorAll("svg text")].filter(t => { const r = t.getBoundingClientRect(), fs = parseFloat(getComputedStyle(t).fontSize) * (r.width / (t.getComputedTextLength ? Math.max(1, t.getComputedTextLength()) : r.width)); return r.width > 0 && fs < 9; }).length;
        return { ms: +ms.toFixed(1), docOverflow: sc.scrollWidth > sc.clientWidth + 2, overflowing: bad, tinySvgText: tiny, height: sc.scrollHeight }; });
      const f = `${role}-${label}-${W}x${H}.jpg`; await p.screenshot({ path: path.join(out, f), type: "jpeg", quality: 82 });
      man.push({ file: f, role, screen: label, w: W, h: H, ...m, errors: errs.slice() });
    }
    await p.close();
  }
  fs.writeFileSync(path.join(out, "manifest.json"), JSON.stringify(man, null, 1));
  const bad = man.filter(x => x.errors.length || x.docOverflow);
  console.log(man.length + " frames; page errors/overflow: " + bad.length + "; max render ms " + Math.max(...man.map(x => x.ms)) + "; tiny svg text frames: " + man.filter(x => x.tinySvgText).length);
  await b.close(); process.exit(bad.length ? 1 : 0);
})();
