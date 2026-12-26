"use strict";
// CH154B independent browser audit for PR #852 exact head 4a3ad4a9:
// loopback launcher resource coverage, startup, Draft/Laws/Legislature focus continuity,
// storylines function, career advance, console/page errors and screenshots.
// Usage: node candidate-qa/ch154b-852-browser-audit.cjs <preview-root> <out-dir>
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict"), { chromium } = require("playwright");
const root = path.resolve(process.argv[2] || "desktop-preview");
const outDir = path.resolve(process.argv[3] || "candidate-qa/ch154b-evidence/852-shots");
const launch = require(path.join(root, "tools/runtime-profile/launch.cjs"));
const CFG = { st: "OH", pt: "D", sd: 42, nm: "852 Audit", ix: -40, start: "office", se: "comp", pri: ["edu", "hlt"], age: 40 };
(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const app = launch.start(root, { desktop: true, testPort: 48068 }); await app.listen();
  const receipt = { schema: "republic.ch154b.audit-852/1", root, testedAt: new Date().toISOString(), receipt: app.receipt, resources: {}, screens: {}, shots: [], console: [], pageErrors: [], failedResponses: [], checks: [] };
  const check = (name, cond, detail) => { receipt.checks.push({ name, ok: !!cond, detail }); if (!cond) throw Error("FAIL " + name + (detail ? ": " + JSON.stringify(detail).slice(0, 400) : "")); };
  let browser = null;
  try {
    // ---- loopback HTTP coverage of every local resource referenced by index.html ----
    const htmlRes = await fetch(app.url);
    check("index 200", htmlRes.status === 200, htmlRes.status);
    const html = (await htmlRes.text()).replace(/<!--[\s\S]*?-->/g, "");
    const refs = new Set();
    for (const [tag] of html.matchAll(/<(?:script|link|img|source|audio|video)\b[^>]*>/gi)) {
      const m = tag.match(/\s(?:href|src)\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/i);
      if (!m) continue;
      const u = new URL(m[1] || m[2] || m[3], htmlRes.url);
      if (u.origin === app.origin) refs.add(u.href);
    }
    const failures = [];
    for (const href of refs) {
      const r = await fetch(href, { redirect: "manual" });
      const type = r.headers.get("content-type") || "", name = new URL(href).pathname;
      if (r.status !== 200 || !(await r.arrayBuffer()).byteLength || (name.endsWith(".js") && !type.includes("javascript")) || (name.endsWith(".css") && !type.includes("text/css"))) failures.push({ name, status: r.status, type });
    }
    receipt.resources = { localRefs: refs.size, failures, hasCh151Css: refs.has(app.origin + "/src/ch151-focus.css"), hasCh151Js: refs.has(app.origin + "/src/ch151-focus.js"), hasStorylines: refs.has(app.origin + "/src/storylines.js") };
    check("180 local references", refs.size === 180, refs.size);
    check("all local references serve 200 with non-empty correct type", failures.length === 0, failures);
    check("ch151-focus CSS/JS and storylines are referenced", receipt.resources.hasCh151Css && receipt.resources.hasCh151Js && receipt.resources.hasStorylines);
    browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_EXECUTABLE || undefined });
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const p = await ctx.newPage();
    p.on("console", m => { if (["error", "warning"].includes(m.type())) receipt.console.push({ type: m.type(), text: m.text() }); });
    p.on("pageerror", e => receipt.pageErrors.push(String(e)));
    p.on("response", r => { if (r.status() >= 400) receipt.failedResponses.push(r.status() + " " + r.url()); });
    const shot = async name => { const file = path.join(outDir, name + ".png"); await p.screenshot({ path: file, fullPage: false }); receipt.shots.push({ name, file: path.basename(file), bytes: fs.statSync(file).size }); };
    await p.goto(app.url, { waitUntil: "load" });
    await p.waitForFunction(() => typeof newGame === "function" && typeof SB !== "undefined" && SB.ready && !SB.busy && !SB.pending, null, { timeout: 30000 });
    await p.getByRole("button", { name: /New career/i }).first().waitFor({ state: "visible", timeout: 15000 });
    const boot = await p.evaluate(() => ({
      slTick: typeof window.slTick,
      focusHelper: window.__ch151Focus === true,
      focusCssActive: [...document.styleSheets].some(s => s.href && s.href.endsWith("/src/ch151-focus.css") && !s.disabled),
      hasStoryContent: typeof STY !== "undefined" && !!STY && Object.keys(STY).length > 0
    }));
    receipt.boot = boot;
    check("startup helper checks", boot.slTick === "function" && boot.focusHelper && boot.focusCssActive && boot.hasStoryContent, boot);
    check("no startup errors", receipt.pageErrors.length === 0 && receipt.failedResponses.length === 0 && receipt.console.filter(c => c.type === "error").length === 0, { errors: receipt.pageErrors, failed: receipt.failedResponses, console: receipt.console });
    await shot("852-startup");
    // ---- start a fixed-seed career and exercise each screen ----
    const startState = await p.evaluate(cfg => {
      newGame(cfg); G.intro = 0; MN.on = 0; MNU = 0; if (G.en && !G.en.seen) G.en.seen = 1; tab = "Office"; PRO = null; render();
      return { q: G.n.q, r: R, screen: document.querySelector("main.view").dataset.screen };
    }, CFG);
    check("new career opens Office", startState.screen === "Office" && typeof startState.q === "number", startState);
    // storylines tick
    const storyTick = await p.evaluate(() => { const before = G.n.q; const rv = slTick(); return { rv: String(rv), q: G.n.q, before, hist: G.sx && Array.isArray(G.sx.hist) ? G.sx.hist.length : -1 }; });
    check("slTick runs without error", typeof storyTick.rv === "string", storyTick);
    await p.evaluate(() => { tab = "Stories"; PRO = null; render(); });
    await p.waitForFunction(() => document.querySelector('main.view[data-screen="Stories"]'));
    await p.waitForTimeout(400);
    const stories = await p.evaluate(() => { const v = document.querySelector('main.view[data-screen="Stories"]'); return { screen: v.dataset.screen, text: (v.innerText || "").trim().length }; });
    check("Stories screen renders content", stories.text > 50, stories);
    await shot("852-stories");
    // career advance through the real Advance button
    const qBefore = await p.evaluate(() => G.n.q);
    await p.evaluate(() => { tab = "Office"; PRO = null; render(); });
    await p.waitForSelector('#bar button[onclick="nq(1)"]');
    await p.click('#bar button[onclick="nq(1)"]');
    await p.waitForFunction(q0 => typeof G !== "undefined" && G && G.n.q > q0, qBefore, { timeout: 15000 });
    await p.waitForFunction(() => SB.ready && !SB.busy && !SB.pending, null, { timeout: 15000 }).catch(() => { });
    const advance = await p.evaluate(() => ({ q: G.n.q, r: R, screen: document.querySelector("main.view") && document.querySelector("main.view").dataset.screen }));
    receipt.advance = advance;
    check("Advance a quarter increases the quarter", advance.q > qBefore, { qBefore, advance });
    await shot("852-advance");
    // close any queue/decision drawer without changing the game
    await p.evaluate(() => { if (document.querySelector(".drawer .x")) document.querySelector(".drawer .x").click(); });
    await p.waitForTimeout(200);
    // Draft
    await p.evaluate(() => { tab = "Draft"; PRO = null; TTL = "Chamber Audit Act"; TXT = "Spend $20 million on education."; DR = null; DRC = 0; DFID = 0; TTLX = 0; render(); });
    await p.waitForFunction(() => document.querySelector('main.view[data-screen="Draft"]'));
    await p.waitForTimeout(350);
    await shot("852-draft-editor");
    const draftAction = await p.evaluate(async () => {
      const b = [...document.querySelectorAll('main.view[data-screen="Draft"] button')].find(x => /Analyze bill/i.test(x.textContent || "") && !x.disabled);
      if (!b) return { missing: true };
      b.focus(); b.click();
      await new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const a = document.activeElement, v = document.querySelector('main.view[data-screen="Draft"]');
      return { missing: false, screen: v ? v.dataset.screen : null, analysis: !!document.querySelector(".draft-analysis-title"), focusTag: a && a.tagName, focusText: a ? (a.getAttribute("aria-label") || a.textContent || "").trim().replace(/\s+/g, " ").slice(0, 60) : null, focusInMain: !!(a && a.closest && a.closest("main.view")), focusInVp: !!(a && a.getBoundingClientRect && (() => { const r = a.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.top >= 0 && r.bottom <= innerHeight; })()) };
    });
    check("Draft Analyze keeps focus in the Draft view", !draftAction.missing && draftAction.focusTag !== "BODY" && draftAction.focusInMain && draftAction.analysis, draftAction);
    await shot("852-draft-analysis");
    // Laws
    await p.evaluate(() => { tab = "Laws"; PRO = null; render(); });
    await p.waitForFunction(() => document.querySelector('main.view[data-screen="Laws"]'));
    await p.waitForTimeout(350);
    const laws = await p.evaluate(() => { const v = document.querySelector('main.view[data-screen="Laws"]'); return { screen: v.dataset.screen, text: (v.innerText || "").trim().length, controls: v.querySelectorAll("button,input,select").length }; });
    check("Laws screen renders content and controls", laws.text > 50 && laws.controls > 0, laws);
    await shot("852-laws");
    // Legislature focus continuity: focus a control, activate with Enter, focus must not drop to body.
    await p.evaluate(() => { tab = "Legislature"; PRO = null; render(); });
    await p.waitForFunction(() => document.querySelector('main.view[data-screen="Legislature"]'));
    await p.waitForTimeout(400);
    const legBefore = await p.evaluate(() => { const v = document.querySelector('main.view[data-screen="Legislature"]'); const b = [...v.querySelectorAll("button:not([disabled])")].find(x => x.getBoundingClientRect().width > 0 && x.getBoundingClientRect().height > 0); if (!b) return { missing: true }; b.focus(); return { missing: false, focusText: (b.getAttribute("aria-label") || b.textContent || "").trim().replace(/\s+/g, " ").slice(0, 60), matched: document.activeElement === b }; });
    check("Legislature has a focusable visible control", !legBefore.missing && legBefore.matched, legBefore);
    await p.keyboard.press("Enter");
    await p.waitForTimeout(500);
    const legAfter = await p.evaluate(() => { const a = document.activeElement, v = document.querySelector("main.view"); return { screen: v ? v.dataset.screen : null, focusTag: a ? a.tagName : null, focusText: a ? (a.getAttribute("aria-label") || a.textContent || "").trim().replace(/\s+/g, " ").slice(0, 60) : null, focusInMain: !!(a && a.closest && a.closest("main.view")), drawer: !!document.querySelector(".drawer") }; });
    check("Legislature action does not drop focus to body", legAfter.focusTag && legAfter.focusTag !== "BODY", legAfter);
    if (legAfter.drawer) { await p.keyboard.press("Escape"); await p.waitForTimeout(350); }
    await shot("852-legislature");
    const legFocusFinal = await p.evaluate(() => { const a = document.activeElement, v = document.querySelector("main.view"); return { screen: v ? v.dataset.screen : null, focusTag: a ? a.tagName : null, focusText: a ? (a.getAttribute("aria-label") || a.textContent || "").trim().replace(/\s+/g, " ").slice(0, 60) : null, focusInMain: !!(a && a.closest && a.closest("main.view")), drawer: !!document.querySelector(".drawer") }; });
    receipt.legislature = { before: legBefore, after: legAfter, final: legFocusFinal };
    receipt.console = receipt.console.filter(c => c.text && !/Download the React DevTools/.test(c.text));
    receipt.screens = { start: startState, storyTick, stories, advance, draftAction, laws, legBefore, legAfter, legFocusFinal };
    const netConsole = receipt.console.filter(c => c.type === "error" && /Failed to load resource/.test(c.text));
    const scriptConsole = receipt.console.filter(c => c.type === "error" && !/Failed to load resource/.test(c.text));
    const unexpectedResponses = receipt.failedResponses.filter(u => !/\/assets\/scenes\/situation-room\.webp$/.test(u));
    receipt.dynamicAssetFailures = receipt.failedResponses;
    receipt.findings = receipt.failedResponses.length ? [{ id: "dynamic-scene-404", severity: "medium", detail: "Stories requests assets/scenes/situation-room.webp, which exists on disk but is not listed in the runtime inventory; the launcher returns 404 and logs one console resource error. Index.html references are still 180/180.", responses: receipt.failedResponses }] : [];
    check("no page errors after screen exercises", receipt.pageErrors.length === 0, receipt.pageErrors);
    check("no unexpected failed responses after screen exercises", unexpectedResponses.length === 0, { failedResponses: receipt.failedResponses, unexpectedResponses });
    check("no script console errors after screen exercises", scriptConsole.length === 0, scriptConsole);
    receipt.pass = true;
    console.log("PASS", JSON.stringify({ resources: receipt.resources, boot, checks: receipt.checks.length, shots: receipt.shots.map(s => s.name + ":" + s.bytes), console: receipt.console.length, pageErrors: receipt.pageErrors.length, failedResponses: receipt.failedResponses.length }));
  } finally {
    if (browser) await browser.close();
    await new Promise(r => app.server.close(r));
    fs.writeFileSync(path.join(outDir, "852-browser-audit.json"), JSON.stringify(receipt, null, 2) + "\n");
  }
})().catch(e => { console.error(e && e.stack || e); process.exitCode = 1; });
