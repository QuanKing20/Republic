"use strict";
// CH47 keyboard and focus audit for V8.4 overlays: creator A/B portrait activation + shortcut cycling,
// R Office press fold/disclosure/platform chips keyboard operation, People/Stories tab stops; four desktop sizes.
// Usage: node tools/qa/ch47/keyboard.cjs [gameRoot] [outputJson]
const fs = require("fs"), path = require("path"), { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const root = path.resolve(process.argv[2] || "dist/ChamberV84/Game");
const outFile = process.env.OUT || process.argv[3] || "docs/chamber-v84/keyboard.json";
const outDir = path.join(path.dirname(outFile), "keyboard");
const sizes = [[1280, 720, 1], [1440, 900, 1], [1920, 1080, 1], [2560, 1600, 1.25]];
const url = q => pathToFileURL(path.join(root, "index.html")).href + q;
const bootInfo = st => `newGame({st:"OH",pt:"D",sd:5,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"${st}"});G.intro=0;G.inbox=[];for(let i=0;i<8;i++)tick(1);G.en=null;G.off=${st === "citizen" ? -1 : 1};${st === "citizen" ? "" : 'syncSeat();setExec("gov",G.me);'}G.cap=4;MN.on=0;Preview.theme="foundation";`;
async function tabAudit(p, scope) {
  await p.evaluate(() => { document.activeElement && document.activeElement.blur(); });
  const seen = []; let noRing = 0;
  for (let i = 0; i < 70; i++) {
    await p.keyboard.press("Tab");
    const f = await p.evaluate(sc => { const e = document.activeElement; if (!e || e === document.body) return null; const cs = getComputedStyle(e), r = e.getBoundingClientRect(); return { k: e.tagName + "#" + e.id + "|" + (e.getAttribute("aria-label") || e.textContent || "").trim().slice(0, 22), ring: (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== "none", inScope: !!e.closest(sc), vis: r.bottom > 0 && r.top < innerHeight }; }, scope);
    if (!f) break; if (seen.some(s => s.k === f.k)) break; seen.push(f); if (f.inScope && !f.ring) noRing++;
  }
  return { stops: seen.filter(s => s.inScope).length, noRing, offscreen: seen.filter(s => s.inScope && !s.vis).length, order: seen.filter(s => s.inScope).map(s => s.k).join(" > ").slice(0, 380) };
}
(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const out = { schema: "federalis-ch47-keyboard/1", game: root, sizes, rows: [], failures: 0, screenshots: [], limitations: ["Author-collected Playwright Chromium keyboard checks on one machine with fixture state; no screen-reader run."] };
  const browser = await chromium.launch({ headless: true });
  try {
    for (const [w, h, dpr] of sizes) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, offline: true });
      const p = await ctx.newPage(); p.setDefaultTimeout(15000);
      const errs = []; p.on("pageerror", e => errs.push(e.message));
      const row = { size: [w, h, dpr], creator: {}, info: {}, failures: [] };
      for (const v of ["A", "B"]) {
        await p.goto(url("?ch42=" + v)); await p.waitForTimeout(350);
        await p.evaluate(() => { MN.v = "new"; NG = NGD(); NG.age = 36; render(); }); await p.waitForTimeout(450);
        const tile = p.locator("#pfg button.pfo").nth(1);
        await tile.focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(180);
        const activated = await p.evaluate(() => ({ pressed: document.querySelectorAll("#pfg button.pfo[aria-pressed='true']").length, next: !document.querySelector("#wnext").disabled, ring: (() => { const e = document.querySelector("#pfg button.pfo[aria-pressed='true']"); const cs = getComputedStyle(e); return (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== "none"; })() }));
        const tabs = await tabAudit(p, ".op-C");
        await p.keyboard.press("Alt+Shift+C"); await p.waitForTimeout(160);
        const cycled = await p.evaluate(() => document.documentElement.getAttribute("data-ch42"));
        row.creator[v] = { activated, tabs, altShiftC: cycled };
        if (!activated.pressed || !activated.next || !activated.ring || tabs.noRing || tabs.offscreen || cycled !== (v === "A" ? "B" : null)) row.failures.push("creator " + v + " keyboard " + JSON.stringify(row.creator[v]));
      }
      await p.goto(url("?look=dusk&theme=foundation&ch42i=R")); await p.waitForTimeout(350);
      for (const st of ["citizen", "office"]) {
        await p.evaluate(src => { const run = (0, eval)("(function(){" + src + "})"); run(); }, bootInfo(st)); await p.waitForTimeout(250);
        for (const t of ["Office", "People", "Stories"]) {
          await p.evaluate(t => { tab = t; render(); }, t); await p.waitForTimeout(420);
          if (t === "Office") {
            const fold = await p.evaluate(() => { const s = document.querySelector(".office-press .ch42-fold > summary"); return !!s; });
            let foldToggle = null;
            if (fold) {
              await p.locator(".office-press .ch42-fold > summary").focus();
              await p.keyboard.press("Enter"); await p.waitForTimeout(120);
              const opened = await p.evaluate(() => { const f = document.querySelector(".office-press .ch42-fold"); return { open: f.open, articlesVisible: [...f.querySelectorAll("article")].filter(a => a.getBoundingClientRect().height > 0).length }; });
              await p.keyboard.press("Enter"); await p.waitForTimeout(100);
              const closed = await p.evaluate(() => document.querySelector(".office-press .ch42-fold").open);
              foldToggle = { opened, closed };
              if (!opened.open || opened.articlesVisible < 1 || closed) row.failures.push("fold keyboard " + st + " " + JSON.stringify(foldToggle));
            } else row.failures.push("fold missing " + st);
            const plat = await p.evaluate(async () => { const det = document.querySelector("details.office-platform > summary"); if (!det) return { missing: true }; det.focus(); return { ok: true }; });
            await p.keyboard.press("Enter"); await p.waitForTimeout(140);
            const chips = await p.evaluate(() => { const det = document.querySelector("details.office-platform"), cs = [...document.querySelectorAll(".plat-chip")]; return { open: det?.open, focus: cs.map(c => { c.focus(); const s = getComputedStyle(c); return { active: document.activeElement === c, ring: (s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== "none", fv: c.matches(":focus-visible") }; }) }; });
            const tabs = await tabAudit(p, "main.view");
            row.info[st + "-Office"] = { fold, foldToggle, platformDisclosureOpened: plat, chips, tabs };
            if (chips.focus.some(c => !c.active || !c.ring || !c.fv)) row.failures.push("platform chips keyboard " + st);
            if (tabs.noRing || tabs.offscreen || !tabs.stops) row.failures.push("office tabs " + st);
          } else {
            const tabs = await tabAudit(p, "main.view");
            row.info[st + "-" + t] = { tabs };
            if (tabs.noRing || tabs.offscreen || !tabs.stops) row.failures.push(t + " tabs " + st + " " + JSON.stringify(tabs));
          }
        }
      }
      if (w === 1440) {
        await p.evaluate(() => { tab = "Office"; render(); }); await p.waitForTimeout(400);
        await p.locator(".office-press .ch42-fold > summary").focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(160);
        const shot = path.join(outDir, "1440-office-press-fold-open.jpg");
        await p.screenshot({ path: shot, type: "jpeg", quality: 88, animations: "disabled" });
        out.screenshots.push(path.relative(process.cwd(), shot).replace(/\\/g, "/"));
        await p.goto(url("?ch42=A")); await p.waitForTimeout(350);
        await p.evaluate(() => { MN.v = "new"; NG = NGD(); NG.age = 36; render(); }); await p.waitForTimeout(400);
        await p.locator("#pfg button.pfo").nth(1).focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(250);
        const shot2 = path.join(outDir, "1440-creator-A-portrait-focus.jpg");
        await p.screenshot({ path: shot2, type: "jpeg", quality: 88, animations: "disabled" });
        out.screenshots.push(path.relative(process.cwd(), shot2).replace(/^\\/g, "/"));
      }
      if (errs.length) row.failures.push("page errors: " + errs.join(" | "));
      if (row.failures.length) out.failures++;
      out.rows.push(row);
      console.log(w + "x" + h, row.failures.length ? "FAIL " + row.failures.join("; ") : "ok", JSON.stringify({ creator: Object.fromEntries(Object.entries(row.creator).map(([k, v]) => [k, v.tabs.stops + "/" + v.tabs.noRing])), info: Object.fromEntries(Object.entries(row.info).map(([k, v]) => [k, v.tabs.stops + "/" + v.tabs.noRing])) }));
      await ctx.close();
    }
    fs.mkdirSync(path.dirname(outFile), { recursive: true }); fs.writeFileSync(outFile, JSON.stringify(out, null, 2) + "\n");
    console.log(JSON.stringify({ sizes: sizes.length, rows: out.rows.length, failures: out.failures }));
    if (out.failures) process.exitCode = 1;
  } finally { await browser.close(); }
})().catch(e => { console.error(e.stack || e); process.exit(1); });
