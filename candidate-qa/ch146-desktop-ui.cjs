"use strict";
// CH146 desktop UI layout verifier.
// Audits Office, Elections, Legislature, Press and Almanac (History) at
// 1440x900 and 1280x720 with 100% and 125% text/interface scale (plus 100%
// interface with 125% text). Toggles desktop-preview/src/ch146-desktop-polish.css
// off/on in the same save to capture exact before/after geometry, screenshots
// and presentation-only parity (save text, RNG state, DOM text, controls).
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict"), { chromium } = require("playwright");
const root = path.resolve(process.argv[2] || "desktop-preview");
const out = path.resolve(process.argv[3] || "studio-shots/ch146");
const receiptPath = path.resolve(process.argv[4] || "ch146-desktop-ui-receipt.json");
const server = require(path.join(root, "tools/runtime-profile/launch.cjs")).start(root, { desktop: true, testPort: 32005 });
const configs = [[1440, 900, 100, 100], [1440, 900, 100, 125], [1440, 900, 125, 125], [1280, 720, 100, 100], [1280, 720, 100, 125], [1280, 720, 125, 125]];
const tabs = ["Office", "Elections", "Legislature", "News", "History"];
const rows = [], keyRows = [];
const flags = { railFixed: false, barFixed: false, seatingFixed: [] };

async function openCareer(browser, width, height, sc, ts) {
  const ctx = await browser.newContext({ viewport: { width, height } });
  const p = await ctx.newPage();
  const errors = [];
  p.on("pageerror", e => errors.push(String(e)));
  p.on("response", r => { if (r.status() >= 400) errors.push(r.status() + " " + r.url()); });
  await p.goto(server.url);
  await p.waitForFunction(() => typeof newGame === "function" && (typeof SB === "undefined" || !SB.enabled || (SB.ready && !SB.pending && !SB.busy)));
  await p.evaluate(([sc, ts]) => {
    newGame({ st: "OH", pt: "D", sd: 45123, ix: -40, se: "comp", nm: "CH146 QA", start: "office", pri: ["edu", "hlt"] });
    G.intro = 0; MN.on = 0; stSet("sc", sc, true); stSet("ts", ts, true); tab = "Office"; render();
  }, [sc, ts]);
  await p.evaluate(() => document.fonts.ready);
  return { ctx, p, errors };
}

(async () => {
  await server.listen();
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_EXECUTABLE || undefined, args: ["--no-sandbox"] });
  try {
    for (const [width, height, sc, ts] of configs) {
      const { ctx, p, errors } = await openCareer(browser, width, height, sc, ts);
      try {
        const toggle = async enabled => {
          await p.evaluate(enabled => {
            const sheet = [...document.styleSheets].find(s => s.href && new URL(s.href).pathname.endsWith("/src/ch146-desktop-polish.css"));
            if (!sheet) throw Error("CH146 stylesheet missing");
            sheet.disabled = !enabled;
            if (sheet.disabled === enabled) throw Error("CH146 stylesheet toggle failed");
            const main = document.querySelector(".main");
            if (main) main.scrollTop = 0;
          }, enabled);
          await p.waitForTimeout(180);
        };
        const snap = () => p.evaluate(() => {
          const v = document.querySelector("main.view[data-screen]");
          const num = e => { if (!e) return null; const r = e.getBoundingClientRect(); return { x: +r.x.toFixed(1), y: +r.y.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1), r: +r.right.toFixed(1), b: +r.bottom.toFixed(1) }; };
          const vis = e => { const s = getComputedStyle(e); return s.display !== "none" && s.visibility !== "hidden" && parseFloat(s.opacity) !== 0; };
          const nav = document.querySelector(".rail nav"), nr = num(nav), bar = document.getElementById("bar"), nx = bar.querySelector(".nx");
          const items = [...nav.querySelectorAll(".nv")].map(e => ({ label: (e.getAttribute("aria-label") || e.textContent || "").trim(), ...num(e) }));
          const controls = [...v.querySelectorAll("button, a[href], input, select, textarea, summary, [tabindex]:not([tabindex='-1'])")].filter(vis)
            .map(e => (e.getAttribute("aria-label") || e.textContent || e.getAttribute("name") || e.tagName).trim().replace(/\s+/g, " ").slice(0, 40));
          const seating = v.querySelector(".lgx-seating"), plan = v.querySelector(".lgx-plan svg"), board = v.querySelector(".ch70-board");
          const small = [...v.querySelectorAll("*")].filter(e => vis(e) && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 1) && parseFloat(getComputedStyle(e).fontSize) < 10.5).length;
          return {
            save: saveText(), rng: R, text: v.textContent,
            rootOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            viewOverflow: v.scrollWidth - v.clientWidth,
            nav: { clientHeight: nav.clientHeight, scrollHeight: nav.scrollHeight, scrollTop: nav.scrollTop, top: nr.y, bottom: nr.b, minRowH: Math.min(...items.map(i => i.h)),
              hidden: items.filter(i => { const r = num(nav); return i.y < r.y - 1 || i.b > r.b + 1; }).map(i => i.label), items: items.map(i => ({ label: i.label, y: i.y, b: i.b, h: i.h })) },
            bar: { ...num(bar), nx: { ...num(nx), scrollWidth: nx.scrollWidth, clientWidth: nx.clientWidth, scrollHeight: nx.scrollHeight, clientHeight: nx.clientHeight, text: nx.textContent } },
            controls, smallText: small, seatCount: v.querySelectorAll(".seat").length,
            seating: seating ? num(seating) : null, plan: plan ? num(plan) : null,
            board: board ? { ...num(board), cols: [...board.children].map(e => num(e)) } : null,
          };
        });
        for (const tabName of tabs) {
          await p.evaluate(t => { tab = t; PRO = null; render(); }, tabName);
          await p.locator('main.view[data-screen="' + tabName + '"]').waitFor();
          await p.waitForTimeout(220);
          const base = path.join(out, `${tabName.toLowerCase()}-${width}x${height}-sc${sc}-ts${ts}`);
          await toggle(false);
          const before = await snap();
          await p.screenshot({ path: base + "-before.png" });
          await toggle(true);
          const after = await snap();
          await p.screenshot({ path: base + "-after.png" });
          // Presentation-only parity: same save, RNG, text and controls.
          assert.equal(after.save, before.save, `save changed by CSS on ${tabName} ${width}x${height} sc${sc} ts${ts}`);
          assert.equal(after.rng, before.rng, `RNG changed by CSS on ${tabName} ${width}x${height} sc${sc} ts${ts}`);
          assert.equal(after.text, before.text, `DOM text changed on ${tabName} ${width}x${height} sc${sc} ts${ts}`);
          assert.deepEqual(after.controls, before.controls, `control list changed on ${tabName} ${width}x${height} sc${sc} ts${ts}`);
          assert.equal(after.seatCount, before.seatCount, `seat count changed on ${tabName} ${width}x${height} sc${sc} ts${ts}`);
          // No horizontal overflow at the document or screen level.
          assert(after.rootOverflow <= 3, `document overflow ${after.rootOverflow} on ${tabName} ${width}x${height} sc${sc} ts${ts}`);
          assert(after.viewOverflow <= 3, `view overflow ${after.viewOverflow} on ${tabName} ${width}x${height} sc${sc} ts${ts}`);
          assert(after.bar.nx.scrollWidth <= after.bar.nx.clientWidth + 1, `next-election line clipped ${after.bar.nx.scrollWidth}/${after.bar.nx.clientWidth} on ${tabName} ${width}x${height} sc${sc} ts${ts}`);
          assert(after.bar.nx.scrollHeight <= after.bar.nx.clientHeight + 1, "next-election text clipped vertically");
          assert(after.bar.nx.y >= after.bar.y - 1 && after.bar.nx.b <= after.bar.b + 1, "next-election text exceeds command bar");

          assert.equal(after.nav.items.length, 15, "rail destination count changed");
          assert.equal(after.nav.items.length, before.nav.items.length, "rail destination list changed");
          assert(after.nav.minRowH >= 29.5, `rail row height too small: ${after.nav.minRowH} at ${width}x${height} sc${sc} ts${ts}`);
          assert.equal(after.nav.hidden.length, 0, `rail items clipped after fix on ${tabName} ${width}x${height} sc${sc} ts${ts}: ${after.nav.hidden.join(",")}`);
          if (tabName === "Legislature") {
            assert.equal(after.seatCount, 99, "seating plan must keep all 99 seats");
            assert(after.seating && after.plan, "legislature seating plan missing");
            if (sc === 125) {
              assert(before.seating.w <= 420 && before.plan.w <= 360, `legislature defect not reproduced at ${width}x${height} sc${sc}: ${before.seating.w}/${before.plan.w}`);
              const minSeat = width === 1280 ? 480 : 560, minPlan = width === 1280 ? 440 : 500;
              assert(after.seating.w >= minSeat, `seating plan still narrow: ${after.seating.w} < ${minSeat} at ${width}x${height} sc${sc} ts${ts}`);
              assert(after.plan.w >= minPlan, `hemicycle still narrow: ${after.plan.w} < ${minPlan} at ${width}x${height} sc${sc} ts${ts}`);
              assert(after.board && after.board.cols.length === 3, "legislature board columns missing");
              assert(Math.abs(after.board.cols[2].x - after.board.x) <= 2 && Math.abs(after.board.cols[2].w - after.board.w) <= 2, "floor column must span the board");
              assert(after.board.cols[0].x < after.board.cols[1].x && Math.abs(after.board.cols[0].y - after.board.cols[1].y) <= 2, "desk and seating must share one row");
              flags.seatingFixed.push(`${width}x${height}`);
            } else {
              assert(Math.abs(after.seating.w - before.seating.w) <= 1 && Math.abs(after.plan.w - before.plan.w) <= 1, `legislature layout changed unexpectedly at ${width}x${height} sc${sc} ts${ts}`);
              assert(after.board && after.board.cols[0].y === after.board.cols[1].y && after.board.cols[1].y === after.board.cols[2].y, "desktop board should stay three columns at 100% scale");
            }
          }
          if (sc === 125 && tabName === "Office") {
            if (before.nav.hidden.length > 0 || before.nav.scrollHeight > before.nav.clientHeight + 1) {
              assert(after.nav.scrollHeight <= after.nav.clientHeight + 1, `rail still overflows after fix: ${after.nav.scrollHeight}/${after.nav.clientHeight}`);
              if (width === 1280) flags.railFixed = true;
            }
            if (before.bar.nx.scrollWidth > before.bar.nx.clientWidth + 1) {
              assert.equal(after.bar.nx.scrollWidth <= after.bar.nx.clientWidth + 1, true);
              if (width === 1280) flags.barFixed = true;
            }
          }
          rows.push({ tab: tabName, width, height, sc, ts, before: { rootOverflow: before.rootOverflow, viewOverflow: before.viewOverflow, minRowH: before.nav.minRowH, navScroll: [before.nav.clientHeight, before.nav.scrollHeight], navHidden: before.nav.hidden, nx: [before.bar.nx.clientWidth, before.bar.nx.scrollWidth], seating: before.seating && before.seating.w, plan: before.plan && before.plan.w },
            after: { rootOverflow: after.rootOverflow, viewOverflow: after.viewOverflow, minRowH: after.nav.minRowH, navScroll: [after.nav.clientHeight, after.nav.scrollHeight], navHidden: after.nav.hidden, nx: [after.bar.nx.clientWidth, after.bar.nx.scrollWidth], seating: after.seating && after.seating.w, plan: after.plan && after.plan.w }, errors: [...errors] });
        }
        assert.deepEqual(errors, []);
      } finally { await ctx.close(); }
    }
    // Keyboard pass at 1280x720, 125%: first show every rail destination while tabbing,
    // activate History with Enter, then verify a visible focus ring in each screen.
    {
      const { ctx, p, errors } = await openCareer(browser, 1280, 720, 125, 125);
      try {
        await p.evaluate(() => { tab = "Office"; PRO = null; render(); if (document.activeElement) document.activeElement.blur(); document.body.focus(); });
        await p.waitForTimeout(250);
        const railFocus = [];
        await p.keyboard.press("Tab"); // skip link
        for (let i = 0; i < 15; i++) {
          await p.keyboard.press("Tab");
          await p.waitForTimeout(20);
          const r = await p.evaluate(() => {
            const e = document.activeElement, nav = e.closest(".rail nav");
            if (!nav) return { inRail: false, label: (e.getAttribute("aria-label") || e.textContent || "").trim().slice(0, 24) };
            const s = getComputedStyle(e), b = e.getBoundingClientRect(), nr = nav.getBoundingClientRect();
            return { inRail: true, label: (e.getAttribute("aria-label") || e.textContent || "").trim(), matched: e.matches(":focus-visible"), outlineStyle: s.outlineStyle, outlineWidth: parseFloat(s.outlineWidth),
              inNav: b.top >= nr.top - 1 && b.bottom <= nr.bottom + 1, inView: b.top >= 0 && b.bottom <= innerHeight && b.left >= 0 && b.right <= innerWidth, rect: [Math.round(b.top), Math.round(b.bottom)], navScrollTop: nav.scrollTop, navScrollW: [nav.clientHeight, nav.scrollHeight] };
          });
          railFocus.push(r);
        }
        assert.equal(railFocus.length, 15, "rail keyboard order must reach 15 destinations");
        assert(railFocus.every(r => r.inRail), "every Tab stop after the skip link must be a rail destination");
        const labels = railFocus.map(r => r.label);
        for (const want of ["Office", "Elections", "Chamber", "Press", "History"]) assert(labels.includes(want), "missing rail Tab stop " + want);
        for (const r of railFocus) {
          assert(r.inNav && r.inView, `rail stop not fully visible: ${r.label} ${JSON.stringify(r.rect)}`);
          assert(r.matched && r.outlineStyle === "solid" && r.outlineWidth >= 2, `rail focus ring missing on ${r.label}: ${r.outlineStyle} ${r.outlineWidth}`);
          assert(r.navScrollTop === 0 && r.navScrollW[0] === r.navScrollW[1], `rail scrolled or overflowed during keyboard use: ${r.navScrollTop} ${r.navScrollW}`);
        }
        await p.keyboard.press("Enter");
        await p.locator('main.view[data-screen="History"]').waitFor();
        await p.waitForTimeout(200);
        const mainByTab = {};
        for (const tabName of tabs) {
          await p.evaluate(t => { tab = t; PRO = null; render(); }, tabName);
          await p.waitForTimeout(220);
          await p.evaluate(() => { if (document.activeElement) document.activeElement.blur(); document.body.focus(); });
          const main = [];
          for (let i = 0; i < 45 && main.length < 2; i++) {
            await p.keyboard.press("Tab");
            await p.waitForTimeout(15);
            const r = await p.evaluate(() => {
              const e = document.activeElement, v = e.closest("main.view");
              if (!v) return null;
              const s = getComputedStyle(e), b = e.getBoundingClientRect();
              return { tab: v.dataset.screen, tag: e.tagName, label: (e.getAttribute("aria-label") || e.textContent || "").trim().replace(/\s+/g, " ").slice(0, 30), matched: e.matches(":focus-visible"),
                outlineStyle: s.outlineStyle, outlineWidth: parseFloat(s.outlineWidth), shadow: s.boxShadow !== "none", inView: b.top >= 0 && b.bottom <= innerHeight && b.left >= 0 && b.right <= innerWidth };
            });
            if (r) main.push(r);
          }
          assert(main.length >= 2, `keyboard could not reach controls in ${tabName}`);
          assert(main.every(r => r.tab === tabName), `keyboard focus left ${tabName}`);
          for (const r of main) {
            assert(r.matched, `main focus not focus-visible in ${tabName}: ${r.label}`);
            assert((r.outlineStyle !== "none" && r.outlineWidth >= 2) || r.shadow, `main focus ring missing on ${tabName}: ${r.label}`);
            assert(r.inView, `main focus target outside viewport in ${tabName}: ${r.label}`);
          }
          mainByTab[tabName] = main;
        }
        keyRows.push({ config: "1280x720 sc125 ts125", rail: railFocus, main: mainByTab, reachedHistoryByKeyboard: true });
        assert.deepEqual(errors, []);
      } finally { await ctx.close(); }
    }
    assert(flags.railFixed, "must exercise and fix the 1280x720 sc125 rail overflow");
    assert(flags.barFixed, "must exercise and fix the clipped next-election line");
    assert(flags.seatingFixed.includes("1280x720") && flags.seatingFixed.includes("1440x900"), "must exercise and fix the narrow Legislature seating plan");
    fs.writeFileSync(receiptPath, JSON.stringify({ schema: "federalis-ch146-desktop-ui/1", package: "desktop-preview", configs, tabs, flags, rows, keyboard: keyRows }, null, 2));
    console.log("PASS CH146 desktop UI: 6 configs x 5 tabs before/after, exact save/RNG/text/control parity, no overflow, full rail + next-election line, readable Legislature seating, keyboard focus and activation");
  } finally { await browser.close(); await new Promise(r => server.server.close(r)); }
})().catch(e => { console.error(e); process.exitCode = 1; });
