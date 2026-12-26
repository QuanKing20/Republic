"use strict";
// CH153: CH79 editorial overlay work only on added nodes after a list or panel update.
// On the 435-member U.S. House roster, every childList insertion used to re-walk every
// text node in the view (computed style and client rects per node, including hidden nodes).
// This verifies the same classes, exact-text rewrites and timing for a new node inserted
// next to the roster, plus untouched save/RNG state. Timing is insertion-to-2*rAF paint.
// Usage: node candidate-qa/ch153-ch79-incremental.cjs [root=desktop-preview] [out.json]
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict"), { chromium } = require("playwright");
const root = path.resolve(process.argv[2] || "desktop-preview");
const out = process.argv[3] ? path.resolve(process.argv[3]) : null;
const server = require(path.join(root, "tools/runtime-profile/launch.cjs")).start(root, { desktop: true, testPort: 48058 });
(async () => {
  await server.listen();
  const browser = await chromium.launch({ headless: true, executablePath: process.env.REPUBLIC_BROWSER || process.env.CHROMIUM_EXECUTABLE || undefined });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage(), errors = [];
  p.on("pageerror", e => errors.push(String(e)));
  p.on("dialog", d => d.accept());
  try {
    await p.goto(server.url + "?ch80=1", { waitUntil: "load" });
    await p.waitForFunction(() => typeof newGame === "function" && SB.ready && !SB.busy && !SB.pending);
    await p.evaluate(() => {
      newGame({ st: "OH", pt: "D", sd: 42, nm: "CH79 QA", start: "office", age: 35 });
      G.intro = 0; MN.on = 0; tab = "People"; render();
    });
    await p.waitForFunction(() => document.querySelectorAll(".r80-row").length > 0);
    await p.waitForTimeout(500);
    const startState = await p.evaluate(() => ({ q: G.n.q, r: R, save: saveText() }));
    const ch79 = await p.evaluate(() => ({ on: document.documentElement.dataset.ch79 === "on", readable: document.querySelectorAll(".r80-ws .ch79-readable").length }));
    assert.equal(ch79.on, true, "CH79 is active on the default launcher");
    assert.ok(ch79.readable > 0, "CH79 readable classes exist on the People desk before the probe");
    await p.evaluate(() => { const b = [...document.querySelectorAll(".people-tabs button")].find(x => (x.textContent || "").trim() === "U.S. House"); b.click(); });
    await p.waitForFunction(() => document.querySelectorAll(".r80-row").length === 435, { timeout: 8000 });
    await p.waitForTimeout(500);
    // Hidden single-node insertions beside the 435-row roster measure the overlay walk alone: the
    // old overlay re-walked every text node in the view on each insertion, the new one walks only
    // the added node. The median of 5 insertions must stay under 50 ms.
    const hidden = await p.evaluate(async () => {
      const fp = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
      const slot = document.querySelector('[data-r80-dyn="doss"]'), times = [];
      for (let i = 0; i < 5; i++) {
        const d = document.createElement("span"); d.id = "ch79-qa-hidden"; d.style.display = "none"; d.textContent = "hidden probe " + i;
        const t0 = performance.now(); slot.append(d); await fp(); times.push(+(performance.now() - t0).toFixed(1));
        d.remove(); await fp();
      }
      const sorted = [...times].sort((a, b) => a - b);
      return { times, median: sorted[Math.floor(sorted.length / 2)] };
    });
    assert.ok(hidden.median < 50, `hidden node insertions had a median paint of ${hidden.median} ms (${hidden.times.join(", ")}), must be under 50 ms`);
    // Insert a small probe next to the dossier slot and check its classes, rewrite and paint frame.
    const probe = await p.evaluate(async () => {
      const fp = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
      const slot = document.querySelector('[data-r80-dyn="doss"]');
      const t0 = performance.now();
      const d = document.createElement("div"); d.id = "ch79-qa-probe";
      d.innerHTML = '<span style="font-size:11px;font-family:Georgia,serif">has not dealt with you</span><span style="font-size:11px;font-family:Arial,sans-serif">Probe tiny text</span>';
      slot.append(d);
      await fp();
      const ms = +(performance.now() - t0).toFixed(1);
      const spans = [...d.querySelectorAll("span")];
      const res = {
        ms,
        readable: d.querySelectorAll(".ch79-readable").length,
        serif: d.querySelectorAll(".ch79-serif").length,
        sans: d.querySelectorAll(".ch79-sans").length,
        rewritten: spans[0].textContent,
        tiny: spans[1].textContent,
        rows: document.querySelectorAll(".r80-row").length
      };
      d.remove();
      await fp();
      return res;
    });
    assert.equal(probe.readable, 2, "small new text nodes get the readable class");
    assert.equal(probe.serif, 1, "new Georgia text gets the serif class");
    assert.equal(probe.sans, 1, "new Arial text gets the sans class");
    assert.equal(probe.rewritten, "No prior interaction", "the exact People rewrite still applies to new text");
    assert.equal(probe.tiny, "Probe tiny text", "unchanged text is kept");
    assert.equal(probe.rows, 435, "the roster stays mounted while the new node is styled");
    assert.ok(probe.ms < 70, `styling a new node beside the 435-row roster painted in ${probe.ms} ms, must be under 70 ms`);
    // Screen changes still style the new view (full pass on a new view or screen).
    const screens = await p.evaluate(async () => {
      const fp = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
      const res = {};
      for (const t of ["Office", "Economy", "Executive", "Justice"]) {
        tab = t; PRO = null; render(); await fp(); await fp();
        const v = document.querySelector("main.view");
        res[t] = { screen: v.dataset.screen, styled: v.querySelectorAll(".ch79-readable,.ch79-serif,.ch79-sans").length };
      }
      tab = "People"; PRO = null; render(); await fp();
      return res;
    });
    for (const t of ["Office", "Economy", "Executive", "Justice"]) {
      assert.equal(screens[t].screen, t, `the ${t} screen renders`);
      assert.ok(screens[t].styled > 0 || t === "Executive" || t === "Justice", `${t} keeps its transcript styling where text is small or serif/sans`);
    }
    const endState = await p.evaluate(() => ({ q: G.n.q, r: R, save: saveText() }));
    assert.deepEqual([endState.q, endState.r, endState.save], [startState.q, startState.r, startState.save], "the probe and screen checks do not change the career, RNG or save");
    assert.deepEqual(errors, [], `no page errors: ${errors.join("; ")}`);
    const result = { ch79, hidden, probe, screens, saveRngParity: true, errors };
    console.log("PASS", JSON.stringify(result));
    if (out) fs.writeFileSync(out, JSON.stringify(result, null, 2) + "\n");
  } finally {
    await browser.close();
  }
  process.exit(0);
})().catch(e => { console.error(e && e.stack || e); process.exit(1); });
