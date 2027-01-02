"use strict";
// The most-played pages open the way "Life before politics" does: one large subject, one line that says what is happening, and something to do,
// all inside the window without scrolling. Drawing a page never changes the career.
const nodeTest = require("node:test"), assert = require("node:assert/strict"), path = require("node:path");
let chromium; try { ({ chromium } = require("playwright")); } catch (e) { }
const test = (n, f) => nodeTest(n, { skip: chromium ? false : "playwright is not installed", timeout: 240000 }, f);
const { start } = require("../desktop-preview/tools/runtime-profile/launch.cjs");
async function open(b, game, start, q, w, h) {
  const p = await b.newPage({ viewport: { width: w, height: h } }); p.errs = []; p.on("pageerror", e => p.errs.push(e.message));
  await p.goto(game.origin + "/"); await p.waitForFunction(() => typeof newGame === "function" && typeof MN !== "undefined"); await p.waitForTimeout(400);
  await p.evaluate(([start, q]) => { MN.on = 0; startFresh(); newGame({ st: "OH", pt: "D", sd: 5, ix: -40, se: "comp", nm: "Dana Whitfield", age: 44, bg: "teacher", pri: ["edu", "hlt"], start }); G.intro = 0; for (let i = 0; i < q; i++) { if (G.en) enClose(); tick(1); } G.mm = []; msg = ""; }, [start, q]);
  return p;
}
// The Chamber leads with a coming vote; whether one is due in a given quarter depends on the career, so play on until there is one.
const untilVote = p => p.evaluate(() => { for (let i = 0; i < 8 && !G.bills.some(b => b.ch === pch() && b.st === "calendar"); i++) { if (G.en) enClose(); tick(1); } G.mm = []; msg = ""; });
const go = async (p, t) => { await p.evaluate(t => { tab = t; render(); const m = document.querySelector("main.view"); if (m) m.scrollTop = 0; }, t); await p.waitForTimeout(700); };
// page: [the subject, its headline, something to press]
const PAGES = {
  Office: [".dk-read", ".dk-read .pf>span>b", ".dk-read button"], Stories: [".bst-pic,.bst-p", ".bst .bst-t h3", ".bst button"], People: [".bst-p", ".bst h2", ".bst .bst-c button"],
  Laws: [".lw-first svg,.bst-p", ".bst:not(.lw-first) .bst-t h2,.bst:not(.lw-first) .bst-t h3,.lw-first>h3", ".bst button"], History: [".cp-first .cpf-face,.cpr-poster", ".cp-first h2,.cp-record h2", ".cpf-main button,.cp-first button,.cpr-poster button"],
  Legislature: [".lgx-seating", ".lgx-next", ".lgx-swing button,.lgx-seating button"], Elections: [".el-vs .vs-me", ".vs-verdict", ".el-vs summary,.el-vs button"]
};
for (const [w, h] of [[1706, 919], [1138, 613]]) test(`each most-played page opens on one subject, one headline and something to do at ${w}x${h}`, async () => {
  const game = start(path.resolve(__dirname, "../desktop-preview"), { testPort: w === 1706 ? 30951 : 30952, desktop: true }); await game.listen(); const b = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    const p = await open(b, game, "office", 5, w, h);
    for (const [t, [sub, head, act]] of Object.entries(PAGES)) {
      if (t === "Legislature") await untilVote(p); const before = await p.evaluate(() => JSON.stringify(G)); await go(p, t);
      const r = await p.evaluate(([sub, head, act]) => {
        const bar = Math.min(innerHeight, ...[...document.querySelectorAll("footer,.bot,.bottom")].map(e => e.getBoundingClientRect()).filter(q => q.height && q.top > innerHeight / 2).map(q => q.top));
        const seen = s => [...document.querySelectorAll(s)].filter(e => { const q = e.getBoundingClientRect(); return q.width > 30 && q.height > 8 && q.top >= 0 && q.top < bar; });
        const hs = seen(head); return { sub: seen(sub).length, head: hs.map(e => e.textContent.trim().slice(0, 60)), act: seen(act).filter(e => e.getBoundingClientRect().bottom <= bar + 40 || e.closest(".dk-read")).length, wide: document.documentElement.scrollWidth <= innerWidth, text: /undefined|NaN|\[object/.test(document.querySelector("main.view").textContent) };
      }, [sub, head, act]);
      assert.ok(r.sub >= 1, `${t}: the subject is on screen ${JSON.stringify(r)}`); assert.equal(r.head.length, 1, `${t}: one headline ${JSON.stringify(r)}`); assert.ok(r.act >= 1, `${t}: something to press ${JSON.stringify(r)}`); assert.equal(r.wide, true, t); assert.equal(r.text, false, t);
      assert.equal(await p.evaluate(() => { render(); return JSON.stringify(G); }), before, t + ": looking changes nothing");
    }
    assert.deepEqual(p.errs, []);
  } finally { await b.close(); game.server.close(); }
});

test("the lawbook opens closed, one law at a time, and the same row closes it", async () => {
  const game = start(path.resolve(__dirname, "../desktop-preview"), { testPort: 30953, desktop: true }); await game.listen(); const b = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    const p = await open(b, game, "office", 14, 1706, 919); await go(p, "Laws"); const rows = p.locator(".ch67-la .ch67-row"), shown = () => p.locator(".ch67-la .ch67-detail:visible").count();
    assert.ok(await rows.count() >= 2, "a lawbook to read"); assert.equal(await shown(), 0);
    await rows.nth(0).click(); assert.equal(await shown(), 1); assert.equal(await rows.nth(0).getAttribute("aria-expanded"), "true");
    const want = (await rows.nth(1).locator(".ch67-t").evaluate(e => e.firstChild.textContent)).trim(); await rows.nth(1).click(); assert.equal(await shown(), 1); assert.ok((await p.locator(".ch67-la .ch67-detail:visible h2").textContent()).includes(want), want); assert.equal(await rows.nth(0).getAttribute("aria-expanded"), "false");
    await rows.nth(1).click(); assert.equal(await shown(), 0); assert.deepEqual(p.errs, []);
  } finally { await b.close(); game.server.close(); }
});

test("the campaign letter, the poll bar and the next vote carry the figures of the game", async () => {
  const game = start(path.resolve(__dirname, "../desktop-preview"), { testPort: 30954, desktop: true }); await game.listen(); const b = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    const p = await open(b, game, "office", 5, 1706, 919); await go(p, "Office");
    assert.match(await p.locator(".it-facts").first().textContent(), /(Latest|Primary) poll.*Campaign fund.*Election/s);
    await go(p, "Elections"); const bar = await p.evaluate(() => [...document.querySelectorAll(".vs-three>i")].map(e => parseFloat(e.style.width))); assert.equal(bar.length, 3); assert.ok(Math.abs(bar[0] + bar[1] + bar[2] - 100) < .3, "you, undecided and them make 100: " + bar); assert.match(await p.locator(".el-vs").innerText(), new RegExp(`${Math.round(bar[1])}% undecided`));
    assert.equal(await p.evaluate(() => stgMem({ nm: "Silas Ibarra" }, { t: "you never answered their request (Silas Ibarra wants your endorsement)" })), "You never answered Silas’s request"); assert.equal(await p.evaluate(() => stgMem({ nm: "Lois Park" }, { t: "you campaigned with them." })), "You campaigned with Lois");
    await untilVote(p); await go(p, "Legislature"); const v = await p.evaluate(() => ({ head: document.querySelector(".lgx-next").parentElement.textContent, y: +document.querySelector(".lgx-count .y b").textContent, need: +document.querySelectorAll(".lgx-count>span b")[3].textContent }));
    if (v.y < v.need) assert.match(v.head, new RegExp(`is ${v.need - v.y} votes? short`)); else assert.match(v.head, /has the votes today/);
    assert.deepEqual(p.errs, []);
  } finally { await b.close(); game.server.close(); }
});

test("a first bill is named the way a legislature names one, and a second one gets a numeral", async () => {
  const game = start(path.resolve(__dirname, "../desktop-preview"), { testPort: 30955, desktop: true }); await game.listen(); const b = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    const p = await open(b, game, "office", 0, 1280, 720), t = x => p.evaluate(x => autoTitle(x), x);
    assert.equal(await t("Give a tax credit of $200 to every veteran."), "Veterans Tax Credit Act"); assert.equal(await t("Create a $200 child tax credit."), "Child Tax Credit Act"); assert.equal(await t("Build 20,000 homes over 5 years at $200,000 each."), "Home Building Act");
    assert.equal(await t("Grant $10 million to schools over 3 years."), "School Grants Act"); assert.equal(await t("Pay $500 a year to every veteran who served overseas"), "Pay $500 a year to every veteran who served overseas", "a narrower bill keeps its own words");
    assert.equal(await p.evaluate(() => { G.bills.push({ id: 9e5, t: "Veterans Tax Credit Act", sp: { id: 0 }, st: "committee", p: [], ver: {} }); const s = autoTitle("Give a tax credit of $200 to every veteran."); G.bills.pop(); return s; }), "Veterans Tax Credit Act II");
    // no starter bill is named with an order
    const all = await p.evaluate(() => [...STARTERS, ...STARTERS_F, ...STARTERS2, ...STARTERS2_F].map(x => autoTitle(x[0]))); assert.deepEqual([...new Set(all.filter(x => !/ Act$/.test(x)))], []);
  } finally { await b.close(); game.server.close(); }
});

test("a bill to sign says only what changed, and an hour with a colleague costs a slot and is remembered", async () => {
  const game = start(path.resolve(__dirname, "../desktop-preview"), { testPort: 30956, desktop: true }); await game.listen(); const b = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    const p = await open(b, game, "office", 5, 1706, 919); await go(p, "People");
    const btn = p.locator(".bst-people .bst-c button", { hasText: "Spend an hour with" }); assert.equal(await btn.count(), 1); const cap = await p.evaluate(() => G.cap);
    await btn.click(); assert.equal(await p.evaluate(() => G.cap), cap - 1); assert.equal(await p.locator(".bst-people .bst-c button", { hasText: "Spend an hour with" }).count(), 0, "not twice in a row"); assert.match(await p.locator(".bst-people .bst-t h2").textContent(), /^You made time for /);
    const said = await p.evaluate(() => { const x = { id: 9e5, t: "Health Test Act", lvl: "S", st: "sign", sp: { id: 0, p: "D" }, p: [{ t: "tax", k: "inc", d: .2 }, { t: "sp", k: "hlt", d: 100 }], fin: [{ t: "tax", k: "inc", d: .9 }, { t: "sp", k: "hlt", d: 100 }], ver: {} }; const d = document.createElement("div"); d.innerHTML = signH(x); return [...d.querySelectorAll(".sgn-l p.m")].map(e => e.textContent).join(" "); });
    assert.match(said, /It first said: Raise .* tax by 0\.2 points/); assert.ok(!/health/i.test(said), said);
    assert.deepEqual(p.errs, []);
  } finally { await b.close(); game.server.close(); }
});

test("on the Office desk no line prints over another, whoever brings the matter, and a justice's job can be read", async () => {
  const game = start(path.resolve(__dirname, "../desktop-preview"), { testPort: 30957, desktop: true }); await game.listen(); const b = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    let faces = 0;
    for (const [w, h] of [[1706, 919], [1138, 613]]) {
      const p = await open(b, game, "office", 7, w, h); await go(p, "Office"); const n = await p.locator("button.dk-q").count(); assert.ok(n >= 3, "matters on the desk: " + n);
      for (let i = 0; i < n; i++) { await p.evaluate(i => document.querySelectorAll("button.dk-q")[i].click(), i); await p.waitForTimeout(150);
        const r = await p.evaluate(() => { const box = e => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); }, k = document.querySelector(".dk-read>.dk-kick"), t = document.querySelector(".dk-read .it>.row>.pf>span>b, .dk-read .office-story>div>b"); if (!k || !t || !k.offsetWidth) return null; const a = box(k), c = box(t); return { t: t.textContent, face: !!document.querySelector(".dk-staged .it>.row>.pf>button"), over: Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top), across: Math.min(a.right, c.right) - Math.max(a.left, c.left) }; });
        if (r) { faces += r.face; assert.ok(r.over <= 6 || r.across <= 0, w + ": " + JSON.stringify(r)); } }
      await p.context().close(); }
    assert.ok(faces >= 2, "matters brought by a person were looked at: " + faces);
    const p = await open(b, game, "office", 5, 1706, 919), c = await p.evaluate(() => { tab = "Executive"; render(); const d = document.createElement("div"); d.className = "xm-pick"; d.innerHTML = '<article class="pp-c"><p class="pp-role">Judge, age 56</p></article>'; document.querySelector("#main-content>*").append(d); return getComputedStyle(d.querySelector(".pp-role")).color.match(/\d+/g).map(Number); });
    assert.ok(Math.max(...c.slice(0, 3)) < 120, "dark ink on the cream card: " + c);
  } finally { await b.close(); game.server.close(); }
});

test("the first answers and every plan button are above the bottom bar at 1706x919, and nothing on the race page touches or wraps", async () => {
  const game = start(path.resolve(__dirname, "../desktop-preview"), { testPort: 30958, desktop: true }); await game.listen(); const b = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    let p = await open(b, game, "office", 3, 1706, 919), con = 0; const bar = () => p.evaluate(() => document.querySelector("#bar").getBoundingClientRect().top);
    for (const id of await p.evaluate(() => G.sx.st.filter(s => sxStatus(s).k === "decide").map(s => s.id))) {
      await p.evaluate(id => { tab = "Stories"; SXV = id; render(); document.querySelector(".main").scrollTop = 0; }, id); await p.waitForTimeout(700); await p.waitForFunction(() => ![...document.querySelectorAll("[data-chx]:not([data-done])")].some(e => e.offsetParent), null, { timeout: 30000 }); // an answer's forecast replaces its longer waiting line, later on a busy machine
      const r = await p.evaluate(() => { const f = document.querySelector(".bst-story .opts>.chx"), n = document.querySelector(".bst-story .ch67-face"), s = G.sx.st.find(x => x.id === SXV); return { t: s.t, k: s.k, bottom: f.getBoundingClientRect().bottom, band: n && n.className }; });
      assert.ok(r.bottom <= await bar(), "the first answer is in view: " + JSON.stringify(r)); if (r.k === "con") { con++; assert.match(r.band, /\bp-N\b/, "a constituent wears no party color"); } }
    assert.ok(con, "a constituent's story was looked at");
    await go(p, "Elections"); const top = await bar(), e = await p.evaluate(() => { const box = x => { const g = document.createRange(); g.selectNodeContents(x); return g.getBoundingClientRect(); }; return { btn: [...document.querySelectorAll(".career-tasks .camp-plan>button")].map(x => [Math.round(x.getBoundingClientRect().bottom), box(x).height]), li: [...document.querySelectorAll(".rk-track li")].map(li => [...li.querySelectorAll("*")].filter(x => !x.children.length && x.textContent.trim()).map(box)).map(L => [Math.min(...L.map(r => r.left)), Math.max(...L.map(r => r.right))]) }; });
    assert.ok(e.btn.length >= 3 && e.btn.every(([y, h]) => y <= top && h < 30), "plan buttons on one line above " + top + ": " + JSON.stringify(e.btn));
    assert.ok(e.li.length >= 3 && e.li.every((x, i) => !i || x[0] - e.li[i - 1][1] >= 8), "the dates stand apart: " + JSON.stringify(e.li)); await p.context().close();
    p = await open(b, game, "office", 3, 1138, 613); await go(p, "Elections"); const c = await p.evaluate(() => [...document.querySelectorAll(".vs-c")].map(x => { const r = x.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom)]; })); assert.equal(c.length, 2); assert.deepEqual(c[0], c[1], "both name plates are the same size"); assert.deepEqual(p.errs, []);
  } finally { await b.close(); game.server.close(); }
});

test("a law says what it comes to for one household, by plain multiplication, and never for money that was not added", async () => {
  const game = start(path.resolve(__dirname, "../desktop-preview"), { testPort: 30959, desktop: true }); await game.listen(); const b = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    const p = await open(b, game, "office", 14, 1706, 919), before = await p.evaluate(() => { const L = h0().laws.find(l => l.items.length === 1) || h0().laws[0]; L.items = [{ st: "active", p: { t: "tax", k: "prop", d: -.15 }, out: {}, rt: {} }, { st: "active", p: { t: "sp", k: "inf", d: 11 }, out: {}, rt: { boundedDelta: 0 } }]; window.LAWT = L.title.replace(/^\[Federal\]\s*/, ""); return JSON.stringify(G); });
    await p.evaluate(() => { tab = "Laws"; render(); }); await p.waitForTimeout(300);
    const t = await p.evaluate(() => [...document.querySelectorAll(".ch67-row")].find(r => r.textContent.includes(LAWT)).querySelector(".ch67-felt").textContent);
    assert.equal(t, "$450 less tax a year on a home taxed at $300,000; the infrastructure money changed nothing, because it was already at its limit"); assert.equal(await p.evaluate(() => JSON.stringify(G)), before, "drawing changes nothing");
    const n = await p.evaluate(() => { const box = document.querySelector(".ch67-reg").getBoundingClientRect(); return [...document.querySelectorAll(".ch67-felt")].filter(e => e.getBoundingClientRect().right > box.right).length; }); assert.equal(n, 0); assert.deepEqual(p.errs, []);
  } finally { await b.close(); game.server.close(); }
});

// Reviewer's list, 2026-12-30.
test("a face on an Executive tab never covers the title beside it, and the open matter is named", async () => {
  const game = start(path.resolve(__dirname, "../desktop-preview"), { testPort: 30960, desktop: true }); await game.listen(); const b = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    const Q = require("../tools/qa/screens/lib.js"), p = await open(b, game, "office", 0, 1138, 613); await Q.career(p, "governor"); await Q.adv(p, 8);
    // two matters brought by real people, so that both tabs carry a face
    await p.evaluate(() => { const ids = [...Array(9000).keys()].filter(i => i && who(i)).slice(0, 2), L = officeWork().inbox.filter(i => i.k === "exec" && !i.bill && i.opts && i.opts.length > 1).slice(0, 2); L.forEach((it, i) => { it.mid = ids[i]; it.t = "Investigation into Kofi Ulrich"; }); });
    for (const [w, h] of [[1138, 613], [1280, 720], [778, 745], [840, 745], [960, 600], [1706, 919]]) {
      await p.setViewportSize({ width: w, height: h }); await go(p, "Executive");
      const r = await p.evaluate(() => ({ name: document.querySelector('.xg-now[role="tabpanel"]').getAttribute("aria-label"), on: document.querySelector(".xg-t.on b").textContent, tabs: [...document.querySelectorAll(".xg-t")].map(t => { const f = t.querySelector(".xg-r-f"), right = Math.max(...[f, ...f.querySelectorAll("*")].map(e => e.getBoundingClientRect().right)); return { face: !!f.querySelector("img,.pt,.pf-plate,svg:not(.ic)"), gap: t.querySelector(".xg-t-t").getBoundingClientRect().left - right }; }) }));
      assert.equal(r.name, r.on); assert.ok(r.tabs.some(t => t.face), w + ": a face is on a tab " + JSON.stringify(r.tabs)); assert.ok(r.tabs.length >= 2 && r.tabs.every(t => t.gap >= 4), w + "x" + h + ": " + JSON.stringify(r.tabs)); }
    assert.deepEqual(p.errs, []);
  } finally { await b.close(); game.server.close(); }
});

test("History out of office stays off the poster, a struck-down law is not called one that could be lost, and bill cards fit a narrow Chamber", async () => {
  const game = start(path.resolve(__dirname, "../desktop-preview"), { testPort: 30961, desktop: true }); await game.listen(); const b = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    const p = await open(b, game, "office", 30, 1706, 919);
    for (const back of [26, 24, 20]) { await p.evaluate(back => { G.off = -1; G.run = "none"; G.ms = [{ q: qlab(G.n.q - back), t: "Left office at the end of your term" }]; }, back); await go(p, "History");
      const r = await p.evaluate(() => { const box = document.querySelector(".cpr-poster").getBoundingClientRect(); return { right: box.right, texts: [...document.querySelectorAll(".cpr-mk b,.cpr-mk .cpr-t")].map(e => { const g = document.createRange(); g.selectNodeContents(e); return [e.textContent, g.getBoundingClientRect().left]; }) }; });
      assert.ok(r.texts.some(t => /^Left office/.test(t[0]))); assert.ok(r.texts.every(t => t[1] > r.right + 4), back + ": " + JSON.stringify(r)); }
    await p.context().close();
    const q = await open(b, game, "office", 2, 778, 745); await q.evaluate(() => { TTL = "Veterans, Farmers and Small Business Property Tax Relief and Accountability Act of 2027"; TXT = "Give a tax credit of $200 to every veteran."; an(); intro(); G.mm = []; }); await go(q, "Legislature");
    const w = await q.evaluate(() => { const m = document.querySelector("#main-content"); return [m.scrollWidth, m.clientWidth, document.querySelectorAll(".lgx-own .stg span").length]; }); assert.ok(w[2] >= 4, "the bill card is shown"); assert.ok(w[0] <= w[1] + 1, JSON.stringify(w));
    await q.evaluate(() => { const b = G.bills.find(b => b.lvl === "S" && b.ch === "SH") || G.bills[0]; b.st = "calendar"; b.ch = "SH"; HM = "b" + b.id; }); await go(q, "Legislature");
    const line = await q.evaluate(() => { const p = document.querySelector(".lgx-count p"), c = p.closest(".lgx-seating").getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(p); return [p.textContent, g.getBoundingClientRect().right, c.right, p.scrollWidth - p.clientWidth]; }); assert.ok(line[1] <= line[2] + 1 && line[3] <= 1, "the line under the count fits: " + JSON.stringify(line));
    await q.context().close();
    const l = await open(b, game, "office", 14, 1706, 919); const nm = await l.evaluate(() => { const L = h0().laws[h0().laws.length - 1]; h0().laws.splice(0, h0().laws.length, L); L.by = 9; L.sp = 9; const it = L.items[0]; L.items = [it]; it.blk = [{ c: 77, m: "void" }]; it.st = "void"; L.st = "struck"; window.LL = L; return L.title; });
    await go(l, "Laws"); const k = await l.evaluate(() => { const L = LL; return document.querySelector(".bst").textContent; }); assert.match(k, /A court struck this down/); assert.doesNotMatch(k, /could still strike/);
    assert.deepEqual([...q.errs, ...p.errs, ...l.errs], []);
  } finally { await b.close(); game.server.close(); }
});

test("choosing a National Security Adviser: three people to choose from, no poster of anyone, no radio studio, every button above the bar; People shows its answers in the same window", async () => {
  const game = start(path.resolve(__dirname, "../desktop-preview"), { testPort: 30962, desktop: true }); await game.listen(); const b = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    const Q = require("../tools/qa/screens/lib.js"), p = await open(b, game, "office", 0, 1138, 613); await Q.career(p, "president"); await Q.adv(p, 3);
    await p.evaluate(() => { G.ex.nsa = null; G.sx.st = G.sx.st.filter(s => s.k !== "pns"); const s = STY.pns.mk(); SXV = s.id; sxAsk(s); G.mm = []; }); await go(p, "Stories");
    const r = await p.evaluate(() => { const c = document.querySelector('.ch67-card[data-sk="pns"]'), B = [...c.querySelectorAll("button")].filter(x => /^Appoint/.test(x.textContent.trim())); return { posters: c.querySelectorAll(".bst>.bst-p").length, art: c.querySelector(".bst-art").getAttribute("src"), low: B.map(x => x.getBoundingClientRect().bottom), bar: document.querySelector("#bar").getBoundingClientRect().top }; });
    assert.equal(r.posters, 0); assert.match(r.art, /president-office/); assert.equal(r.low.length, 3); assert.ok(r.low.every(y => y <= r.bar), JSON.stringify(r)); assert.deepEqual(p.errs, []); await p.context().close();
    const m = await open(b, game, "office", 0, 1138, 613); await Q.career(m, "legislator"); await m.evaluate(() => { TTL = ""; TXT = "Give a tax credit of $200 to every veteran."; an(); intro(); }); await Q.adv(m, 12); await m.evaluate(() => { G.mm = []; }); await go(m, "People");
    await m.evaluate(() => members(pch()).filter(x => !x.P).slice(0, 5).forEach((x, i) => { x.rel = i < 4 ? 9 + i : -6; })); await go(m, "People"); // who has warmed to the player depends on the career; the row is what is read here
    const c = await m.evaluate(() => { const T = [...document.querySelectorAll(".cp-tie")].filter(e => e.offsetWidth), bar = document.querySelector("#bar").getBoundingClientRect().top; return { rows: new Set(T.map(e => e.offsetTop)).size, n: T.length, act: [...document.querySelectorAll(".bst .bst-c button b, .bst button b")].filter(e => e.getBoundingClientRect().bottom <= bar).length }; });
    assert.ok(c.n >= 2 && c.rows === 1, JSON.stringify(c)); assert.ok(c.act >= 1, "an answer is in view: " + JSON.stringify(c)); assert.deepEqual(m.errs, []);
  } finally { await b.close(); game.server.close(); }
});

test("two bills to sign stand side by side with both answers in view, and no empty panel beside them", async () => {
  const game = start(path.resolve(__dirname, "../desktop-preview"), { testPort: 30963, desktop: true }); await game.listen(); const b = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    const Q = require("../tools/qa/screens/lib.js"), p = await open(b, game, "office", 0, 1706, 919); await Q.career(p, "governor"); for (let k = 0; k < 20 && await p.evaluate(() => G.bills.filter(b => b.st === "exec" && b.lvl !== "F").length) < 1; k++) await Q.adv(p, 1); await p.evaluate(() => { G.mm = []; const L = G.bills.filter(b => b.lvl !== "F"); if (L.filter(b => b.st === "exec").length < 2) { const b = L.find(b => b.st !== "exec" && b.sp.id !== 0); b.fin = b.ver[b.ch] || b.p; b.st = "exec"; } /* a second bill beside the first */ }); await go(p, "Executive");
    const r = await p.evaluate(() => { const bar = document.querySelector("#bar").getBoundingClientRect().top; return { n: document.querySelectorAll(".xg-sheets>.xg-q").length, plates: [...document.querySelectorAll(".xg-sheets .bst-print")].filter(e => e.offsetWidth).length, ans: [...document.querySelectorAll(".xg-sheets button")].filter(e => /^(Sign|Veto)/.test(e.textContent.trim())).map(e => e.getBoundingClientRect().bottom <= bar) }; });
    assert.ok(r.n >= 2, "this career has two bills to sign"); assert.equal(r.plates, 0); assert.ok(r.ans.length >= 4 && r.ans.slice(0, 4).every(Boolean), JSON.stringify(r));
    await p.setViewportSize({ width: 1138, height: 613 }); await go(p, "Executive");
    assert.deepEqual(await p.evaluate(() => { const bar = document.querySelector("#bar").getBoundingClientRect().top; return [...document.querySelector(".xg-sheets .sgn").querySelectorAll("button")].filter(e => /^(Sign|Veto)/.test(e.textContent.trim())).map(e => e.getBoundingClientRect().bottom <= bar); }), [true, true], "in a short window the first bill's answers are in view"); for (const t of await p.evaluate(() => [...document.querySelectorAll(".sgn-d li:not(.sgn-g)")].map(e => e.textContent))) assert.match(t, /^(The post of .+ is empty, so |An acting .+ runs the department, which can carry it out\.$|.+[’]s? department (can carry it out\.$|will be slow and uneven; |is short of staff; ))/, t); assert.deepEqual(p.errs, []);
  } finally { await b.close(); game.server.close(); }
});

test("an unopposed primary never prints an opponent at 0%, the campaign card's buttons are in view in a short window, and a corruption story says who alleges what", async () => {
  const game = start(path.resolve(__dirname, "../desktop-preview"), { testPort: 30964, desktop: true }); await game.listen(); const b = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    const Q = require("../tools/qa/screens/lib.js"), p = await open(b, game, "office", 0, 1138, 613); await Q.career(p, "legislator"); await p.evaluate(() => { TTL = ""; TXT = "Give a tax credit of $200 to every veteran."; an(); intro(); }); await Q.adv(p, 12); await p.evaluate(() => { G.mm = []; }); await go(p, "Office");
    const r = await p.evaluate(() => { const f = document.querySelector(".it-facts"), bar = document.querySelector("#bar").getBoundingClientRect().top, F = seasonFacts(G.camp); return { alone: !F.opp && !F.p.opp, text: f.innerText, low: [...f.closest(".it").querySelectorAll("button")].filter(e => e.offsetWidth).map(e => e.getBoundingClientRect().bottom <= bar) }; });
    assert.ok(r.alone, "nobody runs against this member yet"); assert.match(r.text, /Nobody runs against you/); assert.doesNotMatch(r.text, /\b0%/); assert.ok(r.low.length >= 2 && r.low.every(Boolean), JSON.stringify(r));
    const s = await p.evaluate(() => { const a = G.ex.ag.S.find(a => headOf(a)), h = headOf(a), t = STY.cor.mk("S", a, h); return { why: t.why, h: h.nm, j: sxJr(t.cast.j.id).nm }; });
    assert.ok(s.why.startsWith(s.j) && s.why.includes("contracts") && s.why.includes("ties to " + s.h), s.why); assert.deepEqual(p.errs, []);
  } finally { await b.close(); game.server.close(); }
});

test("Executive at 778x745: the cabinet choice uses the whole panel with three candidates side by side, every other matter keeps a wide text column, and Sign and Veto are in view", async () => {
  const game = start(path.resolve(__dirname, "../desktop-preview"), { testPort: 30965, desktop: true }); await game.listen(); const b = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    const Q = require("../tools/qa/screens/lib.js");
    for (const role of ["president", "governor"]) {
      const p = await open(b, game, "office", 0, 778, 745); await Q.career(p, role); let cab = 0, most = 0, sawEm = false, kinds = new Set();
      for (let q = 0; q < 5; q++) {
        if (role === "governor" && q === 3) await p.evaluate(() => { // a seat on the state's high court, emergency powers and seven matters at once
          G.ct.vac.push({ lv: "S", i: 0 }); G.ex.em.S = { k: "Flood emergency", q0: G.n.q, q1: G.n.q + 2 }; const it = G.inbox.find(i => i.st === "open" && i.k === "exec"); ["Lawsuit: Realtors and Builders v. State of Michigan", "Clemency petition: Gus Cole, serving 10 years", "Investigation: Department of Labor", "The annual address"].forEach((t, i) => G.inbox.push(Object.assign({}, it, { id: 90000 + i, t }))); });
        await p.evaluate(() => { G.mm = []; tab = "Executive"; XGV.row = undefined; render(); }); await p.waitForTimeout(300);
        for (const k of await p.evaluate(() => { const K = [...document.querySelectorAll(".xg-t")].map(t => t.dataset.k); return K.length ? K : [""]; })) {
          if (k) { await p.evaluate(k => xgMat(k), k); await p.waitForTimeout(250); }
          const r = await p.evaluate(() => { const S = document.querySelector(".xg-now .bst"); if (!S) return null; const h = S.querySelector(".bst-t h2,.bst-t h3,.bst-t h4"), m = document.querySelector("#main-content"), bar = document.querySelector("#bar").getBoundingClientRect().top; return { cab: S.classList.contains("bst-cab"), kind: h && h.textContent, face: !!S.querySelector(":scope>.bst-p"), wide: S.querySelector(".bst-t").offsetWidth / S.offsetWidth, over: m.scrollWidth - m.clientWidth, head: h ? h.offsetWidth / S.offsetWidth : 1, c: [...S.querySelectorAll(".bst-cand")].map(e => { const q = e.getBoundingClientRect(); return [Math.round(q.top), Math.round(q.left), Math.round(q.width)]; }), low: [...S.querySelectorAll(".bst-cand button")].filter(e => /^Nominate/.test(e.textContent.trim())).map(e => Math.round(e.getBoundingClientRect().bottom - bar)) }; });
          const tabs = await p.evaluate(() => [...document.querySelectorAll(".xg-t")].map(t => [t.offsetWidth, Math.round(t.getBoundingClientRect().right - t.querySelector("small").getBoundingClientRect().right)])); assert.ok(tabs.every(t => t[0] >= 200 && t[1] >= 0), "every tab can be read: " + JSON.stringify(tabs)); most = Math.max(most, tabs.length);
          if (!r) continue; kinds.add(r.kind); sawEm = sawEm || await p.evaluate(() => { const e = document.querySelector(".xm-em"); return !!e && e.offsetWidth > 500; }); const say = role + " " + JSON.stringify(r); assert.ok(r.wide >= (r.face ? .65 : .9), say); assert.ok(r.over <= 1, say);
          if (r.cab) { cab++; assert.ok(r.head >= .6, say); assert.equal(r.c.length, 3, say); assert.ok(r.c.every(x => x[0] === r.c[0][0] && x[2] >= 180), say); assert.ok(r.low.length === 3 && (q > 1 || r.low.every(y => y <= 4)), say); } }
        await Q.adv(p, 1); }
      assert.ok(cab && kinds.size >= 3, role + " met " + [...kinds].join("; ")); if (role === "governor") { assert.ok(most >= 6, "many matters at once: " + most); assert.ok([...kinds].some(k => /Supreme Court|justice|court/i.test(k)), [...kinds].join("; ")); assert.ok(sawEm, "the emergency line was on the page"); }
      if (role === "governor") { await p.evaluate(() => { G.inbox = G.inbox.filter(i => i.id < 90000); }); await Q.adv(p, 1); for (let k = 0; k < 20 && await p.evaluate(() => G.bills.filter(b => b.st === "exec" && b.lvl !== "F").length) < 1; k++) await Q.adv(p, 1); await p.evaluate(() => { if (G.en) enClose(); /* the bill may arrive just after an election night, which covers the page until it is closed */ G.mm = []; tab = "Executive"; render(); }); await p.waitForTimeout(400); assert.deepEqual(await p.evaluate(() => { const bar = document.querySelector("#bar").getBoundingClientRect().top; return [...document.querySelector(".xg-sheets .sgn").querySelectorAll("button")].filter(e => /^(Sign|Veto)/.test(e.textContent.trim())).map(e => e.getBoundingClientRect().bottom <= bar); }), [true, true]); }
      assert.deepEqual(p.errs, []); await p.context().close(); }
  } finally { await b.close(); game.server.close(); }
});

test("Office with bills to sign: Sign and Veto begin in view at 1138x613 and 778x745, in a narrow window the open matter comes before the list, no card is cut, and picking the last one shows it", async () => {
  const game = start(path.resolve(__dirname, "../desktop-preview"), { testPort: 30966, desktop: true }); await game.listen(); const b = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    const Q = require("../tools/qa/screens/lib.js"), p = await open(b, game, "office", 0, 1138, 613); await Q.career(p, "governor"); for (let k = 0; k < 20 && await p.evaluate(() => G.bills.filter(b => b.st === "exec" && b.lvl !== "F").length) < 1; k++) await Q.adv(p, 1); await p.evaluate(() => { G.mm = []; });
    for (const [w, h] of [[1138, 613], [778, 745]]) {
      await p.setViewportSize({ width: w, height: h }); await go(p, "Office");
      const r = await p.evaluate(() => { const bar = document.querySelector("#bar").getBoundingClientRect().top, m = document.querySelector("#main-content"); return { over: m.scrollWidth - m.clientWidth, y: [...document.querySelectorAll(".dk-read .sgn-c button")].map(e => Math.round(bar - e.getBoundingClientRect().top)) }; });
      assert.equal(r.y.length, 2); assert.ok(r.over <= 1 && r.y.every(y => y >= 60), w + ": " + JSON.stringify(r)); }
    const q = await p.evaluate(() => { const m = document.querySelector("#main-content").getBoundingClientRect(), L = [...document.querySelectorAll(".dk-q")].map(e => e.getBoundingClientRect()); return { n: L.length, cut: L.filter(r => r.left < m.left || r.right > m.right).length, first: document.querySelector(".dk-read").getBoundingClientRect().top < Math.min(...L.map(r => r.top)) }; }); assert.ok(q.n > 3 && !q.cut && q.first, JSON.stringify(q));
    await p.evaluate(() => { const L = document.querySelectorAll(".dk-q"); L[L.length - 1].click(); }); await p.waitForTimeout(400);
    const v = await p.evaluate(() => { const r = document.querySelector(".dk-read").getBoundingClientRect(); return [Math.round(r.top), document.querySelector(".top").getBoundingClientRect().bottom, document.querySelector(".dk-q.on") === [...document.querySelectorAll(".dk-q")].pop()]; }); assert.ok(v[0] >= v[1] - 2 && v[0] < 400 && v[2], "the picked matter is in view: " + v); assert.deepEqual(p.errs, []);
  } finally { await b.close(); game.server.close(); }
});

test("Elections: no plan card lets its words run off the card, and the race's steps never touch the line above them", async () => {
  const game = start(path.resolve(__dirname, "../desktop-preview"), { testPort: 30967, desktop: true }); await game.listen(); const b = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    const Q = require("../tools/qa/screens/lib.js"); let cards = 0, steps = 0;
    for (const role of ["president", "legislator"]) { const p = await open(b, game, "office", 0, 1706, 919); await Q.career(p, role); await Q.adv(p, role === "president" ? 3 : 7); await p.evaluate(() => { G.mm = []; QREP = null; });
      for (const [w, h] of [[1706, 919], [1440, 900], [1280, 720], [1138, 613], [778, 745]]) { await p.setViewportSize({ width: w, height: h }); await go(p, "Elections");
        const r = await p.evaluate(() => { const bad = []; let c = 0; for (const e of document.querySelectorAll(".camp-plan")) { if (!e.offsetWidth) continue; c++; const box = e.getBoundingClientRect(), k = document.createRange(); for (const x of e.querySelectorAll("*")) for (const n of x.childNodes) { if (n.nodeType !== 3 || !n.nodeValue.trim() || !x.offsetWidth || x.offsetWidth < 3) continue; k.selectNodeContents(n); const t = k.getBoundingClientRect(); if (t.width && t.right > box.right + 1) bad.push(n.nodeValue.trim()); } }
          const s = document.querySelector(".vs-sure>summary"), f = document.querySelector(".rk-phase"), P = [...document.querySelectorAll(".el-vs .vs-row>*")].filter(x => x.offsetWidth && x.offsetWidth < 260).map(x => x.getBoundingClientRect());
          if (f && f.offsetWidth) for (const x of f.querySelectorAll("h2,b,small")) { const r = document.createRange(); r.selectNodeContents(x); const t = r.getBoundingClientRect(); if (t.width && P.some(q => t.left < q.right && t.right > q.left && t.top < q.bottom && t.bottom > q.top)) bad.push("on a poster: " + x.textContent); }
          return { bad, c, gap: s && f && s.offsetWidth && f.offsetWidth ? Math.round(f.getBoundingClientRect().top - s.getBoundingClientRect().bottom) : null }; });
        cards += r.c; if (r.gap != null) { steps++; assert.ok(r.gap >= 4, `${role} at ${w}: the steps start ${r.gap} px under "How sure is this?"`); } assert.deepEqual(r.bad, [], `${role} at ${w}`); }
      assert.deepEqual(p.errs, []); await p.close(); }
    assert.ok(cards >= 10 && steps >= 3, cards + " cards and " + steps + " step lines were looked at");
  } finally { await b.close(); game.server.close(); }
});

test("Stories: 'More on this' always holds the rest of the story, no sentence stops at a title, advisers stand side by side and the law is read on request", async () => {
  const game = start(path.resolve(__dirname, "../desktop-preview"), { testPort: 30968, desktop: true }); await game.listen(); const b = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    const Q = require("../tools/qa/screens/lib.js"); let more = 0, law = 0, says = 0;
    for (const role of ["president", "governor", "legislator"]) { const p = await open(b, game, "office", 0, 1706, 919); await Q.career(p, role);
      for (const k of [4, 3, 4]) { await Q.adv(p, k); const ids = await p.evaluate(() => { G.mm = []; QREP = null; return sxOpen().map(s => s.id); });
        for (const id of ids) { await p.evaluate(id => { SXV = id; tab = "Stories"; render(); }, id); // Stories mounts on an animation frame. Wait for this specific case before reading it.
          const selected = '.sty-pane article[data-sid="' + id + '"] .bst-story';
          await p.locator(selected).waitFor({state:"attached",timeout:10000});
          const r = await p.locator(selected).evaluate((c, id) => { const s = G.sx.st.find(x => x.id === id); const n = t => String(t || "").replace(/\s+/g, " ").trim(), L = n((c.querySelector(".sty-why") || {}).textContent), d = c.querySelector(".bst-more:not(.sty-law)"), M = d ? n([...d.querySelectorAll("p")].map(p => p.textContent).join(" ")) : null;
            return { t: s.t, why: n(sxWhy(s)), L, M, law: [...c.querySelectorAll("p")].filter(p => /^The law: /.test(p.textContent.trim())).map(p => !!p.closest("details.sty-law")), says: c.querySelectorAll(".sty-says>p").length }; }, id);
          assert.ok(r.why.startsWith(r.L.slice(0, 20)), r.t + ": expected the selected story lead");
          assert.doesNotMatch(r.L, /\b(Gov|Sen|Rep|Dr|Lt|St)\.$/, r.t); assert.equal([r.L, r.M].filter(Boolean).join(" "), r.why, r.t + ": the lead and 'More on this' together are the whole text"); if (r.M !== null) { more++; assert.ok(r.M.length > 10, r.t + ": 'More on this' is empty"); }
          assert.ok(r.law.every(Boolean), r.t + ": the law is folded"); law += r.law.length; if (r.says) { says++; assert.equal(r.says, 2); } } }
      assert.deepEqual(p.errs, []); await p.close(); }
    assert.ok(more >= 3 && law >= 1 && says >= 1, `${more} longer stories, ${law} laws, ${says} pairs of advisers were read`);
  } finally { await b.close(); game.server.close(); }
});

test("Office at 778x745: whatever matter is open, its title and something to press or read about pressing are in view", async () => {
  const game = start(path.resolve(__dirname, "../desktop-preview"), { testPort: 30969, desktop: true }); await game.listen(); const b = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    const p = await open(b, game, "office", 0, 778, 745); await p.evaluate(() => { newGame({ st: "OH", pt: "D", sd: 5, ix: -40, se: "comp", nm: "Dana Whitfield", age: 44, bg: "teacher", pri: ["edu", "hlt"], start: "office" }); G.intro = 0; G.off = 1; G.gov = G.me; syncSeat(); for (let i = 0; i < 4; i++) { if (G.en) enClose(); tick(1); } G.mm = []; QREP = null; });
    await go(p, "Office"); const n = await p.evaluate(() => document.querySelectorAll(".dk-q").length); assert.ok(n >= 6, n + " matters wait");
    for (let i = 0; i < n; i++) { await p.evaluate(i => { document.querySelectorAll(".dk-q")[i].click(); appMain().scrollTop = 0; }, i); await p.waitForTimeout(300);
      const r = await p.evaluate(() => { const bar = document.querySelector("#bar").getBoundingClientRect().top, R = document.querySelector(".dk-read"), B = [...R.querySelectorAll("button")].find(e => e.offsetWidth && !/lnk/.test(e.className)); return { t: document.querySelector(".dk-q.on").textContent.slice(0, 50), read: Math.round(R.getBoundingClientRect().top), first: Math.round(B.getBoundingClientRect().top), bar }; });
      assert.ok(r.read < 330 && r.first < r.bar - 24, JSON.stringify(r)); }
    assert.deepEqual(p.errs, []);
  } finally { await b.close(); game.server.close(); }
});
