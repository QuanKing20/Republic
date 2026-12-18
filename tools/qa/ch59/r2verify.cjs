"use strict";
// CH59-R2 interaction, accessibility and parity evidence for variants A and B. Usage: AXE=<axe.min.js> node r2verify.cjs <root> <out.json>
const fs = require("fs"), path = require("path");
const { chromium, open, game } = require("./common.cjs");
const axeSrc = fs.readFileSync(process.env.AXE, "utf8");
const root = path.resolve(process.argv[2]), out = process.argv[3], R = { axe: [], parity: [], actions: [], interaction: [], cycle: null, shell: [] };
const TABS = ["Economy", "Energy", "History"];
(async () => {
  const b = await chromium.launch();
  for (const v of ["A", "B"]) for (const mode of ["dense", "sparse"]) for (const t of TABS) {
    const snap = async q => { const p = await open(b, root, 1440, 900, 1, "?look=dusk&theme=foundation" + q); await game(p, t, mode);
      const s = await p.evaluate(() => { const j = JSON.stringify(G); return j.length + ":" + j.split("").reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7) + ":" + rnd(); });
      const ctl = await p.evaluate(() => [...document.querySelectorAll("#main-content button,#main-content input,#main-content select,#main-content summary,#main-content a")].filter(e => !e.hidden).map(e => (e.textContent || e.getAttribute("aria-label") || e.id || "").trim().replace(/\s+/g, " ")).sort());
      let ax = null; if (q.includes("ch59v")) { await p.evaluate(src => (0, eval)(src), axeSrc); ax = await p.evaluate(async () => (await axe.run(document)).violations.map(x => x.id + ":" + x.nodes.length)); }
      const e = p.errs.length; await p.context().close(); return { s, ctl, ax, e }; };
    const off = await snap("&ch59=off"), on = await snap("&ch59=on&ch59v=" + v);
    R.parity.push({ variant: v, mode, tab: t, same: off.s === on.s });
    R.axe.push({ variant: v, mode, tab: t, violations: on.ax, errors: on.e });
    const c = on.ctl.slice(), missing = off.ctl.filter(x => { const i = c.indexOf(x); if (i < 0) return true; c.splice(i, 1); return false; });
    R.actions.push({ variant: v, mode, tab: t, controlsOff: off.ctl.length, missingWithVariant: missing });
  }
  // real interactions on A and B (dense)
  for (const v of ["A", "B"]) {
    const p = await open(b, root, 1440, 900, 1, "?look=dusk&theme=foundation&ch59=on&ch59v=" + v); await game(p, "Economy", "dense");
    const r = {}; 
    const sub = p.locator(".subnav button").nth(1); await sub.click(); await p.waitForTimeout(300); r.economySubnavYourState = await p.evaluate(() => document.querySelector(".subnav button.on").textContent.trim());
    await p.locator(".subnav button").nth(0).click(); await p.waitForTimeout(250);
    await p.evaluate(() => { tab = "Energy"; render(); }); await p.waitForTimeout(300);
    await p.locator(".subnav button").nth(2).click(); await p.waitForTimeout(300); r.energySubnavPolicy = await p.evaluate(() => document.querySelector(".subnav button.on").textContent.trim());
    await p.evaluate(() => { tab = "History"; render(); }); await p.waitForTimeout(300);
    await p.fill("#vq", "Tax"); await p.waitForTimeout(250); r.historyVoteSearchRows = await p.evaluate(() => document.querySelectorAll("#vrl .vr").length);
    r.historyTimelineItems = await p.evaluate(() => [...document.querySelectorAll("ol.career-timeline li")].map(l => l.textContent.trim().replace(/\s+/g, " ")));
    r.keyboardTabsReachSubnav = await (async () => { await p.evaluate(() => { tab = "Economy"; render(); }); await p.waitForTimeout(250); await p.focus(".subnav button.on"); await p.keyboard.press("Tab"); return p.evaluate(() => /subnav/.test(document.activeElement.parentElement.className) || document.activeElement.tagName); })();
    r.errors = p.errs.length; R.interaction.push({ variant: v, ...r }); await p.context().close();
  }
  // Alt+Shift+H cycles R1 -> A -> B -> R1 and keeps the game state
  { const p = await open(b, root, 1440, 900, 1, "?look=dusk&theme=foundation&ch59=on"); await game(p, "Energy", "dense");
    const seq = [], before = await p.evaluate(() => JSON.stringify(G).length);
    for (let i = 0; i < 3; i++) { await p.keyboard.press("Alt+Shift+H"); await p.waitForTimeout(350); seq.push(await p.evaluate(() => document.documentElement.dataset.ch59v || "R1")); }
    R.cycle = { sequence: seq, stateUnchanged: before === await p.evaluate(() => JSON.stringify(G).length), errors: p.errs.length }; await p.context().close(); }
  // default-off: variant parameter alone changes nothing without ch59=on
  { const p = await open(b, root, 1440, 900, 1, "?look=dusk&theme=foundation&ch59v=A"); await game(p, "Economy", "dense");
    R.defaultOff = await p.evaluate(() => ({ ch59: document.documentElement.dataset.ch59 || null, ch59v: document.documentElement.dataset.ch59v || null, wrappers: document.querySelectorAll(".ch59-etop").length })); await p.context().close(); }
  fs.writeFileSync(out, JSON.stringify(R, null, 1));
  console.log("axe", R.axe.reduce((a, x) => a + (x.violations || []).length, 0), "parity", R.parity.every(x => x.same), "missing", R.actions.reduce((a, x) => a + x.missingWithVariant.length, 0), "cycle", JSON.stringify(R.cycle), "defaultOff", JSON.stringify(R.defaultOff));
  await b.close();
})();
