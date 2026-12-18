"use strict";
// Usage: NODE_PATH=<dir with axe-core> node verify.cjs <gameRoot> <out.json>
const fs = require("fs"), path = require("path");
const { SIZES, chromium, open, game } = require("./common.cjs");
const axeSrc = fs.readFileSync((process.env.AXE||require.resolve("axe-core/axe.min.js")), "utf8");
const root = path.resolve(process.argv[2]), out = process.argv[3];
const TABS = ["Justice", "Economy", "Energy", "History", "Stories", "Laws"];
(async () => {
  const b = await chromium.launch(), R = { axe: [], parity: [], keyboard: [], zoom: [], actions: [] };
  for (const mode of ["dense", "sparse"]) for (const t of TABS) {
    // axe + state parity (G json and rnd stream before/after rendering with the overlay on vs off)
    const snap = async on => { const p = await open(b, root, 1440, 900, 1, "?look=dusk&theme=foundation&ch59=" + (on ? "on" : "off")); await game(p, t, mode);
      const s = await p.evaluate(() => JSON.stringify(G).length + ":" + JSON.stringify(G).split("").reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7) + ":" + rnd());
      let v = null; if (on) { await p.evaluate(src => (0, eval)(src), axeSrc); v = await p.evaluate(async () => { const r = await axe.run(document.querySelector("#main-content")); return r.violations.map(x => ({ id: x.id, impact: x.impact, n: x.nodes.length })); }); }
      const errs = p.errs.length; await p.context().close(); return { s, v, errs }; };
    const off = await snap(false), on = await snap(true);
    R.parity.push({ mode, tab: t, same: off.s === on.s, off: off.s, on: on.s });
    R.axe.push({ mode, tab: t, violations: on.v, errors: on.errs });
  }
  // actions: every button/input present with off is present with on (same labels, same count)
  for (const mode of ["dense", "sparse"]) for (const t of TABS) {
    const lab = async on => { const p = await open(b, root, 1440, 900, 1, "?look=dusk&theme=foundation&ch59=" + (on ? "on" : "off")); await game(p, t, mode);
      const l = await p.evaluate(() => [...document.querySelectorAll("#main-content button,#main-content input,#main-content select,#main-content summary,#main-content a")].filter(e => !e.hidden).map(e => (e.textContent || e.getAttribute("aria-label") || e.id || "").trim().replace(/\s+/g, " ")).sort());
      await p.context().close(); return l; };
    const a = await lab(false), c = await lab(true);
    const missing = a.filter(x => { const i = c.indexOf(x); if (i < 0) return true; c.splice(i, 1); return false; });
    R.actions.push({ mode, tab: t, controlsOff: a.length, missingWithOn: missing });
  }
  // keyboard: tab through Stories sparse and Laws sparse; the new buttons must be reachable and show a focus ring; Enter must navigate
  for (const [t, label, dest] of [["Stories", "Draft a bill", "Draft"], ["Laws", "Draft a bill", "Draft"]]) {
    const p = await open(b, root, 1440, 900, 1, "?look=dusk&theme=foundation&ch59=on"); await game(p, t, "sparse");
    let reached = false, ring = false;
    for (let i = 0; i < 60 && !reached; i++) { await p.keyboard.press("Tab"); const r = await p.evaluate(() => { const e = document.activeElement; return { t: e.textContent.trim(), o: getComputedStyle(e).outlineStyle + getComputedStyle(e).outlineWidth + getComputedStyle(e).boxShadow }; }); if (r.t === label) { reached = true; ring = !/^none0px/.test(r.o) || /rgb/.test(r.o); } }
    let nav = null; if (reached) { await p.keyboard.press("Enter"); await p.waitForTimeout(300); nav = await p.evaluate(() => tab); }
    R.keyboard.push({ tab: t, label, reached, focusRing: ring, afterEnterTab: nav, ok: reached && nav === dest }); await p.context().close();
  }
  // zoom emulation: 200% = half CSS viewport at DSF 2; check no horizontal overflow of the main column
  for (const [w, h, d, tag] of [[1152, 576, 1.25, "125%@1440x720"], [960, 600, 1.5, "150%@1440x900"], [720, 450, 2, "200%@1440x900"], [960, 540, 2, "200%@1920x1080"]]) for (const t of TABS) {
    const p = await open(b, root, w, h, d, "?look=dusk&theme=foundation&ch59=on"); await game(p, t, "dense");
    const o = await p.evaluate(() => { const m = document.querySelector("#main-content"); return { sw: m.scrollWidth, cw: m.clientWidth }; });
    R.zoom.push({ tag, tab: t, overflowPx: o.sw - o.cw, emulated: true }); await p.context().close();
  }
  // shell: full-document axe (label-content-name-mismatch, landmark-unique, region) and the Designs dialog colour contrast, off vs on; real keyboard + click on the decisions button
  R.shell = [];
  for (const on of [false, true]) {
    const p = await open(b, root, 1440, 900, 1, "?look=dusk&theme=foundation&ch59=" + (on ? "on" : "off")); await game(p, "Office", "dense");
    await p.evaluate(src => (0, eval)(src), axeSrc);
    const doc = await p.evaluate(async () => (await axe.run(document, { runOnly: ["label-content-name-mismatch", "landmark-unique", "region"] })).violations.map(v => v.id + ":" + v.nodes.length));
    await p.evaluate(() => Preview.open()); await p.waitForTimeout(250);
    const dlg = await p.evaluate(async () => (await axe.run(document.querySelector("dialog"), { runOnly: ["color-contrast"] })).violations.map(v => v.id + ":" + v.nodes.length + ":" + v.nodes[0].any[0].message.slice(0, 60)));
    await p.evaluate(() => document.querySelector("dialog").close());
    await p.focus("button.dec"); const focused = await p.evaluate(() => document.activeElement.className);
    await p.keyboard.press("Enter"); await p.waitForTimeout(250); const afterKey = await p.evaluate(() => tab);
    await p.evaluate(() => { tab = "Stories"; render(); }); await p.waitForTimeout(200);
    const box = await p.locator("button.dec").boundingBox(); await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2); await p.waitForTimeout(250);
    const afterClick = await p.evaluate(() => tab);
    R.shell.push({ overlay: on ? "on" : "off", documentViolations: doc, designsDialog: dlg, decFocusable: /dec/.test(focused), keyboardOpensDesk: afterKey === "Office", clickOpensDesk: afterClick === "Office" }); await p.context().close();
  }
  fs.writeFileSync(out, JSON.stringify(R, null, 1));
  console.log("axe violations", R.axe.reduce((a, x) => a + (x.violations || []).length, 0), "parity", R.parity.every(x => x.same), "missing", R.actions.reduce((a, x) => a + x.missingWithOn.length, 0), "kbd", R.keyboard.map(k => k.ok), "shell", JSON.stringify(R.shell), "overflow>2", R.zoom.filter(z => z.overflowPx > 2).length);
  await b.close();
})();
