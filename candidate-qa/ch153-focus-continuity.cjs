"use strict";
// CH153 other-screen keyboard focus continuity on the packaged desktop.
// Reproduces focus dropping to <body> when a view control rebuilds the screen
// outside Draft/Laws/Legislature (handled by CH151): People tabs, Economy tabs,
// Energy tabs, Courts tabs, Justice tabs, History tabs and Elections layouts.
// Keyboard Enter activates each control; focus must stay on the equivalent
// rebuilt control with a visible focus ring. Layout changes and dialog/drawer
// openings must not steal focus. Save and RNG must not change.
// Usage: node candidate-qa/ch153-focus-continuity.cjs [root=desktop-preview] [out.json]
const fs = require("node:fs"), path = require("node:path"), { chromium } = require("playwright");
const root = path.resolve(process.argv[2] || "desktop-preview");
const out = process.argv[3] ? path.resolve(process.argv[3]) : null;
const server = require(path.join(root, "tools/runtime-profile/launch.cjs")).start(root, { desktop: true, testPort: 32053 });
const SCENARIOS = [
  { screen: "People", sel: "main .people-tabs button, main .tabs button", steps: ["State Senate", "U.S. House", "U.S. Senate", "Former & candidates", "State House"] },
  { screen: "Economy", sel: "main .subnav button", steps: ["Your state", "Federal budget", "The nation"] },
  { screen: "Energy", sel: "main .subnav button", steps: ["The nation", "Policy", "Your grid"] },
  { screen: "Courts", sel: "main .court-nav .subnav button", steps: ["Ohio courts", "Federal courts"] },
  { screen: "Justice", sel: "main .subnav button", steps: ["Compare states", "Your state"] },
  { screen: "History", sel: "main .subnav button", steps: ["The world", "Your career"] },
  { screen: "Elections", sel: "main .rk-switch button", steps: ["B · Standings sheet", "C · Terrain desk", "A · Race board"] }
];
async function activeInfo(p) {
  return p.evaluate(() => {
    const a = document.activeElement, v = document.querySelector("main.view"), m = document.querySelector(".main");
    if (!a) return { tag: null };
    const r = a.getBoundingClientRect(), s = getComputedStyle(a), mr = m ? m.getBoundingClientRect() : null;
    const ring = (s.outlineStyle !== "none" && parseFloat(s.outlineWidth) >= 1) || s.boxShadow !== "none";
    return {
      tag: a.tagName, id: a.id, cls: String(a.className).slice(0, 40),
      text: (a.getAttribute("aria-label") || a.textContent || "").trim().replace(/\s+/g, " ").slice(0, 60),
      inMain: !!(a.closest && a.closest("main.view")), screen: v ? v.dataset.screen : null,
      body: a === document.body, visible: r.width > 0 && r.height > 0 && r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth,
      focusVisible: a.matches(":focus-visible"), ring, inDialog: !!(a.closest && a.closest(".drawer, dialog[open]"))
    };
  });
}
(async () => {
  await server.listen();
  const browser = await chromium.launch({ headless: true });
  const configs = [{ name: "1280x720-ts100", W: 1280, H: 720, ts: 100 }, { name: "1440x900-ts125", W: 1440, H: 900, ts: 125 }];
  const results = { schema: "federalis.ch153.focus-continuity/1", root, configs: {}, checks: [], failures: [], errors: [] };
  const check = (name, cond, detail) => { results.checks.push({ name, ok: !!cond, detail }); if (!cond) { results.failures.push({ name, detail }); console.log("FAIL", name, detail !== undefined ? JSON.stringify(detail).slice(0, 300) : ""); } };
  try {
    for (const cfg of configs) {
      const ctx = await browser.newContext({ viewport: { width: cfg.W, height: cfg.H } });
      const p = await ctx.newPage(), errors = [];
      p.on("pageerror", e => errors.push(String(e)));
      p.on("response", r => { if (r.status() >= 400) errors.push(r.status() + " " + r.url()); });
      try {
        await p.goto(server.url, { waitUntil: "load" });
        await p.waitForFunction(() => typeof newGame === "function" && (typeof SB === "undefined" || !SB.enabled || (SB.ready && !SB.pending && !SB.busy)));
        await p.evaluate(ts => {
          newGame({ st: "OH", pt: "D", sd: 42, nm: "Focus Continuity QA", start: "office", age: 35 });
          G.intro = 0; MN.on = 0; stSet("sc", 100, true); stSet("ts", ts, true);
          tab = "Office"; PRO = null; render();
        }, cfg.ts);
        await p.evaluate(() => document.fonts.ready);
        await p.waitForTimeout(400);
        const startState = await p.evaluate(() => ({ q: G.n.q, rng: R, save: saveText() }));
        const nav = async screen => {
          await p.evaluate(label => {
            const b = [...document.querySelectorAll(".rail nav button.nv")].find(x => x.getAttribute("aria-label") === label);
            if (!b) throw Error("missing rail " + label);
            b.click(); window.scrollTo(0, 0);
          }, screen);
          await p.waitForTimeout(350);
        };
        const cfgRes = { actions: [], negative: {} };
        for (const sc of SCENARIOS) {
          await nav(sc.screen);
          for (const step of sc.steps) {
            const found = await p.evaluate(({ sel, step }) => {
              const list = [...document.querySelectorAll(sel)];
              const el = list.find(b => (b.textContent || "").trim().replace(/\s+/g, " ") === step);
              if (!el) return { missing: true, choices: list.map(b => (b.textContent || "").trim()) };
              el.focus();
              return { ok: document.activeElement === el };
            }, { sel: sc.sel, step });
            if (found.missing) { check(`[${cfg.name}] ${sc.screen}: ${step} control present`, false, found); continue; }
            await p.keyboard.press("Enter");
            await p.waitForTimeout(400);
            const a = await activeInfo(p);
            cfgRes.actions.push({ screen: sc.screen, step, active: a });
            const ok = !a.body && a.tag === "BUTTON" && a.inMain && a.screen === sc.screen && a.text === step && a.visible && a.focusVisible && a.ring;
            check(`[${cfg.name}] ${sc.screen}: ${step} keeps focus on the rebuilt control`, ok, a);
          }
        }
        // Negative control 1: a screen-changing control still moves focus to the new view, not a stale button.
        await nav("Chamber");
        const switchBtn = await p.evaluate(() => {
          const b = [...document.querySelectorAll("main.view button")].find(x => (x.textContent || "").trim() === "Draft a bill");
          if (!b) return false; b.focus(); return document.activeElement === b;
        });
        if (switchBtn) {
          await p.keyboard.press("Enter"); await p.waitForTimeout(450);
          const a = await activeInfo(p);
          cfgRes.negative.screenSwitch = a;
          check(`[${cfg.name}] screen-changing control moves focus to the new view`, a.screen === "Draft" && !a.body && a.inMain && a.tag === "MAIN", a);
        }
        // Negative control 2: opening a profile drawer keeps focus inside the drawer.
        await nav("Stories");
        const profileBtn = await p.evaluate(() => {
          const b = [...document.querySelectorAll("main.view button")].find(x => /^Open profile of /.test(x.getAttribute("aria-label") || ""));
          if (!b) return null; b.focus(); return b.getAttribute("aria-label");
        });
        if (profileBtn) {
          await p.keyboard.press("Enter"); await p.waitForTimeout(500);
          const a = await activeInfo(p);
          cfgRes.negative.profileDrawer = { opener: profileBtn, active: a };
          check(`[${cfg.name}] opening a profile drawer keeps focus in the drawer`, a.inDialog && !a.body, a);
          await p.keyboard.press("Escape"); await p.waitForTimeout(400);
          const back = await activeInfo(p);
          cfgRes.negative.profileDrawerClose = back;
          check(`[${cfg.name}] closing the profile drawer returns focus to its opener`, !back.body && back.inMain && back.tag === "BUTTON", back);
        }
        const endState = await p.evaluate(() => ({ q: G.n.q, rng: R, save: saveText() }));
        check(`[${cfg.name}] focus changes do not change save, quarter or RNG`, startState.q === endState.q && startState.rng === endState.rng && startState.save === endState.save, { start: startState.q, end: endState.q, rngSame: startState.rng === endState.rng, saveSame: startState.save === endState.save });
        check(`[${cfg.name}] no page errors`, errors.length === 0, errors.slice(0, 5));
        cfgRes.errors = errors;
        results.configs[cfg.name] = cfgRes;
        results.errors.push(...errors);
      } finally { await ctx.close(); }
    }
    if (out) { fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, JSON.stringify(results, null, 2) + "\n"); }
    console.log(JSON.stringify({ passed: results.failures.length === 0, checks: results.checks.length, failures: results.failures.length, firstFailures: results.failures.slice(0, 6) }));
    if (results.failures.length) process.exitCode = 1;
  } finally {
    await browser.close(); await new Promise(r => server.server.close(r));
  }
})().catch(e => { console.error(e.stack || e); process.exitCode = 2; });
