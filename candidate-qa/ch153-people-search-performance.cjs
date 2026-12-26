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
  const browser = await chromium.launch({ headless: true, executablePath: process.env.REPUBLIC_BROWSER || process.env.CHROMIUM_EXECUTABLE || undefined });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage(), errors = [];
  // Playwright's waitForFunction evaluates a string under the page's CSP.
  // Send the predicate directly and preserve the packaged script policy.
  async function waitUntil(predicate, arg, { timeout = 30000 } = {}) {
    const deadline = performance.now() + timeout;
    do {
      if (await p.evaluate(predicate, arg)) return;
      await p.waitForTimeout(25);
    } while (performance.now() < deadline);
    throw new Error("Timed out waiting for " + predicate);
  }
  p.on("pageerror", e => errors.push(String(e)));
  p.on("dialog", d => d.accept());
  try {
    await p.goto(server.url + "?ch80=1", { waitUntil: "load" });
    await waitUntil(() => typeof newGame === "function" && SB.ready && !SB.busy && !SB.pending);
    await p.evaluate(() => {
      newGame({ st: "OH", pt: "D", sd: 42, nm: "Search Perf QA", start: "office", age: 35 });
      G.intro = 0; MN.on = 0; tab = "People"; render();
    });
    await waitUntil(() => document.querySelectorAll(".r80-row").length > 0);
    const startState = await p.evaluate(() => ({ q: G.n.q, r: R, save: saveText() }));
    await p.evaluate(() => { const b = [...document.querySelectorAll("main button")].find(x => (x.textContent || "").trim() === "U.S. House"); if (!b) throw Error("U.S. House tab missing"); b.click(); });
    await waitUntil(() => document.querySelectorAll(".r80-row").length === 435);
    await p.waitForTimeout(400);
    // Chamber generation changes the fictional names. Compare exact IDs
    // with the underlying members, independently of the roster rendering.
    const matches = await p.evaluate(() => members("USH").filter(m => !m.P &&
      [m.nm,m.job,FNAME(m.fac)].some(v => /anna/i.test(v || ""))).map(m=>m.id).sort((a,b)=>a-b));
    assert.ok(matches.length > 0 && matches.length < 435);
    const renderedIDs = () => p.locator(".r80-row").evaluateAll(rows =>
      rows.map(b => Number(b.dataset.r80Row)).sort((a,b)=>a-b));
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
    assert.equal(typing.rows, matches.length);
    assert.deepEqual(await renderedIDs(), matches, "all and only matching House colleagues");
    assert.deepEqual(typing.snap, { shown: matches.length, all: 435, grp: { k: "all", id: null }, hist: "all", sort: "role" }, "visible roster state matches results");
    assert.equal(typing.status, `${matches.length} of 435 colleagues match · U.S. House`, "status announces the filtered count");
    assert.equal(typing.focus, "people-search", "search keeps keyboard focus while typing");
    assert.equal(typing.value, "anna", "input keeps the typed text");
    // Real keyboard path: clear search, type again, then clear to restore all 435 rows.
    await p.evaluate(() => { const inp = document.querySelector("#people-search"); inp.value = ""; inp.dispatchEvent(new Event("input", { bubbles: true })); });
    await waitUntil(() => document.querySelectorAll(".r80-row").length === 435);
    await p.locator("#people-search").focus();
    await p.keyboard.type("anna", { delay: 40 });
    await waitUntil(count => document.querySelectorAll(".r80-row").length === count, matches.length);
    assert.deepEqual(await renderedIDs(), matches, "keyboard and synthetic input return the same matches");
    assert.equal(await p.locator("#people-search").inputValue(), "anna");
    assert.equal(await p.evaluate(() => document.activeElement && document.activeElement.id), "people-search", "typed keys keep focus in the search box");
    assert.equal(await p.locator(".r80-status").textContent(), `${matches.length} of 435 colleagues match · U.S. House`);
    const tClear = await p.evaluate(async () => {
      const t0 = performance.now(), inp = document.querySelector("#people-search");
      inp.value = ""; inp.dispatchEvent(new Event("input", { bubbles: true }));
      while (document.querySelectorAll(".r80-row").length !== 435 && performance.now() - t0 < 3000) await new Promise(r => requestAnimationFrame(r));
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      return +(performance.now() - t0).toFixed(2);
    });
    assert.equal(await p.evaluate(() => window.S80snap().shown), 435, "clearing search restores all 435 rows");
    assert.equal(await p.evaluate(() => document.activeElement && document.activeElement.id), "people-search", "clearing search keeps focus");
    // Roster interactions (sort, party filter): the first painted frame must come at once;
    // the rest of the long roster fills over the next frames and stays complete.
    // First painted frame = the next frame plus one task after its paint.
    const measureSort = () => p.evaluate(async () => {
      const fp = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
      const btn = document.querySelector('[data-r80-col="name"]'); btn.focus();
      const t0 = performance.now(); btn.click(); await fp();
      const first = +(performance.now() - t0).toFixed(1), atPaint = document.querySelectorAll(".r80-row").length;
      while (document.querySelectorAll(".r80-row").length !== 435 && performance.now() - t0 < 3000) await new Promise(r => requestAnimationFrame(r));
      return { first, total: +(performance.now() - t0).toFixed(1), atPaint, rows: document.querySelectorAll(".r80-row").length, focus: document.activeElement && document.activeElement.getAttribute("data-r80-col"), sort: window.S80snap().sort, first_name: document.querySelector(".r80-row .r80-who b").textContent };
    });
    const sort2 = await measureSort();
    assert.equal(sort2.rows, 435, "sort keeps all 435 rows after the fill finishes");
    assert.equal(sort2.sort, "name", "column click changes the sort");
    assert.equal(sort2.focus, "name", "sort keeps keyboard focus on the column button");
    const measureSelect = async (value, expectedRows) => p.evaluate(async ({ value, expectedRows }) => {
      const fp = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
      const sel = document.querySelector("#people-party"); sel.focus();
      const t0 = performance.now(); sel.value = value; sel.dispatchEvent(new Event("change", { bubbles: true })); await fp();
      const first = +(performance.now() - t0).toFixed(1), atPaint = document.querySelectorAll(".r80-row").length;
      while (document.querySelectorAll(".r80-row").length !== window.S80snap().shown && performance.now() - t0 < 3000) await new Promise(r => requestAnimationFrame(r));
      const rows = [...document.querySelectorAll(".r80-row")];
      return { first, total: +(performance.now() - t0).toFixed(1), atPaint, rows: rows.length, focus: document.activeElement && document.activeElement.id, allD: value === "D" ? rows.every(r => (who(Number(r.dataset.r80Row)) || {}).p === "D") : true };
    }, { value, expectedRows });
    const partyD2 = await measureSelect("D", 225);
    assert.ok(partyD2.rows > 0 && partyD2.rows < 435, "party filter reduces the roster");
    assert.equal(partyD2.allD, true, "only Democratic colleagues remain after the fill");
    assert.equal(partyD2.focus, "people-party", "party filter keeps focus on the select");
    const partyAll2 = await measureSelect("all", 435);
    assert.equal(partyAll2.rows, 435, "clearing the party filter restores all 435 rows");
    // Keyboard End reaches the last row once the roster has filled.
    const endFocus = await p.evaluate(async () => {
      const first = document.querySelector(".r80-row"); first.focus();
      first.dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true, cancelable: true }));
      const rows = [...document.querySelectorAll(".r80-row")];
      return { active: document.activeElement && document.activeElement.getAttribute("data-r80-row"), last: rows[rows.length - 1].getAttribute("data-r80-row") };
    });
    assert.equal(endFocus.active, endFocus.last, "End moves focus to the last colleague");
    await p.evaluate(() => document.querySelector(".r80-row").focus());
    // Party filter updates the visible desk roster through peopleRefresh().
    await p.selectOption("#people-party", "D");
    await waitUntil(() => { const n = window.S80snap().shown; return n > 0 && n < 435 && document.querySelectorAll(".r80-row").length === n; });
    const filtered = await p.evaluate(() => {
      const rows = [...document.querySelectorAll(".r80-row")], snap = window.S80snap();
      return { rows: rows.length, snap, allD: rows.every(r => (who(Number(r.dataset.r80Row)) || {}).p === "D"), status: document.querySelector(".r80-status").textContent };
    });
    assert.ok(filtered.rows > 0 && filtered.rows < 435, "party filter reduces the roster");
    assert.equal(filtered.rows, filtered.snap.shown, "visible rows match filtered count");
    assert.equal(filtered.allD, true, "only Democratic colleagues remain");
    assert.equal(filtered.status, `${filtered.rows} of 435 colleagues match · U.S. House`);
    await p.selectOption("#people-party", "all");
    await waitUntil(() => document.querySelectorAll(".r80-row").length === 435);
    // Column sort button and sort select still work after the refresh change.
    await p.locator('[data-r80-col="role"]').click();
    await waitUntil(() => window.S80snap().sort === "role" && document.querySelectorAll(".r80-row").length === 435);
    assert.equal(await p.locator("#people-sort").inputValue(), "role", "column sort updates the sort select");
    await p.locator('[data-r80-col="name"]').click();
    await waitUntil(() => window.S80snap().sort === "name" && document.querySelectorAll(".r80-row").length === 435);
    assert.equal(await p.locator("#people-sort").inputValue(), "name", "column sort updates the sort select");
    await p.selectOption("#people-sort", "role");
    await waitUntil(() => window.S80snap().sort === "role");
    // No-match state still appears and clears.
    await p.evaluate(() => { const inp = document.querySelector("#people-search"); inp.value = "zzzz-no-such-member"; inp.dispatchEvent(new Event("input", { bubbles: true })); });
    await waitUntil(() => document.querySelectorAll(".r80-row").length === 0 && !!document.querySelector(".r80-empty"));
    await p.evaluate(() => { const inp = document.querySelector("#people-search"); inp.value = ""; inp.dispatchEvent(new Event("input", { bubbles: true })); });
    await waitUntil(() => document.querySelectorAll(".r80-row").length === 435);
    // Clear filters: the empty-state button and the bar button clear in place, keep focus and restore all rows.
    await p.evaluate(() => { const inp = document.querySelector("#people-search"); inp.value = "zzzz-no-such-member"; inp.dispatchEvent(new Event("input", { bubbles: true })); });
    await waitUntil(() => !!document.querySelector(".r80-empty [data-r80-clear]"));
    await p.locator(".r80-empty [data-r80-clear]").click();
    await waitUntil(() => document.querySelectorAll(".r80-row").length === 435, null, { timeout: 6000 });
    const clearEmpty = await p.evaluate(() => {
      const ae = document.activeElement, v = s => { const e = document.querySelector(s); return e ? e.value : null; }, sn = window.S80snap();
      return { rows: document.querySelectorAll(".r80-row").length, activeRow: ae && ae.getAttribute && ae.getAttribute("data-r80-row"), focusRow: ae && ae.dataset ? ae.dataset.r80Row || null : null, q: v("#people-search"), party: v("#people-party"), trust: v("#people-trust"), sort: v("#people-sort"), hist: sn.hist, grp: sn.grp, status: (document.querySelector(".r80-status") || {}).textContent };
    });
    assert.equal(clearEmpty.rows, 435, "the empty-state Clear filters button restores all 435 rows");
    assert.deepEqual([clearEmpty.q, clearEmpty.party, clearEmpty.trust, clearEmpty.sort, clearEmpty.hist], ["", "all", "all", "role", "all"], "empty-state Clear filters resets the controls");
    assert.deepEqual(clearEmpty.grp, { k: "all", id: null }, "empty-state Clear filters resets the group filter");
    assert.equal(clearEmpty.status, "435 of 435 colleagues · U.S. House", "empty-state Clear filters updates the count");
    assert.ok(clearEmpty.focusRow && clearEmpty.focusRow === clearEmpty.activeRow, `empty-state Clear filters moves focus to the first colleague (${clearEmpty.focusRow} !== ${clearEmpty.activeRow})`);
    // Bar Clear filters with the party filter active (party R).
    await p.selectOption("#people-party", "R");
    await waitUntil(() => { const n = window.S80snap().shown; return n > 0 && n < 435; });
    const barBtn = p.locator(".people-filters button.s", { hasText: "Clear filters" });
    await barBtn.click();
    await waitUntil(() => document.querySelectorAll(".r80-row").length === 435, null, { timeout: 6000 });
    const clearBar = await p.evaluate(() => {
      const ae = document.activeElement, v = s => { const e = document.querySelector(s); return e ? e.value : null; }, sn = window.S80snap();
      return { rows: document.querySelectorAll(".r80-row").length, focusText: ae ? (ae.textContent || "").trim() : "", focusInFilters: !!(ae && ae.closest && ae.closest(".people-filters")), q: v("#people-search"), party: v("#people-party"), trust: v("#people-trust"), sort: v("#people-sort"), hist: sn.hist, status: (document.querySelector(".r80-status") || {}).textContent };
    });
    assert.equal(clearBar.rows, 435, "the bar Clear filters button restores all 435 rows");
    assert.deepEqual([clearBar.q, clearBar.party, clearBar.trust, clearBar.sort, clearBar.hist], ["", "all", "all", "role", "all"], "bar Clear filters resets the controls");
    assert.equal(clearBar.status, "435 of 435 colleagues · U.S. House", "bar Clear filters updates the count");
    assert.ok(clearBar.focusInFilters && /Clear filters/.test(clearBar.focusText), `bar Clear filters keeps focus on its button (${clearBar.focusText})`);
    // Pinned dossier from a scrolled roster: opening and closing keep the roster position, the rows and
    // focus. Closing must not rebuild the list; the close button and Escape both work.
    const dossier = await p.evaluate(async () => {
      const fp = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
      const scroller = () => document.querySelector(".shell > .main");
      const row = document.querySelectorAll(".r80-row")[200];
      const id = Number(row.dataset.r80Row);
      row.scrollIntoView({ block: "center" });
      await fp();
      const y0 = scroller().scrollTop;
      const t0 = performance.now(); row.click(); await fp();
      const openMs = +(performance.now() - t0).toFixed(1);
      const r1 = document.querySelector(`[data-r80-row="${id}"]`).getBoundingClientRect();
      const hintOf = () => document.querySelector(".r80-nodoss");
      const opened = { ms: openMs, y: scroller().scrollTop, visible: r1.top < innerHeight && r1.bottom > 0, drawer: !!document.querySelector(".r80-doss .drawer"), hintHidden: hintOf() ? hintOf().hidden : null, focusRow: document.activeElement && document.activeElement.getAttribute && document.activeElement.getAttribute("data-r80-row") };
      await fp();
      const x = document.querySelector(".r80-doss .drawer .x");
      const t1 = performance.now(); x.click(); await fp();
      const closeMs = +(performance.now() - t1).toFixed(1);
      const ae = document.activeElement, r2 = document.querySelector(`[data-r80-row="${id}"]`).getBoundingClientRect(), rowEl = document.querySelector(`[data-r80-row="${id}"]`);
      const closed = { ms: closeMs, y: scroller().scrollTop, visible: r2.top < innerHeight && r2.bottom > 0, drawer: !!document.querySelector(".r80-doss .drawer"), nodoss: !!document.querySelector(".r80-nodoss"), hintHidden: hintOf() ? hintOf().hidden : null, focusRow: ae && ae.getAttribute && ae.getAttribute("data-r80-row"), stillOn: rowEl.classList.contains("on"), pressed: rowEl.getAttribute("aria-pressed"), rows: document.querySelectorAll(".r80-row").length };
      await fp();
      document.querySelector(`[data-r80-row="${id}"]`).click(); await fp();
      const yBefore = scroller().scrollTop, ae2 = document.activeElement;
      (ae2 || document.body).dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })); await fp();
      const ae3 = document.activeElement;
      const esc = { drawer: !!document.querySelector(".r80-doss .drawer"), nodoss: !!document.querySelector(".r80-nodoss"), hintHidden: hintOf() ? hintOf().hidden : null, y: scroller().scrollTop, yBefore, focusRow: ae3 && ae3.getAttribute && ae3.getAttribute("data-r80-row"), rows: document.querySelectorAll(".r80-row").length };
      return { id, y0, opened, closed, esc };
    });
    assert.ok(dossier.y0 > 1000, `the scrolled roster starts below the top (${dossier.y0})`);
    assert.equal(dossier.opened.drawer, true, "row click opens the pinned dossier");
    assert.ok(Math.abs(dossier.opened.y - dossier.y0) <= 2, `opening a dossier keeps the roster scroll position (${dossier.opened.y} vs ${dossier.y0})`);
    assert.equal(dossier.opened.visible, true, "the chosen row stays on screen after the dossier opens");
    assert.equal(dossier.opened.focusRow, String(dossier.id), "opening keeps focus on the colleague row");
    assert.equal(dossier.opened.hintHidden, true, "the open dossier hides the empty hint");
    assert.equal(dossier.closed.drawer, false, "the close button removes the pinned dossier");
    assert.equal(dossier.closed.nodoss, true, "the close button restores the empty dossier hint");
    assert.equal(dossier.closed.hintHidden, false, "the close button shows the empty dossier hint");
    assert.ok(Math.abs(dossier.closed.y - dossier.y0) <= 2, `closing a dossier keeps the roster scroll position (${dossier.closed.y} vs ${dossier.y0})`);
    assert.equal(dossier.closed.visible, true, "the chosen row stays on screen after closing");
    assert.equal(dossier.closed.focusRow, String(dossier.id), "the close button returns focus to the colleague row");
    assert.equal(dossier.closed.stillOn, false, "the closed row is no longer marked selected");
    assert.equal(dossier.closed.pressed, "false", "the closed row is not pressed");
    assert.equal(dossier.closed.rows, 435, "closing keeps all 435 rows");
    assert.equal(dossier.esc.drawer, false, "Escape closes the pinned dossier");
    assert.equal(dossier.esc.nodoss, true, "Escape restores the empty dossier hint");
    assert.equal(dossier.esc.hintHidden, false, "Escape shows the empty dossier hint");
    assert.ok(Math.abs(dossier.esc.y - dossier.esc.yBefore) <= 2, `Escape close keeps the roster scroll position (${dossier.esc.y} vs ${dossier.esc.yBefore})`);
    assert.equal(dossier.esc.focusRow, String(dossier.id), "Escape close returns focus to the colleague row");
    assert.equal(dossier.esc.rows, 435, "Escape close keeps all 435 rows");
    // Choosing a second colleague while a dossier is open swaps the dossier in place: one drawer,
    // new glance, mark moves, roster and scroll stay put, focus follows the chosen row.
    const switching = await p.evaluate(async () => {
      const fp = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
      const scroller = () => document.querySelector(".shell > .main"), rows = document.querySelectorAll(".r80-row");
      const a = Number(rows[10].dataset.r80Row), b = Number(rows[11].dataset.r80Row);
      rows[10].click(); await fp();
      const y = scroller().scrollTop;
      rows[11].click(); await fp();
      const ae = document.activeElement, drawer = document.querySelector(".r80-doss .drawer"), hint = document.querySelector(".r80-nodoss");
      const res = { a, b, scrollDelta: Math.abs(scroller().scrollTop - y), drawers: document.querySelectorAll(".r80-doss .drawer").length, glance: drawer ? drawer.querySelector(".r80-glance")?.getAttribute("data-r80-glance") : null, role: drawer ? drawer.getAttribute("role") : null, label: drawer ? drawer.getAttribute("aria-label") : null, aOn: document.querySelector(`[data-r80-row="${a}"]`).classList.contains("on"), bOn: document.querySelector(`[data-r80-row="${b}"]`).classList.contains("on"), bPressed: document.querySelector(`[data-r80-row="${b}"]`).getAttribute("aria-pressed"), focusRow: ae && ae.getAttribute && ae.getAttribute("data-r80-row"), hintHidden: hint ? hint.hidden : null, rows: document.querySelectorAll(".r80-row").length, mode: document.querySelector('[data-r80-dyn="doss"]').dataset.mode };
      const x = document.querySelector(".r80-doss .drawer .x"); if (x) { x.click(); await fp(); }
      return res;
    });
    assert.equal(switching.drawers, 1, "switching colleague keeps one pinned drawer");
    assert.equal(switching.glance, String(switching.b), "switching colleague shows the new glance");
    assert.equal(switching.role, "region", "the pinned dossier stays a region");
    assert.ok(/^Pinned dossier: /.test(switching.label || ""), `the pinned dossier label names the person (${switching.label})`);
    assert.equal(switching.aOn, false, "the first colleague is no longer marked selected");
    assert.equal(switching.bOn, true, "the second colleague is marked selected");
    assert.equal(switching.bPressed, "true", "the second colleague is pressed");
    assert.equal(switching.focusRow, String(switching.b), "focus follows the second colleague");
    assert.ok(switching.scrollDelta <= 2, `switching colleague keeps the roster scroll (delta ${switching.scrollDelta})`);
    assert.equal(switching.hintHidden, true, "switching colleague keeps the hint hidden");
    assert.equal(switching.rows, 435, "switching colleague keeps all 435 rows");
    assert.equal(switching.mode, "drawer", "the dossier slot stays in drawer mode after switching");
    // An open dossier stays visible when the roster is sorted; the hint stays hidden and the
    // selected row keeps its mark.
    const keepOpen = await p.evaluate(async () => {
      const fp = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
      const row = document.querySelectorAll(".r80-row")[5];
      const id = Number(row.dataset.r80Row);
      row.click(); await fp();
      const col = document.querySelector('[data-r80-col="name"]'); col.focus(); const snapT = performance.now(); col.click(); await fp();
      const snap = window.S80snap();
      while (document.querySelectorAll(".r80-row").length !== snap.shown && performance.now() - snapT < 3000) await new Promise(r => requestAnimationFrame(r));
      await fp();
      const drawer = document.querySelector(".r80-doss .drawer"), hint = document.querySelector(".r80-nodoss");
      const res = { drawer: !!drawer && !drawer.hidden, hintHidden: hint ? hint.hidden : null, selected: !!document.querySelector(`[data-r80-row="${id}"].on`), focusCol: document.activeElement && document.activeElement.getAttribute && document.activeElement.getAttribute("data-r80-col"), sort: window.S80snap().sort, rows: document.querySelectorAll(".r80-row").length, mode: document.querySelector('[data-r80-dyn="doss"]').dataset.mode };
      const x = document.querySelector(".r80-doss .drawer .x"); if (x) { x.click(); await fp(); }
      const sel = document.querySelector("#people-sort"); sel.focus(); sel.value = "role"; sel.dispatchEvent(new Event("change", { bubbles: true })); await fp();
      while (document.querySelectorAll(".r80-row").length !== 435) await new Promise(r => requestAnimationFrame(r));
      await fp();
      return res;
    });
    assert.equal(keepOpen.drawer, true, "sorting keeps the open dossier visible");
    assert.equal(keepOpen.hintHidden, true, "sorting keeps the empty hint hidden under the dossier");
    assert.equal(keepOpen.selected, true, "sorting keeps the selected row marked");
    assert.equal(keepOpen.focusCol, "name", "sorting keeps focus on the sort column");
    assert.equal(keepOpen.sort, "name", "sorting applies the chosen order");
    assert.equal(keepOpen.rows, 435, "sorting with an open dossier restores all rows after the fill");
    assert.equal(keepOpen.mode, "drawer", "the dossier slot stays in drawer mode");
    // Chamber tabs switch in place: the roster changes, the clicked tab keeps focus and the
    // roster returns to the top instead of dropping focus to the page.
    const chamber = await p.evaluate(async () => {
      const fp = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
      const scroller = () => document.querySelector(".shell > .main");
      scroller().scrollTop = 2000; await fp();
      const clickTab = async name => {
        const b = [...document.querySelectorAll(".people-tabs button")].find(x => (x.textContent || "").trim() === name);
        b.focus();
        const t0 = performance.now(); b.click(); await fp();
        const first = +(performance.now() - t0).toFixed(1), atPaint = document.querySelectorAll(".r80-row").length, snap = window.S80snap();
        while (document.querySelectorAll(".r80-row").length !== snap.shown && performance.now() - t0 < 3000) await new Promise(r => requestAnimationFrame(r));
        await fp();
        const ae = document.activeElement;
        return { first, atPaint, rows: document.querySelectorAll(".r80-row").length, snap, scrollTop: scroller().scrollTop, focusTab: !!(ae && ae.closest && ae.closest(".people-tabs")), focusText: ae ? (ae.textContent || "").trim() : "", on: [...document.querySelectorAll(".people-tabs button.on")].map(x => (x.textContent || "").trim()) };
      };
      const sh = await clickTab("State House");
      const house = await clickTab("U.S. House");
      return { sh, house };
    });
    assert.equal(chamber.sh.rows, 98, "the State House tab shows its 98 members");
    assert.deepEqual(chamber.sh.on, ["State House"], "the State House tab is marked active");
    assert.equal(chamber.sh.focusTab, true, "the State House tab keeps keyboard focus");
    assert.equal(chamber.sh.focusText, "State House", "focus stays on the clicked State House tab");
    assert.equal(chamber.sh.scrollTop, 0, "switching chamber returns the roster to the top");
    assert.equal(chamber.house.rows, 435, "the U.S. House tab shows its 435 members");
    assert.deepEqual(chamber.house.on, ["U.S. House"], "the U.S. House tab is marked active");
    assert.equal(chamber.house.focusTab, true, "the U.S. House tab keeps keyboard focus");
    assert.equal(chamber.house.focusText, "U.S. House", "focus stays on the clicked U.S. House tab");
    assert.equal(chamber.house.scrollTop, 0, "switching back to the House returns the roster to the top");
    const endState = await p.evaluate(() => ({ q: G.n.q, r: R, save: saveText() }));
    assert.deepEqual(endState, startState, "People search, filter and sort do not change save or RNG");
    assert.deepEqual(errors, [], "no page errors");
    const receipt = { schema: "republic.ch153.people-search-performance/1", root, viewport: "1440x900", typing, medianKeyPaintMs: median(typing.keyTimes), clearPaintedMs: tClear, sortClick: sort2, partyD: partyD2, partyAll: partyAll2, endFocus, filtered, clearEmpty, clearBar, dossier, keepOpen, chamber, saveRngParity: true, errors };
    if (out) { fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, JSON.stringify(receipt, null, 2) + "\n"); }
    // Collect the entire interaction trace even when an early frame misses its budget.
    assert.ok(median(typing.keyTimes) < 70, `median per-key paint ${median(typing.keyTimes)} ms must be under 70 ms`);
    assert.ok(sort2.first < 90, `first painted frame after a sort click ${sort2.first} ms must be under 90 ms`);
    assert.ok(partyD2.first < 90, `first painted frame after a party filter ${partyD2.first} ms must be under 90 ms`);
    assert.ok(partyAll2.first < 90, `first painted frame after clearing the filter ${partyAll2.first} ms must be under 90 ms`);
    assert.ok(dossier.closed.ms < 60, `closing a dossier painted in ${dossier.closed.ms} ms, must be under 60 ms`);
    assert.ok(chamber.sh.first < 90, `first painted frame after a chamber switch ${chamber.sh.first} ms must be under 90 ms`);
    console.log("PASS", JSON.stringify({ medianKeyPaintMs: receipt.medianKeyPaintMs, keyTimes: typing.keyTimes, settleAfterLastKey: typing.settleAfterLastKey, clearPaintedMs: tClear, sortClick: { first: sort2.first, total: sort2.total, atPaint: sort2.atPaint, focus: sort2.focus }, partyD: { first: partyD2.first, total: partyD2.total, rows: partyD2.rows }, partyAll: { first: partyAll2.first, total: partyAll2.total }, filteredRows: filtered.rows, clearEmptyFocus: clearEmpty.focusRow, clearBarFocus: clearBar.focusText, dossier: { openMs: dossier.opened.ms, openY: dossier.opened.y, closeMs: dossier.closed.ms, closeY: dossier.closed.y, closeFocus: dossier.closed.focusRow, escFocus: dossier.esc.focusRow }, switching: { drawers: switching.drawers, focusRow: switching.focusRow === String(switching.b), scrollDelta: switching.scrollDelta }, keepOpen: { rows: keepOpen.rows, drawer: keepOpen.drawer, hintHidden: keepOpen.hintHidden, focusCol: keepOpen.focusCol }, chamber: { shFirst: chamber.sh.first, shFocus: chamber.sh.focusText, houseFirst: chamber.house.first, houseFocus: chamber.house.focusText }, saveRngParity: true, errors }));
  } finally {
    await ctx.close(); await browser.close(); await new Promise(r => server.server.close(r));
  }
})().catch(e => { console.error(e.stack || e); process.exitCode = 1; });
