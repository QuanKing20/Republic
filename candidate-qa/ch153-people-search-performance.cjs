"use strict";
// CH153 People search responsiveness on the packaged desktop (CH80 desk, ?ch80=1).
// Reproduces keystroke jank on the 435-member U.S. House roster: each search key
// rebuilt the hidden legacy card grid (#people-cards, 435 cards and portraits) and
// the visible roster. This verifies search/filter/sort results, focus, save/RNG
// parity and per-keystroke paint time. Timing is input-to-2*rAF paint time, not FPS.
// Usage: node candidate-qa/ch153-people-search-performance.cjs [root=desktop-preview] [out.json]
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict"), { chromium } = require("playwright");
const root = path.resolve(process.argv[2] || "desktop-preview");
const out = process.argv[3] ? path.resolve(process.argv[3]) : null;
const server = require(path.join(root, "tools/runtime-profile/launch.cjs")).start(root, { desktop: true, testPort: 48054 });
const median = a => { const s = [...a].sort((x, y) => x - y); return +s[Math.floor(s.length / 2)].toFixed(2); };
(async () => {
  await server.listen();
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage(), errors = [];
  p.on("pageerror", e => errors.push(String(e)));
  p.on("dialog", d => d.accept());
  try {
    await p.goto(server.url + "?ch80=1", { waitUntil: "load" });
    await p.waitForFunction(() => typeof newGame === "function" && SB.ready && !SB.busy && !SB.pending);
    await p.evaluate(() => {
      newGame({ st: "OH", pt: "D", sd: 42, nm: "Search Perf QA", start: "office", age: 35 });
      G.intro = 0; MN.on = 0; tab = "People"; render();
    });
    await p.waitForFunction(() => document.querySelectorAll(".r80-row").length > 0);
    const startState = await p.evaluate(() => ({ q: G.n.q, r: R, save: saveText() }));
    await p.evaluate(() => { const b = [...document.querySelectorAll("main button")].find(x => (x.textContent || "").trim() === "U.S. House"); if (!b) throw Error("U.S. House tab missing"); b.click(); });
    await p.waitForFunction(() => document.querySelectorAll(".r80-row").length === 435);
    await p.waitForTimeout(400);
    // Fast typing with per-key paint time: 4 keys, 70 ms apart, then wait for the final result.
    const typing = await p.evaluate(async () => {
      const inp = document.querySelector("#people-search"); inp.focus();
      const raf2 = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const keyTimes = [];
      let lastKey = 0;
      for (const ch of ["a", "n", "n", "a"]) {
        const t0 = performance.now();
        inp.value = inp.value + ch; inp.dispatchEvent(new Event("input", { bubbles: true }));
        await raf2();
        keyTimes.push(+(performance.now() - t0).toFixed(2));
        lastKey = performance.now();
        await new Promise(r => setTimeout(r, 70));
      }
      const expected = window.S80snap().shown, tSettle = performance.now();
      while (document.querySelectorAll(".r80-row").length !== expected && performance.now() - tSettle < 3000) await new Promise(r => requestAnimationFrame(r));
      await raf2();
      return { keyTimes, settleAfterLastKey: +(performance.now() - lastKey).toFixed(2), rows: document.querySelectorAll(".r80-row").length, snap: window.S80snap(), status: (document.querySelector(".r80-status") || {}).textContent, focus: document.activeElement && document.activeElement.id, value: inp.value };
    });
    assert.equal(typing.rows, 5, "search 'anna' shows 5 matching U.S. House colleagues");
    assert.deepEqual(typing.snap, { shown: 5, all: 435, grp: { k: "all", id: null }, hist: "all", sort: "role" }, "visible roster state matches results");
    assert.equal(typing.status, "5 of 435 colleagues match · U.S. House", "status announces the filtered count");
    assert.equal(typing.focus, "people-search", "search keeps keyboard focus while typing");
    assert.equal(typing.value, "anna", "input keeps the typed text");
    assert.ok(median(typing.keyTimes) < 70, `median per-key paint ${median(typing.keyTimes)} ms must be under 70 ms`);
    // Real keyboard path: clear search, type again, then clear to restore all 435 rows.
    await p.evaluate(() => { const inp = document.querySelector("#people-search"); inp.value = ""; inp.dispatchEvent(new Event("input", { bubbles: true })); });
    await p.waitForFunction(() => document.querySelectorAll(".r80-row").length === 435);
    await p.locator("#people-search").focus();
    await p.keyboard.type("anna", { delay: 40 });
    await p.waitForFunction(() => document.querySelectorAll(".r80-row").length === 5);
    assert.equal(await p.locator("#people-search").inputValue(), "anna");
    assert.equal(await p.evaluate(() => document.activeElement && document.activeElement.id), "people-search", "typed keys keep focus in the search box");
    assert.equal(await p.locator(".r80-status").textContent(), "5 of 435 colleagues match · U.S. House");
    const tClear = await p.evaluate(async () => {
      const t0 = performance.now(), inp = document.querySelector("#people-search");
      inp.value = ""; inp.dispatchEvent(new Event("input", { bubbles: true }));
      while (document.querySelectorAll(".r80-row").length !== 435 && performance.now() - t0 < 3000) await new Promise(r => requestAnimationFrame(r));
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      return +(performance.now() - t0).toFixed(2);
    });
    assert.equal(await p.evaluate(() => window.S80snap().shown), 435, "clearing search restores all 435 rows");
    assert.equal(await p.evaluate(() => document.activeElement && document.activeElement.id), "people-search", "clearing search keeps focus");
    // Party filter updates the visible desk roster through peopleRefresh().
    await p.selectOption("#people-party", "D");
    await p.waitForFunction(() => { const n = window.S80snap().shown; return n > 0 && n < 435 && document.querySelectorAll(".r80-row").length === n; });
    const filtered = await p.evaluate(() => {
      const rows = [...document.querySelectorAll(".r80-row")], snap = window.S80snap();
      return { rows: rows.length, snap, allD: rows.every(r => (who(Number(r.dataset.r80Row)) || {}).p === "D"), status: document.querySelector(".r80-status").textContent };
    });
    assert.ok(filtered.rows > 0 && filtered.rows < 435, "party filter reduces the roster");
    assert.equal(filtered.rows, filtered.snap.shown, "visible rows match filtered count");
    assert.equal(filtered.allD, true, "only Democratic colleagues remain");
    assert.equal(filtered.status, `${filtered.rows} of 435 colleagues match · U.S. House`);
    await p.selectOption("#people-party", "all");
    await p.waitForFunction(() => document.querySelectorAll(".r80-row").length === 435);
    // Column sort button and sort select still work after the refresh change.
    await p.locator('[data-r80-col="name"]').click();
    await p.waitForFunction(() => window.S80snap().sort === "name" && document.querySelectorAll(".r80-row").length === 435);
    assert.equal(await p.locator("#people-sort").inputValue(), "name", "column sort updates the sort select");
    await p.selectOption("#people-sort", "role");
    await p.waitForFunction(() => window.S80snap().sort === "role");
    // No-match state still appears and clears.
    await p.evaluate(() => { const inp = document.querySelector("#people-search"); inp.value = "zzzz-no-such-member"; inp.dispatchEvent(new Event("input", { bubbles: true })); });
    await p.waitForFunction(() => document.querySelectorAll(".r80-row").length === 0 && !!document.querySelector(".r80-empty"));
    await p.evaluate(() => { const inp = document.querySelector("#people-search"); inp.value = ""; inp.dispatchEvent(new Event("input", { bubbles: true })); });
    await p.waitForFunction(() => document.querySelectorAll(".r80-row").length === 435);
    const endState = await p.evaluate(() => ({ q: G.n.q, r: R, save: saveText() }));
    assert.deepEqual(endState, startState, "People search, filter and sort do not change save or RNG");
    assert.deepEqual(errors, [], "no page errors");
    const receipt = { schema: "republic.ch153.people-search-performance/1", root, viewport: "1440x900", typing, medianKeyPaintMs: median(typing.keyTimes), clearPaintedMs: tClear, filtered, saveRngParity: true, errors };
    if (out) { fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, JSON.stringify(receipt, null, 2) + "\n"); }
    console.log("PASS", JSON.stringify({ medianKeyPaintMs: receipt.medianKeyPaintMs, keyTimes: typing.keyTimes, settleAfterLastKey: typing.settleAfterLastKey, clearPaintedMs: tClear, filteredRows: filtered.rows, saveRngParity: true, errors }));
  } finally {
    await ctx.close(); await browser.close(); await new Promise(r => server.server.close(r));
  }
})().catch(e => { console.error(e.stack || e); process.exitCode = 1; });
