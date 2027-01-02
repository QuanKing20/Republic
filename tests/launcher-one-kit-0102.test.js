"use strict";
// Rounds five to seven (2027-01-02): one kit of buttons, each page's subject whole in the owner's small window, nothing told twice. Real launcher.
const test = require("node:test"), assert = require("node:assert/strict"), path = require("node:path");
let playwright = null; try { playwright = require("playwright"); } catch (_) {}
const ROOT = path.resolve(__dirname, "..");
test("one kit across the pages", { skip: !playwright && "Playwright is not installed" }, async t => {
  const L = require("../tools/qa/screens/lib.js"), { start } = require(ROOT + "/desktop-preview/tools/runtime-profile/launch.cjs");
  let g, port = 48900 + process.pid % 700; for (;; port++) { g = start(ROOT + "/desktop-preview", { desktop: true, testPort: port }); try { await g.listen(); break; } catch (e) { if (e.code !== "EADDRINUSE") throw e; } }
  const b = await playwright.chromium.launch(), p = await (await b.newContext({ viewport: { width: 1138, height: 613 } })).newPage(); t.after(async () => { await b.close(); await new Promise(r => g.server.close(r)); });
  await p.goto(g.url || `http://127.0.0.1:${port}/`); await p.waitForFunction(() => typeof newGame === "function" && typeof render === "function");
  await L.career(p, "legislator"); await p.evaluate(() => { TTL = ""; TXT = "Give a tax credit of $200 to every veteran."; an(); intro(); }); await L.adv(p, 3);
  const go = async tab => { await p.evaluate(t => { G.mm = []; QREP = null; ADV = null; tab = t; render(); }, tab); await p.waitForTimeout(700); };
  await t.test("the main button is the same gold on every page", async () => {
    for (const [tab, sel] of [["Laws", ".bst-law button"], ["State", ".cpn-go"], ["Economy", "button"], ["Energy", "button"], ["People", "button"]]) { await go(tab);
      const gold = await p.evaluate(s => [...document.querySelectorAll("#main-content " + s)].filter(b => b.getClientRects().length && getComputedStyle(b).backgroundColor === "rgb(239, 207, 138)").length, sel); assert.ok(gold >= 1, tab + " has no gold main button"); }
  });
  await t.test("Laws: every law of the book can be opened from its own row, the one at the head too", async () => {
    await go("Laws"); const r = await p.evaluate(() => ({ all: document.querySelectorAll(".ch67-row").length, seen: [...document.querySelectorAll(".ch67-row")].filter(r => r.getClientRects().length).length })); assert.ok(r.all > 2); assert.equal(r.seen, r.all);
  });
  await t.test("small window: no heading lies under a button, the whole half circle and all four plans' buttons are above the bar", async () => {
    await p.setViewportSize({ width: 1138, height: 613 });
    const over = (a, b) => p.evaluate(([a, b]) => { const R = s => [...document.querySelectorAll(s)].filter(e => e.getClientRects().length).map(e => e.getBoundingClientRect()); return R(a).some(x => R(b).some(y => x.left < y.right - 1 && y.left < x.right - 1 && x.top < y.bottom - 1 && y.top < x.bottom - 1)); }, [a, b]);
    const bar = () => p.evaluate(() => document.querySelector("#bar").getBoundingClientRect().top), low = s => p.evaluate(s => Math.max(...[...document.querySelectorAll(s)].filter(e => e.getClientRects().length).map(e => e.getBoundingClientRect().bottom)), s);
    await go("Legislature"); assert.ok(await p.locator(".lgx-own>.lgx-panel-head button").count(), "the draft button is there"); assert.equal(await over(".lgx-own>.lgx-panel-head button", ".lgx-own>:not(.lgx-panel-head)"), false, "Draft a bill covers the card"); assert.ok(await low(".lgx-plan") <= await bar(), "the half circle is cut");
    await go("Elections"); assert.ok(await p.locator(".career-tasks>.camp-plan>button").count() >= 3); assert.ok(await low(".career-tasks>.camp-plan>button") <= await bar() - 10, "a plan's button is cut");
  });
  await t.test("Chamber: the card of your own bill is dark words on paper beside the seats, its next step in full lines", async () => {
    await p.evaluate(() => { if (!G.bills.some(b => b.sp && b.sp.id === 0 && b.ch === "SH")) { const b = mkB("Veterans credit", parse("Give a tax credit of $200 to every veteran.", h0()).P, { id: 0, p: G.me.p }, h0(), G.bid++); fileBill(b, "SH", false); } G.foc = null; CHV = "SH"; });
    for (const [width, height] of [[1706, 919], [1138, 613]]) {
      await p.setViewportSize({ width, height }); await go("Legislature");
      const r = await p.evaluate(() => { const c = document.querySelector(".lgx-own .lgx-bill-card:not(.focused)>.bc"), L = s => { const v = s.match(/[\d.]+/g).map(Number); return (.2126 * v[0] + .7152 * v[1] + .0722 * v[2]) / 255; }, w = document.createTreeWalker(c, NodeFilter.SHOW_TEXT), pale = []; let n; while ((n = w.nextNode())) { const e = n.parentElement; if (n.textContent.trim().length > 2 && e.getClientRects().length && !e.closest("button,summary,details") && L(getComputedStyle(e).color) > .45) pale.push(n.textContent.trim().slice(0, 30)); }
        const x = c.querySelector(".path .nx"); return { paper: L(getComputedStyle(c).backgroundColor), pale, step: x.getBoundingClientRect().width / c.getBoundingClientRect().width }; });
      assert.ok(r.paper > .85, width + ": paper " + r.paper); assert.deepEqual(r.pale, [], width + ": pale words on paper"); assert.ok(r.step > .7, width + ": the next step is squeezed into " + r.step);
    }
  });
  await t.test("Nation: a list stands level with its label", async () => {
    await go("State"); const d = await p.evaluate(() => { const mid = r => r.top + r.height / 2, s = document.querySelector("#c103-metric"), l = document.querySelector('label[for="c103-metric"]') || [...document.querySelectorAll(".nation-atlas h3 label")][0], u = document.querySelector("#c103-state"); return [Math.abs(mid(s.getBoundingClientRect()) - mid(l.getBoundingClientRect())), Math.abs(s.getBoundingClientRect().top - u.getBoundingClientRect().top)]; });
    assert.ok(d[0] <= 4 && d[1] <= 2, "off by " + d);
  });
  await t.test("Justice: the beds drawn are the share of prison beds in use", async () => {
    await go("Justice"); const r = await p.evaluate(() => ({ full: document.querySelectorAll(".bk-beds circle").length, want: Math.min(50, Math.round(G.S[G.home].jx.oc * 50)), left: Math.round(G.S[G.home].jx.cap - jsum(G.S[G.home].jx.inm)), says: document.querySelector(".cpj-row").textContent }));
    assert.equal(r.full, r.want); if (r.left > 1 && !/No beds|Over capacity/.test(r.says)) assert.ok(r.says.includes(r.left.toLocaleString("en-US") + " beds left"), r.says);
  });
  await t.test("the waiting bar gives each consequence its own line, and both buttons are in view", async () => {
    await go("Office"); const r = await p.evaluate(() => { const m = G.leg[0], mk = (id, sub) => ({ id, k: "ask", sub, mid: m.id, t: "Matter " + id, due: G.n.q, st: "open", ops: [], opts: [], o: [] }), keep = G.inbox; G.inbox = [mk(990001, "hello"), mk(990002, "vote")]; const a = advBrief(1); ADV = { sig: a.sig, k: 1 }; render(); const e = document.querySelector("#bar .adv-ask"), o = { n: a.ls.length, li: e.querySelectorAll(".adv-ls li").length, ok: [...e.querySelectorAll("button")].every(b => b.getBoundingClientRect().bottom <= innerHeight) }; ADV = null; G.inbox = keep; render(); return o; });
    assert.ok(r.n > 1, "more than one consequence"); assert.equal(r.li, r.n); assert.ok(r.ok);
  });
  await t.test("Elections: every plan's button can be read on its own ground", async () => {
    for (const [w, h] of [[1706, 919], [1138, 613]]) { await p.setViewportSize({ width: w, height: h }); await go("Elections");
      const B = await p.evaluate(() => [...document.querySelectorAll(".career-tasks>.camp-plan>button")].filter(b => b.offsetWidth).map(b => { const q = b.getBoundingClientRect(); return { x: q.x + 8, y: q.y + 8, width: q.width - 16, height: q.height - 16 }; })), r = [];
      for (const clip of B.filter(c => c.y + c.height < h - 70)) { const shot = (await p.screenshot({ clip })).toString("base64"); // what is painted, since the foot of a plan is a drawn ground and not a background color
        r.push(await p.evaluate(async s => { const i = new Image(); i.src = "data:image/png;base64," + s; await i.decode(); const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const x = c.getContext("2d"); x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data, f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; let lo = 1, hi = 0; for (let k = 0; k < d.length; k += 4) { const l = .2126 * f(d[k]) + .7152 * f(d[k + 1]) + .0722 * f(d[k + 2]); lo = Math.min(lo, l); hi = Math.max(hi, l); } return (hi + .05) / (lo + .05); }, shot)); }
      assert.ok(r.length >= 3, w + ": " + r.length + " plans"); assert.ok(Math.min(...r) >= 4.5, w + ": contrast " + r.map(x => x.toFixed(1))); }
    await p.setViewportSize({ width: 1138, height: 613 });
  });
  await t.test("your own bill: the witnesses come before the count, two in a row and the third as wide as both, and the count is marked at half", async () => {
    const r = await p.evaluate(() => { const b = G.bills.find(x => x.sp && x.sp.id === 0); return !!b; }); assert.ok(r, "the career has a bill of its own");
    await p.evaluate(() => { const m = document.createElement("div"); m.id = "probe"; document.querySelector("#main-content").dataset.screen = "Legislature"; m.className = "lgx-own"; m.innerHTML = '<div class="bc"><div class="cmp"><div class="cmp-top"><div class="cmp-count"><div class="whip"></div></div><div class="n wit-pick"><b>Choose</b><label class="wt"><input type="checkbox"></label><label class="wt"><input type="checkbox"></label><label class="wt"><input type="checkbox"></label></div></div></div></div>'; document.querySelector("#main-content").prepend(m); });
    const q = await p.evaluate(() => { const y = s => document.querySelector("#probe " + s).getBoundingClientRect().top, w = [...document.querySelectorAll("#probe .wt")].map(e => Math.round(e.getBoundingClientRect().top)); const o = { first: y(".wit-pick") < y(".whip"), row: w.filter(y => y === w[0]).length, half: getComputedStyle(document.querySelector("#probe .whip"), "::after").width }; document.querySelector("#probe").remove(); return o; });
    assert.deepEqual(q, { first: true, row: 2, half: "2px" });
  });
  await t.test("Justice across the states opens on a finding that its own figures bear out", async () => {
    const r = await p.evaluate(() => { const all = Object.values(G.S).filter(s => s.jx && s.pop > 0).map(j109Row); return j109Metrics.map(k => { const L = all.slice().sort((a, b) => a[k[0]] - b[k[0]]); return [j109Lead(all, k), sn(L.at(-1).id), L.at(-1)[k[0]] / L[0][k[0]], j109Fmt(L[0][k[0]], k[3]) === j109Fmt(L.at(-1)[k[0]], k[3])]; }); });
    assert.equal(r.length, 6); for (const [t, top, x, same] of r) { assert.ok(t, "a finding for every measure"); if (same) { assert.equal(t, "Every state is at the same level."); continue; } assert.ok(t.includes(top), t + " names " + top); const n = /(\d+(?:\.\d+)?) times/.exec(t); if (n) assert.ok(Math.abs(n[1] - x) <= (x >= 10 ? .5 : .051), t + " but it is " + x); }
  });
  await t.test("small window: Elections' plans show their whole buttons above the bar, and no tag covers one; a folded start on Drafting is words without a slab", async () => {
    await p.setViewportSize({ width: 1138, height: 613 }); await go("Elections");
    const e = await p.evaluate(() => { const bar = document.querySelector("#bar .cmd,#bar").getBoundingClientRect().top, B = [...document.querySelectorAll(".career-tasks>.camp-plan>button")].filter(b => b.offsetWidth), best = document.querySelector(".career-tasks>.bk-best"), c = best && getComputedStyle(best, "::before"), q = best && best.getBoundingClientRect(), k = best && best.querySelector("button").getBoundingClientRect(); return { n: B.length, low: Math.max(...B.map(b => b.getBoundingClientRect().bottom)), bar, tag: best ? q.top + parseFloat(c.top) + parseFloat(c.height) : 0, btn: best ? k.top : 1 }; });
    assert.ok(e.n >= 3); assert.ok(e.low <= e.bar - 10, e.low + " of " + e.bar); assert.ok(e.tag < e.btn, "the tag ends at " + e.tag + ", the button starts at " + e.btn);
    await go("Draft"); await p.evaluate(() => { const d = document.createElement("details"); d.className = "c dfstart dfstart-fold"; d.id = "probe"; d.innerHTML = "<summary>Start from a different bill</summary>"; document.querySelector("#main-content").prepend(d); });
    const s = await p.evaluate(() => { const d = document.querySelector("#probe"), o = [getComputedStyle(d).backgroundColor, getComputedStyle(d.firstChild).color]; d.remove(); return o; }); assert.deepEqual(s, ["rgba(0, 0, 0, 0)", "rgb(255, 244, 217)"]);
  });
  await t.test("small window: every ready-made bill on Justice shows what it costs, and its words end above the folder", async () => {
    await p.setViewportSize({ width: 1138, height: 613 }); await go("Justice");
    const r = await p.evaluate(() => [...document.querySelectorAll(".cpj-do .bk-bill")].map(b => { const s = b.querySelector(".bk-does strong"), q = s && s.getBoundingClientRect(); return { cost: s ? s.textContent : "", h: q ? q.height : 0, fs: s ? parseFloat(getComputedStyle(s).fontSize) : 0, low: q ? q.bottom + 36 : 0, folder: document.querySelector(".cpj-row").getBoundingClientRect().top }; }));
    assert.ok(r.length >= 1, "bills shown"); for (const x of r) { assert.match(x.cost, /^(Costs \$|Needs no new money)/); assert.ok(x.h >= 12 && x.fs >= 13, JSON.stringify(x)); assert.ok(x.low <= x.folder + 2, JSON.stringify(x)); }
  });
  await t.test("no page slides sideways, a clear desk is one readable list, and the Chamber's words keep clear of the edge of the picture", async () => {
    for (const [w, h, T] of [[1138, 613, ["Justice", "Economy"]], [778, 745, ["Justice", "Economy"]]]) { await p.setViewportSize({ width: w, height: h });
      for (const x of T) { await go(x); const r = await p.evaluate(() => { const m = document.querySelector(".main"); return [m.scrollWidth, m.clientWidth]; }); assert.ok(r[0] <= r[1], x + " at " + w + ": " + r);
        // the sideways clip hides what is too wide, so the words themselves are measured, with the longest headline the Economy page writes
        const cut = await p.evaluate(x => { const h = document.querySelector(".cp-econ>header>h2"), keep = h && h.innerHTML; if (x === "Economy") h.textContent = "In recession, inflation above the Fed\u2019s 2% goal"; const m = document.querySelector("#main-content"), lim = m.getBoundingClientRect().right, out = [], W = document.createTreeWalker(m, NodeFilter.SHOW_TEXT);
          for (let n; n = W.nextNode();) { if (!n.data.trim() || !n.parentElement.offsetWidth || n.parentElement.closest("svg,.sr-only,.vh")) continue; const g = document.createRange(); g.selectNodeContents(n); for (const q of g.getClientRects()) if (q.width > 1 && q.right > lim) { let e = n.parentElement, inside = false; for (; e && e !== m; e = e.parentElement) if (/auto|scroll/.test(getComputedStyle(e).overflowX)) inside = true; if (!inside) out.push(n.data.trim().slice(0, 40) + " ends at " + Math.round(q.right) + " of " + lim); } }
          if (h && x === "Economy") h.innerHTML = keep; return { out, head: !!h }; }, x);
        if (x === "Economy") assert.ok(cut.head, "the headline is there"); assert.deepEqual(cut.out, [], x + " at " + w); } }
    await p.setViewportSize({ width: 1706, height: 919 });
    await p.evaluate(() => { window.dkQ0 = dkQueue; dkQueue = () => []; }); await go("Office");
    const d = await p.evaluate(() => { const r = [...document.querySelectorAll(".dk-list>.dk-ahead,.dk-list>.office-recent")].map(e => e.getBoundingClientRect()); dkQueue = window.dkQ0; return { clear: !!document.querySelector(".dk-clear"), w: Math.min(...r.map(q => q.width)), n: r.length }; });
    assert.ok(d.clear && d.n >= 1); assert.ok(d.w >= 300, "a column of " + d.w);
    await p.setViewportSize({ width: 778, height: 745 }); await go("Legislature");
    const note = () => p.evaluate(() => { const k = document.querySelector(".cir-kicker"), m = document.querySelector(".cir-mast").getBoundingClientRect(); return { kick: k.getBoundingClientRect().height, off: Math.round(document.querySelector(".bk-wall").getBoundingClientRect().bottom - m.bottom) }; });
    const a = await note(); assert.ok(a.kick <= 24, "the line above the title is " + a.kick + " tall"); assert.ok(Math.abs(a.off) <= 4, "picture ends " + a.off + " from the heading");
    await p.evaluate(() => { const n = document.createElement("div"); n.id = "probe"; n.style.height = "70px"; document.querySelector(".cir-mast").before(n); }); await p.waitForTimeout(200); await p.evaluate(() => document.querySelector("#probe").remove()); await p.waitForTimeout(200);
    const b = await note(); assert.ok(Math.abs(b.off) <= 4, "after a note above it goes away: " + b.off);
  });
  await t.test("Stories: the line shown while an answer is worked out can be read", async () => {
    await p.setViewportSize({ width: 1440, height: 900 }); await go("Stories");
    const r = await p.evaluate(() => { const box = document.createElement("div"); box.className = "opts"; box.id = "probe"; box.innerHTML = '<div class="chx"><button type="button">Act</button><div class="chx-f chx-r"><span class="chx-w">Reading who this touches\u2026</span></div></div>'; (document.querySelector(".opts") || document.querySelector("#main-content")).after(box);
      const L = c => { const f = c.match(/[\d.]+/g).slice(0, 3).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; };
      const w = box.querySelector(".chx-w"); let b = w, g = ""; while (b && /, 0\)$/.test(g = getComputedStyle(b).backgroundColor)) b = b.parentElement; const a = L(getComputedStyle(w).color), d = L(g); box.remove(); return { on: g, x: (Math.max(a, d) + .05) / (Math.min(a, d) + .05) }; });
    assert.ok(r.x >= 4.5, "contrast " + r.x.toFixed(2) + " on " + r.on);
  });
});
