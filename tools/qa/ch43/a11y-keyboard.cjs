"use strict";
// CH43 keyboard, focus-visible and axe audit for V8.3: Office plus all five National A screens at four desktop sizes.
// Checks rank-strip Enter/Space selection, Energy tabs, History timeline arrows/Home/End/Enter, focus indicators, axe 0.
// Usage: node tools/qa/ch43/a11y-keyboard.cjs [gameDir] [outputJson]
const fs = require("fs"), path = require("path"), { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const root = path.resolve(process.argv[2] || "dist/ChamberV83/Game");
const outFile = process.env.OUT || process.argv[3] || "docs/chamber-v83/keyboard.json";
const outDir = path.join(path.dirname(outFile), "keyboard");
const sizes = [[1280, 720, 1], [1440, 900, 1], [1920, 1080, 1], [2560, 1600, 1.25]];
const TABS = [["State", "nation"], ["Economy", "economy"], ["Energy", "energy"], ["Justice", "justice"], ["History", "history"]];
const fixture = `newGame({st:"OH",pt:"D",sd:5,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"office"});G.intro=0;G.inbox=[];for(let i=0;i<13;i++)tick(1);G.en=null;G.off=1;syncSeat();setExec("gov",G.me);G.cap=4;MN.on=0;Preview.theme="foundation";Preview.national="A";`;
(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const axeSrc = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
  const out = { schema: "federalis-ch43-keyboard/1", game: root, sizes, rows: [], failures: 0, axeViolations: 0, screenshots: [], limitations: ["Author-collected Playwright Chromium keyboard and axe checks on one machine with a fixed fixture; contrast is covered separately by contrast.cjs and compare.cjs."] };
  const browser = await chromium.launch({ headless: true });
  try {
    for (const [w, h, dpr] of sizes) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, offline: true });
      const p = await ctx.newPage(); p.setDefaultTimeout(20000);
      const errs = []; p.on("pageerror", e => errs.push(e.message));
      await p.goto(pathToFileURL(path.join(root, "index.html")).href + "?look=dusk");
      await p.evaluate(src => { const run = (0, eval)("(function(){" + src + "})"); run(); }, fixture);
      await p.addScriptTag({ content: axeSrc });
      await p.evaluate(async () => { tab = "Office"; render(); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); });
      const row = { size: [w, h, dpr], screens: {}, interactions: {}, failures: [] };
      async function screenAudit(key) {
        await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
        await p.keyboard.press("Tab");
        const res = await p.evaluate(async () => {
          const main = document.querySelector("main.view");
          const ar = await window.axe.run(main, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] } });
          const els = [...main.querySelectorAll('button,a,summary,select,input,textarea,[tabindex="0"],[role="button"]')].filter(el => {
            if (el.closest("svg") && el.tagName.toLowerCase() === "a") return false;
            const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
            return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none" && !el.disabled;
          });
          const uniq = [...new Set(els)];
          const bad = [], skipped = [];
          let visible = 0, tested = 0;
          for (const el of uniq) {
            el.focus({ preventScroll: true });
            if (document.activeElement !== el) { skipped.push({ tag: el.tagName, cls: String(el.className).slice(0, 40), txt: (el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 32), disabledAncestor: !!el.closest("[inert],[aria-hidden='true'],fieldset:disabled") }); continue; }
            tested++;
            const cs = getComputedStyle(el);
            const fv = el.matches(":focus-visible");
            const outline = cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0;
            const shadow = cs.boxShadow !== "none" && cs.boxShadow !== "";
            let ringSvg = false;
            if (el.classList.contains("nv-ev")) { const c = el.querySelector("circle"); if (c) { const ccs = getComputedStyle(c); ringSvg = ccs.stroke !== "none" && parseFloat(ccs.strokeWidth) > 0; } }
            if (fv && (outline || shadow || ringSvg)) visible++;
            else bad.push({ tag: el.tagName, cls: String(el.className).slice(0, 40), txt: (el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 32), fv, outline, shadow, ringSvg });
          }
          return { axe: ar.violations.map(v => ({ id: v.id, nodes: v.nodes.length, target: String(v.nodes[0].target) })), focusable: tested, focusVisible: visible, skipped: skipped.length, skippedSample: skipped.slice(0, 4), focusFailures: bad.slice(0, 5), focusFailureCount: bad.length };
        });
        row.screens[key] = res;
        out.axeViolations += res.axe.length;
        if (res.axe.length) row.failures.push(key + " axe: " + JSON.stringify(res.axe).slice(0, 200));
        if (res.focusable < 1) row.failures.push(key + " no focusable controls");
        if (res.focusFailureCount) row.failures.push(key + " focus indicator missing on " + res.focusFailureCount + ": " + JSON.stringify(res.focusFailures).slice(0, 300));
      }
      await screenAudit("Office");
      for (const [tabName, key] of TABS) {
        await p.evaluate(t => { tab = t; if (t === "History") HSUB = "world"; if (t === "Energy") ESUB = "st"; render(); }, tabName);
        await p.waitForTimeout(150);
        await screenAudit(key);
        if (key === "nation") {
          const r1 = await p.evaluate(() => { const btn = [...document.querySelectorAll(".nv-rk")].find(b => !b.classList.contains("on")); btn.focus(); return { target: btn.getAttribute("aria-label"), before: document.querySelector(".nv-rk.on")?.getAttribute("aria-label") }; });
          await p.keyboard.press("Enter"); await p.waitForTimeout(80);
          const afterEnter = await p.evaluate(() => ({ on: document.querySelector(".nv-rk.on")?.getAttribute("aria-label"), pressed: document.querySelector(".nv-rk[aria-pressed='true']")?.getAttribute("aria-label"), dossier: (document.querySelector(".nv-dossier, .nv-side")?.textContent || "").slice(0, 120) }));
          const r2 = await p.evaluate(() => { const btn = [...document.querySelectorAll(".nv-rk")].find(b => !b.classList.contains("on")); btn.focus(); return btn.getAttribute("aria-label"); });
          await p.keyboard.press("Space"); await p.waitForTimeout(80);
          const afterSpace = await p.evaluate(() => ({ on: document.querySelector(".nv-rk.on")?.getAttribute("aria-label"), pressed: document.querySelector(".nv-rk[aria-pressed='true']")?.getAttribute("aria-label") }));
          row.interactions.rankStrip = { enter: { target: r1.target, before: r1.before, ...afterEnter, pass: !!afterEnter.on && afterEnter.pressed === afterEnter.on && afterEnter.on.includes(r1.target) && r1.before !== afterEnter.on }, space: { target: r2, ...afterSpace, pass: !!afterSpace.on && afterSpace.pressed === afterSpace.on && afterSpace.on.includes(r2) } };
          if (!row.interactions.rankStrip.enter.pass) row.failures.push("rank-strip Enter failed " + JSON.stringify(row.interactions.rankStrip.enter));
          if (!row.interactions.rankStrip.space.pass) row.failures.push("rank-strip Space failed " + JSON.stringify(row.interactions.rankStrip.space));
        }
        if (key === "energy") {
          const tabs = await p.evaluate(() => [...document.querySelectorAll(".nv-energy button")].map(b => b.textContent.trim()).filter(t => ["Your grid", "The nation", "Policy"].includes(t)));
          await p.locator(".nv-energy button", { hasText: "The nation" }).first().focus();
          await p.keyboard.press("Enter"); await p.waitForTimeout(100);
          const nat = await p.evaluate(() => ({ esub: typeof ENSUB !== "undefined" ? ENSUB : window.ENSUB, pressed: [...document.querySelectorAll(".nv-energy button")].find(b => b.getAttribute("aria-pressed") === "true")?.textContent.trim(), map: !!document.querySelector(".nv-energy svg") }));
          await p.locator(".nv-energy button", { hasText: "Your grid" }).first().focus();
          await p.keyboard.press("Space"); await p.waitForTimeout(100);
          const grid = await p.evaluate(() => ({ esub: typeof ENSUB !== "undefined" ? ENSUB : window.ENSUB, pressed: [...document.querySelectorAll(".nv-energy button")].find(b => b.getAttribute("aria-pressed") === "true")?.textContent.trim(), stack: !!document.querySelector(".nv-energy svg.nv-stack"), legend: [...document.querySelectorAll(".nv-energy svg.nv-stack text.nv-end")].some(t => /Natural gas/.test(t.textContent)) }));
          row.interactions.energyTabs = { tabs, enterNation: { ...nat, pass: nat.esub === "map" && nat.pressed === "The nation" && nat.map }, spaceGrid: { ...grid, pass: grid.esub === "st" && grid.pressed === "Your grid" && grid.stack && grid.legend } };
          if (!row.interactions.energyTabs.enterNation.pass) row.failures.push("Energy tabs Enter failed " + JSON.stringify(row.interactions.energyTabs.enterNation));
          if (!row.interactions.energyTabs.spaceGrid.pass) row.failures.push("Energy tabs Space failed " + JSON.stringify(row.interactions.energyTabs.spaceGrid));
        }
        if (key === "history") {
          const start = await p.evaluate(() => ({ list: NVLIST.slice(), nvev: NVEV, tabStop: document.querySelector(".nv-ev[tabindex='0']")?.id || null, events: document.querySelectorAll(".nv-ev").length }));
          await p.locator(".nv-ev[tabindex='0']").focus();
          await p.keyboard.press("ArrowLeft"); await p.waitForTimeout(40);
          const left = await p.evaluate(() => ({ nvev: NVEV, active: document.activeElement.id, activeLabel: document.activeElement.getAttribute("aria-label") || "", pressed: document.querySelector(".nv-ev[aria-pressed='true']")?.id || null }));
          await p.keyboard.press("ArrowRight"); await p.waitForTimeout(40);
          const right = await p.evaluate(() => ({ nvev: NVEV, active: document.activeElement.id }));
          await p.keyboard.press("Home"); await p.waitForTimeout(40);
          const home = await p.evaluate(() => ({ nvev: NVEV, first: NVLIST[0], active: document.activeElement.id }));
          await p.keyboard.press("End"); await p.waitForTimeout(40);
          const end = await p.evaluate(() => ({ nvev: NVEV, last: NVLIST[NVLIST.length - 1], active: document.activeElement.id }));
          await p.keyboard.press("Enter"); await p.waitForTimeout(80);
          const closed = await p.evaluate(() => ({ nvev: NVEV, on: document.querySelectorAll(".nv-ev.on").length, card: !!document.querySelector(".nv-evc"), cap: document.querySelector(".nv-cap")?.textContent.trim() || "" }));
          await p.locator(".nv-ev[tabindex='0']").focus();
          await p.keyboard.press("Enter"); await p.waitForTimeout(80);
          const opened = await p.evaluate(() => ({ nvev: NVEV, on: document.querySelectorAll(".nv-ev.on").length, card: !!document.querySelector(".nv-evc"), text: (document.querySelector(".nv-evc p")?.textContent || "").trim().slice(0, 100) }));
          await p.keyboard.press("Enter"); await p.waitForTimeout(80);
          const closed2 = await p.evaluate(() => ({ nvev: NVEV, on: document.querySelectorAll(".nv-ev.on").length, card: !!document.querySelector(".nv-evc") }));
          const hres = { events: start.events, list: start.list.length, start: { nvev: start.nvev, tabStop: start.tabStop }, left: { ...left, pass: start.list.length >= 2 && left.nvev !== start.nvev && left.active === "nvev-" + left.nvev && left.pressed === "nvev-" + left.nvev }, right: { ...right, pass: right.active === "nvev-" + right.nvev }, home: { ...home, pass: home.nvev === home.first && home.active === "nvev-" + home.first }, end: { ...end, pass: end.nvev === end.last && end.active === "nvev-" + end.last }, close: { ...closed, pass: closed.nvev === 0 && closed.on === 0 && !closed.card }, open: { ...opened, pass: opened.nvev === end.last && opened.on === 1 && opened.card && opened.text.length > 0 }, closeAgain: { ...closed2, pass: closed2.nvev === 0 && closed2.on === 0 && !closed2.card } };
          row.interactions.timeline = hres;
          for (const [k, v] of Object.entries(hres)) if (v && typeof v === "object" && "pass" in v && !v.pass) row.failures.push("timeline " + k + " failed " + JSON.stringify(v).slice(0, 240));
          if (start.events < 2) row.failures.push("timeline has fewer than 2 events: " + start.events);
        }
      }
      if (w === 1440) {
        await p.evaluate(() => { tab = "History"; HSUB = "world"; render(); });
        await p.waitForTimeout(160);
        await p.locator(".nv-ev[tabindex='0']").focus();
        await p.keyboard.press("ArrowLeft"); await p.waitForTimeout(260);
        const shot = path.join(outDir, "1440-history-timeline-focus.jpg");
        await p.screenshot({ path: shot, type: "jpeg", quality: 88, animations: "disabled" });
        out.screenshots.push(path.relative(process.cwd(), shot).replace(/\\/g, "/"));
        await p.evaluate(() => { tab = "State"; render(); });
        await p.waitForTimeout(120);
        await p.locator(".nv-rk:not(.on)").first().focus();
        await p.keyboard.press("Tab"); await p.waitForTimeout(200);
        const shot2 = path.join(outDir, "1440-state-rank-focus.jpg");
        await p.screenshot({ path: shot2, type: "jpeg", quality: 88, animations: "disabled" });
        out.screenshots.push(path.relative(process.cwd(), shot2).replace(/\\/g, "/"));
      }
      if (errs.length) row.failures.push("page errors: " + errs.join(" | "));
      if (row.failures.length) out.failures++;
      out.rows.push(row);
      console.log(w + "x" + h, row.failures.length ? "FAIL " + row.failures.join("; ") : "ok",
        "focusable", Object.values(row.screens).map(x => x.focusVisible + "/" + x.focusable).join(","),
        "axe", Object.values(row.screens).reduce((a, x) => a + x.axe.length, 0));
      await ctx.close();
    }
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    fs.writeFileSync(outFile, JSON.stringify(out, null, 2) + "\n");
    console.log(JSON.stringify({ sizes: sizes.length, rows: out.rows.length, failures: out.failures, axeViolations: out.axeViolations }));
    if (out.failures || out.axeViolations) process.exitCode = 1;
  } finally { await browser.close(); }
})().catch(e => { console.error(e.stack || e); process.exit(1); });
