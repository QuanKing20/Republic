"use strict";
// People page: clicking a name must show that person's file on the screen. At 1440 it opened 9,600 pixels below the page.
const test = require("node:test"), assert = require("node:assert/strict"), { openLauncher } = require("./helpers/launcher.js");
let chromium = null; try { chromium = require("playwright").chromium; } catch (e) { /* the shards without a browser skip it; browser-tests runs it */ }
test("a clicked colleague's file opens in view at every desktop width", { skip: chromium ? false : "playwright is not installed", timeout: 180000 }, async t => {
  const L = require("../tools/qa/screens/lib.js"), l = await openLauncher(), b = await chromium.launch(); t.after(async () => { await b.close(); l.close(); });
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(); await p.goto(l.url); await p.waitForTimeout(1500); await L.career(p, "legislator");
  await p.evaluate(() => { G.mm = []; QREP = null; tab = "People"; render(); }); await p.waitForTimeout(800);
  for (const [width, height] of [[1440, 900], [1500, 900], [1560, 900], [1706, 919], [1280, 720], [1138, 613], [778, 745]]) {
    await p.setViewportSize({ width, height }); await p.waitForTimeout(400);
    for (const n of [0, 12, 40]) {
      const row = p.locator(".r80-row").nth(n), nm = (await row.locator(".r80-who b").first().innerText()).trim(); await row.scrollIntoViewIfNeeded(); await row.click(); await p.waitForTimeout(500);
      const r = await p.evaluate(() => { const d = [...document.querySelectorAll(".drawer")].find(e => e.offsetWidth), b = e => e.getBoundingClientRect(), x = b(d.querySelector(".x")), hit = document.elementFromPoint(x.x + x.width / 2, x.y + x.height / 2); return { bar: b(document.querySelector(".top.dossier-ribbon")).bottom, card: b(d.querySelector(".profile-identity")).top, w: b(d).width, h2: d.querySelector("h2").innerText, x: !!hit && hit.classList.contains("x") }; });
      const at = `${width}, person ${n + 1}: `; assert.ok(nm.includes(r.h2) || r.h2.includes(nm), at + `${r.h2} is not ${nm}`); assert.ok(r.x, at + "the close button can be clicked"); assert.ok(r.w >= 300, at + `the file is only ${Math.round(r.w)} wide`);
      assert.ok(r.card >= r.bar - 1 && r.card < height * .6, at + `the name card starts at ${Math.round(r.card)}; the bar ends at ${Math.round(r.bar)}, the window at ${height}`);
      await p.locator(".drawer:visible .x").first().click(); await p.waitForTimeout(250);
      const y = await row.boundingBox(); assert.ok(y.y > 0 && y.y < height, at + `closing gives the place in the list back (${Math.round(y.y)})`);
    }
  }
});
// 12-30: with the taller first section, "Read Hannah's file" and the cards opened the file under the bottom bar, so the press seemed to do nothing.
// Every kind of button that opens a file is pressed from the top of the page (or from where it stands), then the file is closed again.
for (const [width, height] of [[1706, 919], [1280, 720], [1138, 613], [778, 745]]) test(`every way of opening a file shows it, and closing gives the place back, at ${width}x${height}`, { skip: chromium ? false : "playwright is not installed", timeout: 180000 }, async t => {
  const L = require("../tools/qa/screens/lib.js"), l = await openLauncher(), b = await chromium.launch(); t.after(async () => { await b.close(); l.close(); });
  const p = await (await b.newContext({ viewport: { width, height } })).newPage(); await p.goto(l.url); await p.waitForTimeout(1200); await L.career(p, "legislator"); await L.adv(p, 3);
  const page = async T => { await p.evaluate(T => { G.mm = []; QREP = null; PRO = null; tab = T; render(); appMain().scrollTop = 0; }, T); if (T === "People") await p.waitForSelector("main.view .r80-row", { timeout: 15000 }); await p.waitForTimeout(500); };
  const shown = () => p.evaluate(() => { const d = [...document.querySelectorAll(".drawer")].find(e => e.offsetWidth), b = e => e.getBoundingClientRect(); if (!d) return null; const i = b(d.querySelector(".profile-identity")), x = b(d.querySelector(".x")), h = document.elementFromPoint(x.x + x.width / 2, x.y + x.height / 2); return { card: Math.round(i.top), face: Math.round(b(d.querySelector(".profile-identity h2")).bottom), top: b(document.querySelector(".top.dossier-ribbon")).bottom, bar: b(document.querySelector("#bar")).top, x: !!h && h.classList.contains("x"), nm: d.querySelector("h2").innerText }; });
  const inView = (r, at) => { assert.ok(r, at + ": a file opens"); assert.ok(r.card >= r.top - 1 && r.face <= r.bar, `${at}: ${r.nm}'s name card is at ${r.card}, the bars at ${Math.round(r.top)} and ${Math.round(r.bar)}`); assert.ok(r.x, at + ": the close button can be pressed"); };
  await page("People");
  // One button of every kind, by the part of the page it stands in; the list twice, its second row and one far down.
  const kinds = await p.evaluate(() => { const K = {}; for (const e of document.querySelectorAll("main.view button")) { const o = e.getAttribute("onclick") || ""; if (!e.offsetWidth || e.closest(".drawer") || !(e.dataset.r80Row || /^(openPro|S80open)\(\d+\)/.test(o))) continue; const k = e.dataset.r80Row ? "row" : (e.closest("[data-r80-dyn],section,aside") || e).className + " " + e.className; (K[k] = K[k] || []).push(e); } const out = []; for (const k in K) for (const i of k === "row" ? [1, 40] : [0, K[k].length - 1]) { const e = K[k][i]; if (e && !e.dataset.ask) { e.dataset.ask = 1; out.push([k, e.dataset.r80Row ? `[data-r80-row="${e.dataset.r80Row}"]` : null, e.getAttribute("onclick"), i]); } } return out; });
  assert.ok(kinds.some(k => k[0] === "row") && kinds.some(k => /bst/.test(k[0])) && kinds.some(k => /r80-next/.test(k[0])) && kinds.some(k => /r80-ledger/.test(k[0])) && kinds.length >= 6, "the list, the first section, the leaders' button and the ledger are all pressed: " + kinds.map(k => k[0]).join(" | "));
  for (const [k, row, on, i] of kinds) {
    const at = `${k} ${i}`; await page("People");
    const h = await p.evaluateHandle(([row, on, k]) => row ? document.querySelector(row) : [...document.querySelectorAll("main.view button")].find(e => e.offsetWidth && e.getAttribute("onclick") === on && ((e.closest("[data-r80-dyn],section,aside") || e).className + " " + e.className) === k), [row, on, k]);
    const mid = () => h.evaluate(e => { const r = e.getBoundingClientRect(); if (r.top < 150 || r.bottom > innerHeight - 90) e.scrollIntoView({ block: "center" }); }); await mid(); await p.waitForTimeout(250); await mid(); await p.waitForTimeout(150); /* rows get their true height when they come into view */
    const was = await h.evaluate(e => Math.round(e.getBoundingClientRect().top)); { const q = await h.asElement().boundingBox(); await p.mouse.click(q.x + Math.min(q.width / 2, 60), q.y + q.height / 2); } /* a plain press: the test tool's own click may move the page first */ await p.waitForTimeout(450);
    inView(await shown(), at); await p.locator(".drawer:visible .x").first().click(); await p.waitForTimeout(350);
    const now = await p.evaluate(() => { const a = document.activeElement, r = a.getBoundingClientRect(); return { y: Math.round(r.top), open: !![...document.querySelectorAll(".drawer")].find(e => e.offsetWidth), a: a.tagName, seen: r.bottom > 60 && r.top < innerHeight - 40 }; });
    assert.ok(!now.open, at + ": the file closes"); assert.ok(Math.abs(now.y - was) <= 4, `${at}: pressed at ${was} on the screen, after closing it stands at ${now.y}`); assert.ok(now.a === "BUTTON" && now.seen, at + ": the keyboard is back on a button in view: " + now.a);
  }
  // A card changes who stands in the first section; that person's file opens in view as well.
  await page("People"); await p.locator('main.view .pc-face[onclick^="stgWho("]:visible').first().click(); await p.waitForTimeout(400); await p.locator('main.view .bst-people button[onclick^="S80open("]').click(); await p.waitForTimeout(450); inView(await shown(), "a card, then its file"); await p.locator(".drawer:visible .x").first().click();
  for (const T of ["Office", "Stories", "Chamber", "Elections"]) {
    await page(T === "Chamber" ? "Legislature" : T); const q = p.locator('main.view button[onclick^="openPro("]:visible'); if (!await q.count()) { assert.ok(!/Office|Stories/.test(T), T + " has a person to open"); continue; }
    const e = await q.last().elementHandle(), on = await e.getAttribute("onclick"); for (let i = 0; i < 2; i++) { await e.evaluate(x => { const r = x.getBoundingClientRect(); if (r.top < 150 || r.bottom > innerHeight - 90) x.scrollIntoView({ block: "center" }); }); await p.waitForTimeout(250); }
    const k = await e.boundingBox(); await p.mouse.click(k.x + Math.min(k.width / 2, 40), k.y + k.height / 2); await p.waitForTimeout(450);
    // Here the file lies over the page, so it is judged by what can be seen and pressed.
    await p.waitForFunction(() => { const d = [...document.querySelectorAll(".drawer")].find(x => x.offsetWidth); return d && d.getAnimations({ subtree: true }).every(a => a.playState !== "running"); }, null, { timeout: 10000 });
    const r = await p.evaluate(() => { const d = [...document.querySelectorAll(".drawer")].find(x => x.offsetWidth); if (!d) return null; const hit = x => { const b = x.getBoundingClientRect(), h = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return !!h && (x.contains(h) || h.contains(x)) || (h ? h.tagName + "." + (h.className.baseVal ?? h.className) + " over it at " + Math.round(b.y) : "off the screen at " + Math.round(b.y)); }; return [hit(d.querySelector("h2")), hit(d.querySelector(".x"))]; }); assert.deepEqual(r, [true, true], T + ": the name and the close button are on the screen");
    await p.locator(".drawer:visible .x").first().click(); await p.waitForTimeout(500);
    const y = await p.evaluate(on => [...document.querySelectorAll("main.view button")].some(x => { const r = x.getBoundingClientRect(); return x.offsetWidth && x.getAttribute("onclick") === on && r.top > 40 && r.bottom < innerHeight - 40; }), on); assert.ok(y, T + ": what was pressed is still on the screen after closing");
  }
});
// 2027-01-02: the place was held for 300 milliseconds and only if the file opened within a second and a half. On a computer a quarter as fast the button came back 11 pixels off, at an eighth thousands.
test("on a slow computer closing a file still gives the place back", { skip: chromium ? false : "playwright is not installed", timeout: 400000 }, async t => {
  const L = require("../tools/qa/screens/lib.js"), l = await openLauncher(), b = await chromium.launch(); t.after(async () => { await b.close(); l.close(); });
  const p = await (await b.newContext({ viewport: { width: 1138, height: 613 } })).newPage(); await p.goto(l.url); await p.waitForTimeout(1200); await L.career(p, "legislator"); await L.adv(p, 3);
  const slow = await p.context().newCDPSession(p);
  for (const rate of [4, 8]) {
    await slow.send("Emulation.setCPUThrottlingRate", { rate: 1 }); // the page is built at full speed: building it slowed eight times can take longer than any wait, and is not what is tested
    await p.evaluate(() => { G.mm = []; QREP = null; PRO = null; tab = "People"; render(); appMain().scrollTop = 0; }); await p.waitForSelector("main.view .r80-row"); await p.waitForTimeout(500);
    const h = await p.evaluateHandle(() => [...document.querySelectorAll(".r80-ledger button.lnk")].find(e => e.offsetWidth && /^(openPro|S80open)\(/.test(e.getAttribute("onclick") || ""))); assert.ok(h.asElement(), "the ledger names somebody");
    const mid = () => h.evaluate(e => { const r = e.getBoundingClientRect(); if (r.top < 150 || r.bottom > innerHeight - 90) e.scrollIntoView({ block: "center" }); }); await mid(); await p.waitForTimeout(400); await mid(); await p.waitForTimeout(400); await slow.send("Emulation.setCPUThrottlingRate", { rate });
    const q = await h.asElement().boundingBox(); await p.mouse.click(q.x + Math.min(q.width / 2, 60), q.y + q.height / 2); await p.locator(".drawer:visible .x").first().waitFor({ timeout: 90000 });
    // the file is where it can be read the moment it is there (the whole page used to be drawn again first, with the file below the screen until then)
    const card = await p.evaluate(() => Math.round([...document.querySelectorAll(".drawer")].find(e => e.offsetWidth).querySelector(".profile-identity").getBoundingClientRect().top)); assert.ok(card > 50 && card < 400, `${rate} times slower: the file's name card is at ${card}`);
    await p.waitForTimeout(450); await p.locator(".drawer:visible .x").first().click(); await p.waitForTimeout(3500);
    const y = await p.evaluate(() => document.activeElement.getBoundingClientRect().top); assert.ok(Math.abs(y - q.y) <= 8, `${rate} times slower: pressed at ${Math.round(q.y)}, after closing it stands at ${Math.round(y)}`);
  }
});
// 2027-01-02: a press that redraws the page put the file 749 pixels down in a window of 720, and the page moved up to it only a frame later: most of a second here, more on a slow computer.
test("a file opened from the record is never drawn below the window, at 1280x720", { skip: chromium ? false : "playwright is not installed", timeout: 180000 }, async t => {
  const L = require("../tools/qa/screens/lib.js"), l = await openLauncher(), b = await chromium.launch(); t.after(async () => { await b.close(); l.close(); });
  const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); await p.goto(l.url); await p.waitForTimeout(1200); await L.career(p, "legislator"); await L.adv(p, 3);
  await p.evaluate(() => { G.mm = []; QREP = null; PRO = null; tab = "People"; render(); appMain().scrollTop = 0; }); await p.waitForSelector("main.view .r80-row"); await p.waitForTimeout(500);
  const h = await p.evaluateHandle(() => [...document.querySelectorAll(".r80-ledger button.lnk")].find(e => e.offsetWidth && /^(openPro|S80open)\(/.test(e.getAttribute("onclick") || ""))); assert.ok(h.asElement(), "the ledger names somebody");
  for (let i = 0; i < 2; i++) { await h.evaluate(e => { const r = e.getBoundingClientRect(); if (r.top < 150 || r.bottom > innerHeight - 90) e.scrollIntoView({ block: "center" }); }); await p.waitForTimeout(300); }
  await p.evaluate(() => { window.seenAt = []; const t0 = Date.now(), f = () => { const d = [...document.querySelectorAll(".drawer")].find(e => e.offsetWidth), i = d && d.querySelector(".profile-identity"); if (i) seenAt.push(Math.round(i.getBoundingClientRect().top)); if (Date.now() - t0 < 4000) requestAnimationFrame(f); }; requestAnimationFrame(f); });
  const q = await h.asElement().boundingBox(); await p.mouse.click(q.x + Math.min(q.width / 2, 60), q.y + q.height / 2); await p.waitForTimeout(4200);
  const at = await p.evaluate(() => [...new Set(seenAt)]); assert.ok(at.length, "a file opens"); assert.ok(at.every(y => y >= 0 && y < 600), "every frame shows the name card inside the window: " + at.join(", "));
});
// A name pressed on the People page opens its file beside the list without drawing the page again; with a menu or the guide open, or for nobody, the page is drawn as before.
test("a name on the People page opens its file without drawing the page again", { skip: chromium ? false : "playwright is not installed", timeout: 120000 }, async t => {
  const L = require("../tools/qa/screens/lib.js"), l = await openLauncher(), b = await chromium.launch(); t.after(async () => { await b.close(); l.close(); });
  const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); await p.goto(l.url); await p.waitForTimeout(1200); await L.career(p, "legislator"); await L.adv(p, 3);
  await p.evaluate(() => { G.mm = []; QREP = null; PRO = null; tab = "People"; render(); }); await p.waitForSelector("main.view .r80-row"); await p.waitForTimeout(500);
  const r = await p.evaluate(() => { const M = members("SH").filter(m => !m.P), view = document.querySelector("main.view"), ws = view.querySelector(".r80-ws"), out = {}; openPro(M[3].id); out.same = ws.isConnected && view.isConnected; out.one = [document.querySelector(".drawer h2").textContent, M[3].nm]; openPro(M[9].id); out.two = [[...document.querySelectorAll(".drawer")].filter(e => e.offsetWidth).map(e => e.querySelector("h2").textContent), M[9].nm]; out.pro = PRO === M[9].id; out.nobody = S80quick(-12345); tab = "Office"; out.elsewhere = S80quick(M[3].id); tab = "People"; return out; });
  assert.equal(r.same, true); assert.ok(r.one[0].includes(r.one[1]), r.one.join()); assert.equal(r.two[0].length, 1); assert.ok(r.two[0][0].includes(r.two[1]), r.two.join()); assert.equal(r.pro, true); assert.equal(r.nobody, false); assert.equal(r.elsewhere, false);
  // the player's own name opens the player's own file, over the page as before
  await p.evaluate(() => { PRO = null; tab = "People"; render(); }); await p.waitForTimeout(700); await p.evaluate(() => openPro(0)); await p.waitForTimeout(700);
  assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll(".drawer")].filter(e => e.offsetWidth).map(e => e.querySelector("h2").textContent.includes(G.me.nm))), [true], "your own file opens");
});
// 2027-01-02: closing a file opened from a name asked every button of the page for its width, rows far down the list included, and the browser laid each of them out: one to four seconds without an answer in a small window.
test("closing a file measures the name that was pressed, not every row of the list", { skip: chromium ? false : "playwright is not installed", timeout: 120000 }, async t => {
  const L = require("../tools/qa/screens/lib.js"), l = await openLauncher(), b = await chromium.launch(); t.after(async () => { await b.close(); l.close(); });
  const p = await (await b.newContext({ viewport: { width: 1138, height: 613 } })).newPage(); await p.goto(l.url); await p.waitForTimeout(1200); await L.career(p, "legislator"); await L.adv(p, 3);
  await p.evaluate(() => { G.mm = []; QREP = null; PRO = null; tab = "People"; render(); }); await p.waitForSelector("main.view .r80-row"); await p.waitForTimeout(500);
  const r = await p.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms)), e = [...document.querySelectorAll(".r80-ledger button.lnk")].find(e => /^(openPro|S80open)\(/.test(e.getAttribute("onclick") || "")); e.scrollIntoView({ block: "center" }); await wait(400); e.click(); await wait(600);
    const x = [...document.querySelectorAll(".drawer .x")].find(x => x.offsetWidth), D = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "offsetWidth"), far = new Set(); // rows outside the window that are asked for their width
    Object.defineProperty(HTMLElement.prototype, "offsetWidth", { configurable: true, get() { if (this.matches(".r80-row,.r80-row *,.r80-list button")) far.add(this); return D.get.call(this); } });
    x.click(); const now = far.size; await wait(600); Object.defineProperty(HTMLElement.prototype, "offsetWidth", D);
    return { rows: document.querySelectorAll(".r80-row").length, far: now, closed: ![...document.querySelectorAll(".drawer")].some(d => d.offsetWidth), back: document.activeElement === e };
  });
  assert.ok(r.rows > 50, "a long list: " + r.rows); assert.equal(r.closed, true); assert.equal(r.back, true, "the keyboard is back on the name"); assert.ok(r.far <= 6, r.far + " rows were measured to close one file");
});
