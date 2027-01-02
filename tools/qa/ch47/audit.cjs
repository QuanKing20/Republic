"use strict";
// CH47 V8.4 audit: creator A/B/off (axe, overflow, keyboard, real click function, finish + save/load),
// R information retention/discoverability, platform chip investigation, and computed contrast for new overlay text.
// Usage: node tools/qa/ch47/audit.cjs [gameRoot] [outputJson]
const fs = require("fs"), path = require("path"), { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const root = path.resolve(process.argv[2] || "dist/ChamberV84/Game");
const outFile = process.env.OUT || process.argv[3] || "docs/chamber-v84/audit.json";
const outDir = path.join(path.dirname(outFile), "audit");
const DESK = [[1280, 720, 1], [1440, 900, 1], [1920, 1080, 1], [2560, 1600, 1.25]];
const ZOOMS = [[640, 360, 2, "1280x720@200%"], [720, 450, 2, "1440x900@200%"]];
const STAGES = ["Portrait-unselected", "Portrait-selected", "Identity", "Politics", "Background", "Homestate", "Review"];
const url = q => pathToFileURL(path.join(root, "index.html")).href + q;
const axeRun = (p, sel) => p.evaluate(async s => { const ax = await window.axe.run(document.querySelector(s), { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] } }); return { violations: ax.violations.map(x => x.id + ":" + x.nodes.length), incomplete: ax.incomplete.map(x => x.id + ":" + x.nodes.length) }; }, sel);
const geom = (p, sel) => p.evaluate(s => { const m = document.querySelector(s), doc = document.documentElement; const over = []; for (const e of m.querySelectorAll("button,a,summary,input,select,[role=tab]")) { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); if (r.width <= 0 || r.height <= 0 || cs.display === "none" || cs.visibility === "hidden") continue; if (e.closest("details") && !e.closest("details").open) continue; if (r.right > innerWidth + 1 || r.left < -1) over.push(e.tagName + ":" + (e.textContent || "").trim().slice(0, 24)); } const small = [...m.querySelectorAll("button,a[href],input,select,[role=tab]")].filter(e => { const r = e.getBoundingClientRect(); if (r.width <= 0 || r.height <= 0 || e.disabled) return false; if (e.closest("details") && !e.closest("details").open) return false; return r.width < 24 || r.height < 24; }).length; return { overflow: Math.max(0, doc.scrollWidth - innerWidth), mainOverflow: Math.max(0, m.scrollWidth - m.clientWidth), clipped: over.length, clippedSample: over.slice(0, 4), small }; }, sel);
function lum(c) { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); }
function ratio(a, b) { const l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); }
const parse = s => { const m = s.match(/rgba?\(([^)]+)\)/); if (!m) return null; const a = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return [a[0], a[1], a[2], a.length > 3 ? a[3] : 1]; };
const contrastProbe = (p, sels) => p.evaluate(sels => {
  const out = [];
  function bgOf(el) { let e = el; while (e) { const c = parse(getComputedStyle(e).backgroundColor); if (c && c[3] > 0.95) return c; e = e.parentElement; } return [20, 27, 39, 1]; }
  function parse(s) { const m = s.match(/rgba?\(([^)]+)\)/); const a = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return [a[0], a[1], a[2], a.length > 3 ? a[3] : 1]; }
  function lum(c) { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); }
  function ratio(a, b) { const l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); }
  for (const { name, sel } of sels) for (const el of document.querySelectorAll(sel)) {
    const r = el.getBoundingClientRect(); if (r.width <= 0 || r.height <= 0) continue;
    const cs = getComputedStyle(el); if (cs.display === "none" || cs.visibility === "hidden") continue;
    const fg = parse(cs.color); if (!fg || fg[3] < 0.95) continue;
    out.push({ name, text: (el.textContent || "").trim().slice(0, 40), fg: cs.color, bg: "rgb(" + bgOf(el).slice(0, 3).join(",") + ")", ratio: Math.round(ratio(fg, bgOf(el)) * 100) / 100 });
  }
  return out;
}, sels);
(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const axeSrc = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
  const out = { schema: "federalis-ch47-audit/1", game: root, creator: [], func: [], info: [], platformChips: [], contrast: [], finishSave: [], failures: 0, errors: [], limitations: [
    "Author-collected Playwright Chromium on one Windows machine with fixture state and one seed.",
    "Contrast ratios are computed from solid computed colors for new overlay text; regions over photographs are not verified. Axe color-contrast may be incomplete over images.",
    "Creator captures cover the default C Chamber presentation; Firefox/Safari/screen readers were not tested."
  ] };
  const browser = await chromium.launch({ headless: true });
  const bootInfo = st => `newGame({st:"OH",pt:"D",sd:5,ix:-40,se:"comp",nm:"Dana Whitfield",age:36,bg:"teacher",pri:["edu","hlt"],start:"${st}"});G.intro=0;G.inbox=[];for(let i=0;i<8;i++)tick(1);G.en=null;G.off=${st === "citizen" ? -1 : 1};${st === "citizen" ? "" : 'syncSeat();setExec("gov",G.me);'}G.cap=4;MN.on=0;Preview.theme="foundation";`;
  try {
    // ---------- Creator: variants off/A/B x desktop + zoom emulation x 7 states ----------
    for (const v of ["off", "A", "B"]) for (const [w, h, d, zl] of [...DESK, ...ZOOMS]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: d, offline: true });
      const p = await ctx.newPage(); p.setDefaultTimeout(15000);
      const errs = []; p.on("pageerror", e => errs.push(e.message));
      await p.goto(url(v === "off" ? "" : "?ch42=" + v)); await p.waitForTimeout(350);
      await p.evaluate(() => { MN.v = "new"; NG = NGD(); NG.age = 36; render(); }); await p.waitForTimeout(450);
      await p.addScriptTag({ content: axeSrc });
      const nextDisabledBefore = await p.locator("#wnext").isDisabled();
      await p.locator("#pfg button.pfo").nth(1).click(); await p.waitForTimeout(180);
      const sel = await p.evaluate(() => ({ pressed: document.querySelectorAll("#pfg button.pfo[aria-pressed='true']").length, shown: !!document.querySelector("#pv .op-person img, #pv .op-person svg") }));
      const nextEnabledAfter = !(await p.locator("#wnext").isDisabled());
      async function rec(stage, withKeys) {
        await p.mouse.move(1, 1); await p.waitForTimeout(280);
        const g = await geom(p, ".op-C"); const ax = await axeRun(p, ".op-C");
        const row = { variant: v, size: zl || `${w}x${h}`, stage, ...g, violations: ax.violations, incomplete: ax.incomplete, errors: errs.length };
        if (withKeys) {
          await p.evaluate(() => { document.activeElement && document.activeElement.blur(); });
          const seen = []; let noRing = 0;
          for (let i = 0; i < 40; i++) {
            await p.keyboard.press("Tab");
            const f = await p.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return null; const cs = getComputedStyle(e), r = e.getBoundingClientRect(); return { k: e.tagName + "#" + e.id + "|" + (e.getAttribute("aria-label") || e.textContent || "").trim().slice(0, 20), ring: (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== "none", inScope: !!e.closest(".op-C"), vis: r.bottom > 0 && r.top < innerHeight }; });
            if (!f) break; if (seen.some(s => s.k === f.k)) break; seen.push(f); if (f.inScope && !f.ring) noRing++;
          }
          row.keyboard = { stops: seen.filter(s => s.inScope).length, noRing, offscreen: seen.filter(s => s.inScope && !s.vis).length, order: seen.filter(s => s.inScope).map(s => s.k).join(" > ").slice(0, 360) };
          if (!row.keyboard.stops) { row.failure = "no keyboard stops"; out.failures++; }
          if (row.keyboard.noRing) { row.failure = "focus ring missing"; out.failures++; }
        }
        const inheritedAxe = v === "off" && ax.violations.length > 0 && ax.violations.every(x => x.startsWith("scrollable-region-focusable:"));
        if (inheritedAxe) row.inheritedBaseline = ax.violations;
        if (row.overflow > 1 || row.clipped || row.small || (ax.violations.length && !inheritedAxe)) { row.failure = "geom/axe"; out.failures++; }
        if (errs.length) out.errors.push("creator " + v + " " + w + ": " + errs.join(" | "));
        out.creator.push(row);
      }
      await rec("Portrait-unselected", true);
      await rec("Portrait-selected", false);
      for (let i = 1; i < 6; i++) {
        if (i === 2) await p.fill("#ng-nm", "Dana Whitfield");
        await p.locator("#wnext").click();
        await rec(STAGES[i + 1], false);
      }
      const end = await p.evaluate(() => JSON.stringify({ pid: NG.app.pid, nm: NG.nm, age: NG.age, pos: NG.pos, pri: NG.pri, st: NG.st, start: NG.start, bg: NG.bg, step: MN.step }));
      // Back x5, then route button to Review
      for (let i = 0; i < 5; i++) await p.locator(".op-prev").click();
      const back = await p.evaluate(() => ({ step: MN.step, pid: NG.app.pid, nm: NG.nm, age: NG.age, selected: document.querySelectorAll("#pfg .pfo.on").length, pressed: document.querySelectorAll("#pfg button.pfo[aria-pressed='true']").length }));
      await p.locator('button[data-k="op-step5"]').click();
      const route = await p.evaluate(() => MN.step);
      const func = { variant: v, size: zl || `${w}x${h}`, nextDisabledBefore, selected: sel, nextEnabledAfter, identity: await p.evaluate(() => ({ name: NG.nm, age: NG.age })), end, back, routeToReview: route, errors: errs.length };
      if (!nextDisabledBefore || !sel.pressed || !sel.shown || !nextEnabledAfter || back.step !== 0 || !back.pid || back.nm !== "Dana Whitfield" || !back.pressed || route !== 5) { func.failure = "interaction"; out.failures++; }
      out.func.push(func);
      await ctx.close();
    }
    // ---------- Finish career from creator + save/load compatibility ----------
    for (const v of ["off", "A", "B"]) {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, offline: true });
      const p = await ctx.newPage(); p.setDefaultTimeout(15000);
      const errs = []; p.on("pageerror", e => errs.push(e.message));
      await p.goto(url(v === "off" ? "" : "?ch42=" + v)); await p.waitForTimeout(350);
      await p.evaluate(() => { MN.v = "new"; NG = NGD(); NG.age = 36; render(); }); await p.waitForTimeout(400);
      await p.locator("#pfg button.pfo").nth(1).click();
      for (let i = 1; i < 6; i++) { if (i === 2) await p.fill("#ng-nm", "Dana Whitfield"); await p.locator("#wnext").click(); await p.waitForTimeout(120); }
      await p.locator("#wnext").click();
      await p.waitForFunction(() => typeof G !== "undefined" && G && G.me && G.me.nm === "Dana Whitfield" && !!document.querySelector("main.view"), null, { timeout: 8000 });
      await p.waitForTimeout(350);
      const started = await p.evaluate(() => ({ nm: G.me.nm, pid: G.me.app && G.me.app.pid, app: G.me.app, q: G.n.q, run: G.run, view: document.querySelector("main.view")?.dataset.screen || null, ch42: document.documentElement.getAttribute("data-ch42") }));
      const roundtrip = await p.evaluate(() => { const before = saveText(); const ok = loadText(before); const after = saveText(); return { ok, same: before === after, len: before.length, nm: G.me.nm, app: G.me.app }; });
      const store = await p.evaluate(() => { try { const ok = sv("A", 1); const before = saveText(); ld("A"); return { ok, loadedNm: G.me.nm, loadedApp: G.me.app, same: JSON.stringify(JSON.parse(before).G.me.app) === JSON.stringify(G.me.app) }; } catch (e) { return { err: e.message }; } });
      await p.reload(); await p.waitForTimeout(500);
      const reload = await p.evaluate(() => { const menu = typeof MN !== "undefined" ? MN.v : null, beforeG = typeof G !== "undefined" && !!G; try { ld("A"); } catch (e) { return { menu, beforeG, err: e.message }; } return { menu, beforeG, loadedNm: typeof G !== "undefined" && G && G.me ? G.me.nm : null, loadedApp: typeof G !== "undefined" && G && G.me ? G.me.app : null }; });
      const row = { variant: v, started, roundtrip, store, reload, errors: errs.length };
      const reloadOk = row.reload.loadedNm === started.nm && JSON.stringify(row.reload.loadedApp) === JSON.stringify(started.app);
      if (!started.nm || !roundtrip.ok || !roundtrip.same || !row.store || !row.store.ok || row.store.loadedNm !== started.nm || !reloadOk || errs.length) { row.failure = "finish/save"; out.failures++; }
      out.finishSave.push(row);
      await ctx.close();
    }
    // ---------- Information: off vs R retention, axe, overflow, discoverability, contrast ----------
    const sels = [
      { name: "candidate-file-label", sel: ".ch42-file li span" }, { name: "candidate-file-value", sel: ".ch42-file li b" },
      { name: "candidate-file-title", sel: ".ch42-file h3" }, { name: "aging-strip-text", sel: ".ch42-years p" }, { name: "aging-strip-title", sel: ".ch42-years h3" },
      { name: "press-fold-summary", sel: ".ch42-fold > summary" }, { name: "district-second-sentence", sel: ".office-district-note p.m:nth-of-type(2)" },
      { name: "people-relationship-label", sel: ".relationship-labels" }, { name: "people-summary-note", sel: ".people-summary-note" }, { name: "person-background", sel: "#people-cards .person-background" },
      { name: "person-role", sel: "#people-cards .person-role" }, { name: "stories-outlet-name", sel: ".front > * h3, .front > * strong" }
    ];
    for (const st of ["citizen", "office"]) for (const [w, h, d, zl] of [...DESK, ...ZOOMS]) {
      const base = {};
      for (const v of ["off", "R"]) {
        const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: d, offline: true });
        const p = await ctx.newPage(); p.setDefaultTimeout(15000);
        const errs = []; p.on("pageerror", e => errs.push(e.message));
        await p.goto(url(v === "R" ? "?look=dusk&theme=foundation&ch42i=R" : "?look=dusk&theme=foundation")); await p.waitForTimeout(300);
        await p.evaluate(src => { const run = (0, eval)("(function(){" + src + "})"); run(); }, bootInfo(st)); await p.waitForTimeout(250);
        await p.addScriptTag({ content: axeSrc });
        for (const t of ["Office", "People", "Stories"]) {
          await p.evaluate(t => { tab = t; render(); }, t); await p.waitForTimeout(420);
          const L = await p.evaluate(() => ({ inner: document.querySelector("main.view").innerText.split("\n").map(s => s.trim()).filter(s => s.length > 3), all: document.querySelector("main.view").textContent.replace(/\s+/g, " ").toLowerCase() }));
          const g = await geom(p, "main.view"); const ax = await axeRun(p, "main.view");
          const row = { start: st, variant: v, size: zl || `${w}x${h}`, tab: t, ...g, violations: ax.violations, incomplete: ax.incomplete, errors: errs.length };
          if (v === "off") base[t] = L;
          else {
            const miss = base[t].inner.filter(s => !L.all.includes(s.replace(/\s+/g, " ").toLowerCase()));
            const hidden = base[t].inner.filter(s => L.all.includes(s.replace(/\s+/g, " ").toLowerCase()) && !L.inner.includes(s));
            row.linesInBase = base[t].inner.length; row.missingFromDom = miss.length; row.missingExamples = miss.slice(0, 6); row.onlyInsideClosedFold = hidden.length; row.foldExamples = hidden.slice(0, 4);
            row.discoverability = await p.evaluate(() => {
              const press = document.querySelector(".office-press"), fold = press?.querySelector(".ch42-fold"), stories = [...document.querySelectorAll(".front > *")];
              const s = document.querySelector(".people-summary");
              return { pressFold: fold ? { open: fold.open, summary: fold.querySelector("summary")?.textContent || "" } : null, articleNames: stories.map(x => (x.querySelector("h3,strong")?.textContent || "").trim()).filter(Boolean).length, storiesHeroImgVisible: (() => { const i = document.querySelector('header.scene > img.scene-paint'); return !!i && getComputedStyle(i).display !== "none"; })(), peopleDistribution: !!s && getComputedStyle(s.querySelector(".relationship-distribution") || s).display !== "none", peopleLabels: document.querySelectorAll(".relationship-labels > *").length, backgrounds: document.querySelectorAll("#people-cards .person-background").length };
            });
            if (miss.length) { row.failure = "missing information"; out.failures++; }
            if (t === "Office" && !row.discoverability.pressFold) { row.failure = "press fold"; out.failures++; }
            if (t === "Stories" && row.discoverability.storiesHeroImgVisible) { row.failure = "Stories generic hero still visible"; out.failures++; }
            if (st === "citizen" && t === "Office") row.contrast = await contrastProbe(p, sels.slice(0, 7));
            if (t === "People" && w === 1440) row.contrast = await contrastProbe(p, [{ name: "people-relationship-label", sel: ".relationship-labels" }, { name: "people-summary-note", sel: ".people-summary-note" }, { name: "person-background", sel: "#people-cards .person-background" }, { name: "person-role", sel: "#people-cards .person-role" }]);
            if (t === "Stories" && w === 1440) row.contrast = await contrastProbe(p, [{ name: "stories-outlet-name", sel: ".front > * h3, .front > * strong" }]);
          }
          if (row.overflow > 1 || row.clipped || row.small || ax.violations.length) { row.failure = row.failure || "geom/axe"; out.failures++; }
          if (errs.length) out.errors.push("info " + v + " " + st + " " + w + " " + t + ": " + errs.join(" | "));
          out.info.push(row);
        }
        await ctx.close();
      }
    }
    // collect contrast measurements from info rows, fail below 4.5 for normal text
    for (const r of out.info) if (r.contrast) for (const c of r.contrast) { out.contrast.push({ size: r.size, start: r.start, tab: r.tab, ...c }); if (c.ratio < 4.5) { out.failures++; out.errors.push("contrast " + c.name + " " + c.ratio); } }
    // ---------- Platform chips investigation ----------
    for (const st of ["citizen", "office"]) for (const [w, h] of [[1280, 720], [1440, 900], [1920, 1080], [2560, 1600]]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: w === 2560 ? 1.25 : 1, offline: true });
      const p = await ctx.newPage(); p.setDefaultTimeout(15000);
      await p.goto(url("?look=dusk&theme=foundation&ch42i=R")); await p.waitForTimeout(300);
      await p.evaluate(src => { const run = (0, eval)("(function(){" + src + "})"); run(); }, bootInfo(st)); await p.waitForTimeout(250);
      await p.evaluate(() => { tab = "Office"; render(); }); await p.waitForTimeout(450);
      const res = await p.evaluate(async () => {
        const det = document.querySelector("details.office-platform"), chips = [...document.querySelectorAll(".plat-chip")];
        const before = { details: !!det, open: det?.open, chips: chips.length, rects: chips.map(c => { const r = c.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }),
          focusAttempt: chips.map(c => { c.focus(); return document.activeElement === c; }) };
        if (det) det.open = true; await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        const after = { open: det?.open, focus: chips.map(c => { c.focus(); const cs = getComputedStyle(c); return { active: document.activeElement === c, fv: c.matches(":focus-visible"), ring: (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== "none" }; }) };
        return { before, after };
      });
      const row = { start: st, size: [w, h], ...res };
      if (!res.before.details || !res.before.chips || res.after.focus.some(f => !f.active || !f.ring || !f.fv)) { row.failure = "platform chips not focusable after opening disclosure"; out.failures++; }
      out.platformChips.push(row); await ctx.close();
    }
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    fs.writeFileSync(outFile, JSON.stringify(out, null, 2) + "\n");
    console.log(JSON.stringify({ creator: out.creator.length, func: out.func.length, info: out.info.length, finishSave: out.finishSave.length, platformChips: out.platformChips.length, contrast: out.contrast.length, failures: out.failures, errors: out.errors.length }));
    if (out.failures || out.errors.length) process.exitCode = 1;
  } finally { await browser.close(); }
})().catch(e => { console.error(e.stack || e); process.exit(1); });
