"use strict";
// CHAMBER 18 V8 — 200% browser-zoom emulation (half CSS viewport at 2x device scale):
// national A/B screens at the four desktop sizes, Night B, and the Designs dialog.
const { chromium } = require("playwright"), path = require("path"), fs = require("fs"), { pathToFileURL } = require("url");
const root = path.join(__dirname, "..", "..", "..", "dist", "ChamberV83", "Game");
const OLog = process.env.LOG || "docs/chamber-v83/zoom.json";
const sizes = [[1280, 720], [1440, 900], [1920, 1080], [2560, 1600]];
const tabs = ["State", "Economy", "Energy", "Justice", "History"];
(async () => {
  const out = { schema: "federalis-comparison-zoom-v8_3", emulation: "200% zoom: CSS viewport = half desktop size, deviceScaleFactor 2", sizes: [], screens: [], failures: 0, errors: [] };
  const browser = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    for (const [w, h] of sizes) {
      const p = await browser.newPage({ viewport: { width: w / 2, height: h / 2 }, deviceScaleFactor: 2, offline: true });
      p.setDefaultTimeout(15000);
      p.on("pageerror", e => out.errors.push(w + " pageerror: " + e.message));
      p.on("console", m => { if (m.type() === "error") out.errors.push(w + " console: " + m.text().slice(0, 180)); });
      p.on("request", r => { if (/^https?:/.test(r.url())) out.errors.push(w + " remote: " + r.url()); });
      await p.goto(pathToFileURL(path.join(root, "index.html")).href + "?look=dusk");
      await p.evaluate(() => {
        newGame({ st: "OH", pt: "D", sd: 42, ix: -40, se: "comp", nm: "Zoom Check", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" });
        G.intro = 0; G.inbox = []; G.off = 0; syncSeat(); tick(1); G.cap = 4; MN.on = 0; render();
      });
      const sizeRow = [w, h, 2]; out.sizes.push(sizeRow);
      const measure = async () => p.evaluate(() => {
        const main = document.querySelector("main.view");
        const vw = innerWidth;
        const doc = document.scrollingElement;
        const over = [];
        if (main) {
          for (const el of main.querySelectorAll("button, a, summary, select, input")) {
            const r = el.getBoundingClientRect();
            if (r.width <= 0 || r.height <= 0) continue;
            const cs = getComputedStyle(el);
            if (cs.visibility === "hidden" || cs.display === "none") continue;
            let sc = el.parentElement, scrollX = false;
            while (sc && sc !== main) { const s = getComputedStyle(sc); if (/(auto|scroll)/.test(s.overflowX)) { scrollX = true; break; } sc = sc.parentElement; }
            if (!scrollX && (r.right > vw + 1 || r.left < -1)) over.push({ tag: el.tagName, cls: el.className, left: Math.round(r.left), right: Math.round(r.right), txt: (el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 40) });
          }
        }
        return {
          docScrollW: doc.scrollWidth, innerW: vw, docOverflow: doc.scrollWidth > vw + 1,
          mainScrollW: main ? main.scrollWidth : 0, mainClientW: main ? main.clientWidth : 0,
          mainOverflow: main ? main.scrollWidth > main.clientWidth + 1 : false,
          clippedControls: over.length, sample: over.slice(0, 5)
        };
      });
      const audit = async (screen, mode) => {
        const m = await measure();
        const row = { screen, mode, size: sizeRow, ...m };
        out.screens.push(row);
        const bad = m.docOverflow || m.clippedControls > 0;
        if (bad) out.failures++;
        console.log(w + "x" + h + " @200%", screen, "docOverflow", m.docOverflow, "mainOverflow", m.mainOverflow, "clipped", m.clippedControls);
      };
      // V7 original screens sampled first (preservation).
      for (const tabName of ["Office", "Legislature", "Elections", "Press"]) {
        await p.evaluate(t => { Preview.national = "original"; Preview.night = "original"; Preview.theme = "original"; tab = t; render(); }, tabName);
        await p.waitForTimeout(60); await audit("original-" + tabName, "original");
      }
      // CH19 national screens A and B under Foundation across all five national tabs.
      for (const mode of ["A", "B"]) {
        for (const tabName of tabs) {
          await p.evaluate(({ mode, tabName }) => { Preview.national = mode; Preview.theme = "foundation"; tab = tabName; render(); }, { mode, tabName });
          await p.waitForTimeout(80); await audit("national-" + mode + "-" + tabName, mode);
        }
      }
      // Designs dialog at 200% zoom: must fit the visual viewport horizontally.
      await p.evaluate(() => { Preview.national = "original"; Preview.theme = "original"; tab = "Office"; render(); Preview.open(); });
      await p.waitForTimeout(100);
      const dlg = await p.evaluate(() => { const d = document.querySelector("#designs"); if (!d) return null; const r = d.getBoundingClientRect(); return { open: d.open, left: Math.round(r.left), right: Math.round(r.right), top: Math.round(r.top), bottom: Math.round(r.bottom), vw: innerWidth, vh: innerHeight, scrollH: d.scrollHeight, clientH: d.clientHeight, fitsX: r.left >= -1 && r.right <= innerWidth + 1 }; });
      const dRow = { screen: "designs-dialog", mode: "original", size: sizeRow, docOverflow: !dlg || !dlg.fitsX, mainOverflow: false, clippedControls: !dlg || !dlg.fitsX ? 1 : 0, dialog: dlg };
      out.screens.push(dRow); if (dRow.docOverflow) out.failures++;
      console.log(w + "x" + h + " @200% designs-dialog", dlg && dlg.fitsX ? "fits" : "OVERFLOW", JSON.stringify(dlg));
      await p.evaluate(() => { const d = document.querySelector("#designs"); if (d && d.open) d.close(); });
      await p.close();
    }
    fs.mkdirSync(path.dirname(OLog), { recursive: true }); fs.writeFileSync(OLog, JSON.stringify(out, null, 2) + "\n");
    console.log(JSON.stringify({ screens: out.screens.length, failures: out.failures, errors: out.errors.length }));
    if (out.failures || out.errors.length) process.exitCode = 1;
  } finally { await browser.close(); }
})().catch(e => { console.error(e.stack || e); process.exitCode = 1; });
