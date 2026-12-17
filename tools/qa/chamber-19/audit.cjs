"use strict";
// Chamber 19: actual-pixel contrast, layout, interaction and timing audit of the five national screens.
// Contrast: the page is rendered with every text transparent, the pixels under each text box are sampled (median of the box), and the
// computed text colour (with inherited opacity) is compared with that real background by WCAG 2 relative luminance.
// Usage: node tools/qa/chamber-19/audit.cjs [outdir] [variant 1|2]
const { chromium } = require("playwright"), fs = require("fs"), path = require("path"), { decode } = require("../visual/png.js");
const out = process.argv[2] || "qa/chamber-19", variant = process.argv[3] || "1";
const SIZES = [[1280, 720], [1440, 900], [1920, 1080], [2560, 1440]];
const ROLES = { legislator: "", governor: "G.off=1;syncSeat();setExec('gov',G.me)", president: "G.off=2;syncSeat();setExec('pres',G.me)" };
const SCREENS = [["State", "Nation"], ["Economy", "Economy"], ["Energy", "Energy"], ["Justice", "Justice"], ["History", "History"]];
fs.mkdirSync(out, { recursive: true });
const lin = c => { c /= 255; return c <= .03928 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); };
const lum = ([r, g, b]) => .2126 * lin(r) + .7152 * lin(g) + .0722 * lin(b);
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const median = a => a.slice().sort((p, q) => p - q)[a.length >> 1];
(async () => {
  const b = await chromium.launch(), man = [], fails = [];
  for (const [W, H] of SIZES) for (const [role, code] of Object.entries(ROLES)) {
    const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 }), errs = [];
    p.on("pageerror", e => errs.push(e.message)); p.on("console", m => { if (m.type() === "error") errs.push(m.text()); });
    await p.goto("file://" + path.resolve("index.html") + "?nat=" + variant); await p.waitForTimeout(300);
    await p.evaluate(c => { const cfg = Object.assign(NGD(), { sd: 21, nm: "Dana Whitfield", st: "OH", pt: "D" }); MN.on = 0; newGame(cfg); if (c) (0, eval)(c); for (let i = 0; i < 5; i++) nq(1); render(); }, code);
    for (const [tab, label] of SCREENS) {
      await p.evaluate(t => { tab = t; HSUB = "world"; PRO = null; render(); }, tab); await p.waitForTimeout(200);
      const ms = await p.evaluate(() => { const t0 = performance.now(); for (let i = 0; i < 10; i++) render(); return (performance.now() - t0) / 10; });
      // collect text boxes inside the screen, scrolled into one tall viewport so a single screenshot covers them
      const hgt = await p.evaluate(() => (document.querySelector(".shell > .main") || document.querySelector("main.view")).scrollHeight);
      await p.setViewportSize({ width: W, height: Math.min(6000, Math.max(H, hgt + 120)) }); await p.waitForTimeout(120);
      const boxes = await p.evaluate(() => {
        const root = document.querySelector("main.view .nvr") || document.querySelector("main.view"), res = [];
        const eff = e => { let o = 1; for (let n = e; n && n.nodeType === 1; n = n.parentElement) o *= +getComputedStyle(n).opacity; return o; };
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        for (let t; (t = walker.nextNode());) {
          if (!t.textContent.trim()) continue; const e = t.parentElement; if (e.closest("details:not([open]) .nv-scroll,script,style,title")) continue;
          const cs = getComputedStyle(e); if (cs.visibility === "hidden" || cs.display === "none") continue;
          const r = document.createRange(); r.selectNodeContents(t); const bb = r.getBoundingClientRect(); if (bb.width < 2 || bb.height < 2) continue;
          const svg = e.closest("svg"), fillv = svg ? cs.fill : cs.color, m = /rgba?\(([^)]+)\)/.exec(fillv); if (!m) continue; const c = m[1].split(/[ ,\/]+/).map(Number);
          const a = (c.length > 3 ? c[3] : 1) * eff(e), fs = parseFloat(cs.fontSize) * (svg ? (svg.getBoundingClientRect().width / (svg.viewBox.baseVal.width || svg.getBoundingClientRect().width)) : 1), bold = +cs.fontWeight >= 700;
          res.push({ x: bb.left + scrollX, y: bb.top + scrollY, w: bb.width, h: bb.height, fg: c.slice(0, 3), a, fs, bold, txt: t.textContent.trim().slice(0, 30) });
          e.dataset.nvq = "1";
        }
        const st = document.createElement("style"); st.id = "nvq-hide"; st.textContent = "main.view *{color:transparent!important;text-shadow:none!important;-webkit-text-fill-color:transparent!important}main.view svg text,main.view svg tspan{fill:transparent!important;stroke:transparent!important}"; document.head.appendChild(st);
        return res;
      });
      const img = decode(await p.screenshot({ type: "png", fullPage: false })); await p.evaluate(() => document.getElementById("nvq-hide").remove());
      let worst = 99, n = 0, low = [];
      for (const bx of boxes) {
        const x0 = Math.max(0, Math.floor(bx.x)), y0 = Math.max(0, Math.floor(bx.y)), x1 = Math.min(img.w - 1, Math.ceil(bx.x + bx.w)), y1 = Math.min(img.h - 1, Math.ceil(bx.y + bx.h)); if (x1 <= x0 || y1 <= y0) continue;
        const R = [], G = [], Bl = []; const sx = Math.max(1, Math.floor((x1 - x0) / 24)), sy = Math.max(1, Math.floor((y1 - y0) / 8));
        for (let y = y0; y <= y1; y += sy) for (let x = x0; x <= x1; x += sx) { const o = (y * img.w + x) * 4; R.push(img.data[o]); G.push(img.data[o + 1]); Bl.push(img.data[o + 2]); }
        const bg = [median(R), median(G), median(Bl)], fg = bx.fg.map((v, i) => Math.round(v * bx.a + bg[i] * (1 - bx.a))), cr = ratio(fg, bg), large = bx.fs >= 24 || (bx.fs >= 18.66 && bx.bold), need = large || bx.txt === "■" ? 3 : 4.5; // the swatch glyph is a graphic (WCAG 1.4.11: 3:1)
        n++; worst = Math.min(worst, cr); if (cr < need) low.push({ txt: bx.txt, cr: +cr.toFixed(2), need, fg: fg.join(","), bg: bg.join(",") });
      }
      const m = await p.evaluate(() => { const v = document.querySelector("main.view"), sc = document.querySelector(".shell > .main") || v;
        const bad = [...v.querySelectorAll("*")].filter(e => e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflowX === "visible" && e.clientWidth > 0 && !e.closest("svg") && e.tagName !== "HTML").length;
        // SVG text overlap: any two text boxes that intersect
        const tx = [...v.querySelectorAll("svg text")].map(t => ({ t: t.textContent, r: t.getBoundingClientRect() })).filter(o => o.r.width > 0);
        let overlaps = []; for (let i = 0; i < tx.length; i++) for (let j = i + 1; j < tx.length; j++) { const a = tx[i].r, b = tx[j].r, ix = Math.min(a.right, b.right) - Math.max(a.left, b.left), iy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top); if (ix > 2 && iy > 3 && tx[i].t.trim() && tx[j].t.trim()) overlaps.push(tx[i].t.trim() + " | " + tx[j].t.trim()); }
        const tiny = [...v.querySelectorAll("svg text")].filter(t => { const r = t.getBoundingClientRect(), s = t.ownerSVGElement, k = s.getBoundingClientRect().width / (s.viewBox.baseVal.width || 1); return r.width > 0 && parseFloat(getComputedStyle(t).fontSize) * k < 10; }).length;
        return { docOverflow: sc.scrollWidth > sc.clientWidth + 2, overflowing: bad, svgTextOverlaps: overlaps.slice(0, 6), tinySvgText: tiny }; });
      await p.setViewportSize({ width: W, height: H });
      const f = `${role}-${label}-${W}x${H}.jpg`; await p.screenshot({ path: path.join(out, f), type: "jpeg", quality: 80 });
      const row = { file: f, role, screen: label, w: W, h: H, renderMs: +ms.toFixed(1), textBoxes: n, worstContrast: +worst.toFixed(2), lowContrast: low.slice(0, 8), ...m, errors: errs.slice() }; man.push(row);
      if (low.length || m.svgTextOverlaps.length || m.docOverflow || m.overflowing || errs.length) fails.push(row);
    }
    await p.close();
  }
  fs.writeFileSync(path.join(out, "manifest.json"), JSON.stringify(man, null, 1));
  console.log(man.length + " frames; text boxes checked " + man.reduce((a, x) => a + x.textBoxes, 0) + "; worst contrast " + Math.min(...man.map(x => x.worstContrast)) + "; max render ms " + Math.max(...man.map(x => x.renderMs)) + "; frames with findings " + fails.length);
  for (const f of fails.slice(0, 12)) console.log(f.file, JSON.stringify({ low: f.lowContrast.slice(0, 3), ov: f.svgTextOverlaps.slice(0, 3), docOverflow: f.docOverflow, overflowing: f.overflowing, errors: f.errors.slice(0, 2) }));
  await b.close(); process.exit(fails.length ? 1 : 0);
})();
