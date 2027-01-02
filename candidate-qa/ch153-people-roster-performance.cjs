"use strict";
// CH153 People roster performance/regression check on the packaged desktop.
// The shipped CH80 People desk renders all 435 U.S. House rows. This verifies the
// CSS off-screen paint optimization keeps the full roster, scrolling, filter, click
// and save/RNG parity. Timing is recorded as render+2*rAF paint time, not FPS.
// Usage: node candidate-qa/ch153-people-roster-performance.cjs [root=desktop-preview] [out.json]
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict"), { chromium } = require("playwright");
const root = path.resolve(process.argv[2] || "desktop-preview");
const out = process.argv[3] ? path.resolve(process.argv[3]) : null;
const server = require(path.join(root, "tools/runtime-profile/launch.cjs")).start(root, { desktop: true, testPort: 32052 });
const median = a => { const s = [...a].sort((x, y) => x - y); return +s[Math.floor(s.length / 2)].toFixed(2); };
(async () => {
  await server.listen();
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage(), errors = [];
  p.on("pageerror", e => errors.push(String(e)));
  p.on("dialog", d => d.accept());
  try {
    await p.goto(server.url, { waitUntil: "load" });
    await p.waitForFunction(() => typeof newGame === "function" && SB.ready && !SB.busy && !SB.pending);
    await p.evaluate(() => {
      newGame({ st: "OH", pt: "D", sd: 42, nm: "Roster Perf QA", start: "office", age: 35 });
      G.intro = 0; MN.on = 0; tab = "People"; render();
    });
    await p.waitForFunction(() => document.querySelectorAll(".r80-row").length > 0);
    const start = await p.evaluate(() => ({ q: G.n.q, r: R, save: saveText() }));
    await p.evaluate(() => { const b = [...document.querySelectorAll("main button")].find(x => (x.textContent || "").trim() === "U.S. House"); if (!b) throw Error("U.S. House tab missing"); b.click(); });
    await p.waitForFunction(() => document.querySelectorAll(".r80-row").length === 435);
    await p.waitForTimeout(300);
    const shape = await p.evaluate(() => {
      const rows = [...document.querySelectorAll(".r80-row")], lis = [...document.querySelectorAll(".r80-list > li")];
      const list = document.querySelector(".r80-list");
      return {
        rows: rows.length, listItems: lis.length,
        nodes: document.getElementById("app").getElementsByTagName("*").length,
        markup: document.getElementById("app").innerHTML.length,
        contentVisibility: getComputedStyle(lis[0]).contentVisibility,
        containIntrinsic: getComputedStyle(lis[0]).containIntrinsicBlockSize,
        rowHeight: +rows[0].getBoundingClientRect().height.toFixed(2),
        listScrollHeight: list.scrollHeight,
        names: rows.map(r => r.querySelector(".r80-who b") && r.querySelector(".r80-who b").textContent).filter(Boolean).length
      };
    });
    assert.equal(shape.rows, 435, "all U.S. House rows remain in DOM");
    assert.equal(shape.listItems, 435, "all list items remain in DOM");
    assert.equal(shape.names, 435, "all member names remain present");
    assert.equal(shape.contentVisibility, "auto", "off-screen rows use content-visibility:auto");
    assert.match(shape.containIntrinsic, /112px/, "intrinsic block size preserves scroll height");
    assert.equal(shape.rowHeight, 112, "first row keeps rendered height");
    assert.equal(shape.listScrollHeight, 435 * 112, "scroll height unchanged");
    const cycles = [];
    for (let i = 0; i < 3; i++) {
      await p.evaluate(() => { const b = [...document.querySelectorAll("main button")].find(x => (x.textContent || "").trim() === "State House"); if (b) b.click(); });
      await p.waitForFunction(() => document.querySelectorAll(".r80-row").length === 98);
      await p.evaluate(() => { const b = [...document.querySelectorAll("main button")].find(x => (x.textContent || "").trim() === "U.S. House"); if (!b) throw Error("U.S. House tab missing"); b.click(); });
      await p.waitForFunction(() => document.querySelectorAll(".r80-row").length === 435);
      await p.waitForTimeout(250);
      cycles.push(await p.evaluate(async () => {
        const t0 = performance.now(); render(); const sync = performance.now() - t0;
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        return { sync: +sync.toFixed(2), painted: +(performance.now() - t0).toFixed(2), rows: document.querySelectorAll(".r80-row").length };
      }));
    }
    // Search filters the full roster and clearing restores all 435 rows.
    await p.evaluate(() => { const inp = document.querySelector("#people-search"); inp.value = "zzzz-no-such-member"; inp.dispatchEvent(new Event("input", { bubbles: true })); });
    await p.waitForFunction(() => document.querySelectorAll(".r80-row").length === 0 && !!document.querySelector(".r80-empty"));
    await p.evaluate(() => { const inp = document.querySelector("#people-search"); inp.value = ""; inp.dispatchEvent(new Event("input", { bubbles: true })); });
    await p.waitForFunction(() => document.querySelectorAll(".r80-row").length === 435);
    // Last row renders after scrolling and remains clickable.
    const bottom = await p.evaluate(async () => {
      const li = document.querySelector(".r80-list > li:last-child"), row = li.querySelector(".r80-row");
      row.scrollIntoView({ block: "end" });
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      await new Promise(r => setTimeout(r, 250));
      const rect = row.getBoundingClientRect(), img = row.querySelector("img"), id = row.getAttribute("data-r80-row");
      return { id: Number(id), y: +rect.y.toFixed(1), h: +rect.height.toFixed(1), visible: rect.top < innerHeight && rect.bottom > 0, imgLoaded: img ? img.complete && img.naturalWidth > 0 : false, scrollH: document.querySelector(".r80-list").scrollHeight };
    });
    assert.equal(bottom.visible, true, "last row is visible after scroll");
    assert.equal(bottom.imgLoaded, true, "last row portrait loads when scrolled into view");
    assert.equal(bottom.h, 112, "last row rendered height matches");
    await p.evaluate(id => { document.querySelector(`[data-r80-row="${id}"]`).click(); }, bottom.id);
    await p.waitForFunction(id => typeof PRO !== "undefined" && PRO === id, bottom.id);
    assert.equal(await p.locator(".r80-ws .drawer .profile-identity").count(), 1, "last row opens pinned dossier");
    const end = await p.evaluate(() => ({ q: G.n.q, r: R, save: saveText() }));
    assert.deepEqual(end, start, "People presentation and scrolling do not change save or RNG");
    assert.deepEqual(errors, [], "no page errors");
    const receipt = { schema: "federalis.ch153.people-roster-performance/1", root, viewport: "1440x900", shape, cycles, medianRenderSyncMs: median(cycles.map(c => c.sync)), medianRenderPaintedMs: median(cycles.map(c => c.painted)), bottom, saveRngParity: true, errors };
    if (out) { fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, JSON.stringify(receipt, null, 2) + "\n"); }
    console.log("PASS", JSON.stringify({ shape: { rows: shape.rows, nodes: shape.nodes, markup: shape.markup, contentVisibility: shape.contentVisibility, rowHeight: shape.rowHeight, listScrollHeight: shape.listScrollHeight }, medianRenderSyncMs: receipt.medianRenderSyncMs, medianRenderPaintedMs: receipt.medianRenderPaintedMs, bottom, saveRngParity: true, errors }));
  } finally {
    await ctx.close(); await browser.close(); await new Promise(r => server.server.close(r));
  }
})().catch(e => { console.error(e.stack || e); process.exitCode = 1; });
