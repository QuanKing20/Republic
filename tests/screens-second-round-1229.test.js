"use strict";
// Pages a fresh reviewer scored under 3.5 on 2026-12-29: each named fault, checked in the real launcher.
const { test, before, after } = require("node:test"), assert = require("node:assert/strict");
let chromium = null; try { chromium = require("playwright").chromium; } catch (e) { /* skip */ }
const { openLauncher } = require("./helpers/launcher"), skip = chromium ? false : "playwright is not installed";
let g, b, p;
before(async () => { if (skip) return; g = await openLauncher(); b = await chromium.launch(); p = await (await b.newContext({ viewport: { width: 1706, height: 919 } })).newPage(); await p.goto(g.url); await p.waitForTimeout(1200); });
after(async () => { if (b) await b.close(); if (g) await g.close(); });
const career = (o = {}) => p.evaluate(o => { newGame({ st: "OH", pt: "D", sd: 7, ix: -40, se: "comp", nm: "Dana Whitfield", age: 44, bg: "teacher", pri: ["edu"], start: "office", ...o }); G.intro = 0; MN.on = 0; G.mm = []; }, o);
const go = async (t, x) => { await p.evaluate(([t, x]) => { tab = t; G.mm = []; QREP = null; if (x) ESUB = x; render(); }, [t, x]); await p.waitForTimeout(500); };
test("the start screen says that the people are made up", { skip, timeout: 60000 }, async () => {
  const t = await p.evaluate(() => { const e = document.querySelector(".op-made-up"), r = e && e.getBoundingClientRect(); return e && { t: e.textContent, ok: r.height > 10 && r.bottom <= innerHeight && r.right <= innerWidth }; });
  assert.deepEqual(t, { t: "The people in this game are made up. Any likeness to a real person is a coincidence.", ok: true });
});
test("Economy and Nation give a state one rank and one color, and the first quarter compares instead of leaving a hole", { skip, timeout: 60000 }, async () => {
  await career(); await go("Economy", "st"); await p.locator(".cp-tile").first().click(); await p.waitForTimeout(200); // the page opens on what home is worst at; the Nation map opens on unemployment
  const e = await p.evaluate(() => ({ cap: document.querySelector(".cp-valmap figcaption").textContent, tiles: [...document.querySelectorAll(".cp-tile .cp-tl-d")].map(x => x.textContent), bars: document.querySelectorAll(".cp-econ-vs .ev-r").length, fill: [...document.querySelectorAll(".cp-valmap svg path")].map(x => x.getAttribute("fill")).filter(x => /^#[0-9a-f]{6}$/.test(x || "") && !["#223140", "#394854"].includes(x) /* the District has no figure */).sort().join("|") }));
  await go("State");
  const n = await p.evaluate(() => ({ s: [...document.querySelectorAll(".cp-nation li small")].map(x => x.textContent), fill: [...document.querySelectorAll(".nation-atlas svg path")].map(x => x.getAttribute("fill")).filter(x => /^#[0-9a-f]{6}$/.test(x || "") && !["#223140", "#394854"].includes(x) /* the District has no figure */).sort().join("|"), dots: document.querySelectorAll(".cpn-same .cpn-me").length }));
  const rank = /(\d+(?:st|nd|rd|th) (?:lowest|highest) of 50)/.exec(n.s[0])[1];
  assert.ok(e.cap.includes("Ohio is " + rank), e.cap + " / " + n.s[0]); assert.equal(e.tiles[0], rank); assert.equal(e.tiles.length, 4); assert.ok(!e.tiles.includes("First reading")); assert.equal(e.bars, 4);
  assert.ok(e.fill.length > 300); assert.equal(e.fill, n.fill, "the two maps color every state alike");
  assert.equal(n.s.length, 4, "no tile for a figure that is the same in all fifty states"); assert.equal(n.dots, 0);
});
test("ranks: ties, ends and equal values", { skip, timeout: 60000 }, async () => {
  assert.deepEqual(await p.evaluate(() => [stRankSay([1, 2, 3, 4], 1), stRankSay([1, 2, 3, 4], 2), stRankSay([1, 2, 3, 4], 4), stRankSay([5, 5, 5], 5), nth(11), nth(12), nth(21), nth(43)]), ["lowest of 4", "2nd lowest of 4", "highest of 4", "the same in every state", "11th", "12th", "21st", "43rd"]);
});
test("first day: Stories offers three people to meet, Press does not list its one story twice, Energy has something to do", { skip, timeout: 60000 }, async () => {
  await career(); await go("Stories");
  assert.equal(await p.locator(".sty-meet .bst-cand button:not(.bst-p)").count(), 3); await p.locator(".sty-meet .bst-cand button:not(.bst-p)").first().click(); await p.waitForTimeout(400); assert.ok(await p.evaluate(() => PRO != null), "a card opens the person's file"); await p.evaluate(() => { PRO = null; render(); });
  await go("News"); const w = await p.evaluate(() => { const L = [...new Set(document.querySelector(".mp").innerText.split("\n"))], h = document.querySelector("#mp-headline").textContent; return { n: document.querySelector(".mp").innerText.split(h).length - 1, empty: /No items in the notebook/.test(document.querySelector(".mp").innerText), L: L.length }; });
  assert.equal(w.n, 1); assert.equal(w.empty, false);
  await go("Energy"); await p.locator(".en-open .en-all").click(); await p.waitForTimeout(300); assert.equal(await p.evaluate(() => ENSUB), "law");
});
test("citizen's Office: the briefing is as wide as the desk, and one button is gold", { skip, timeout: 60000 }, async () => {
  await career({ start: "citizen", age: 29, sd: 21, pri: ["edu", "hlt"] }); await go("Office");
  const r = await p.evaluate(() => { const w = s => Math.round(document.querySelector(s).getBoundingClientRect().width); return { d: w(".office-desk"), p: w(".office-path"), gold: [...document.querySelectorAll(".office-front button")].filter(e => e.getClientRects().length).filter(e => { const c = getComputedStyle(e), m = (c.backgroundColor + c.backgroundImage).match(/\d+/g).map(Number); return m[0] > 200 && m[1] > 150 && m[2] < 160; }).length }; });
  assert.equal(r.p, r.d); assert.equal(r.gold, 1);
});
test("in a window 778 px wide every page keeps its width", { skip, timeout: 60000 }, async () => {
  await career(); await p.setViewportSize({ width: 778, height: 745 });
  for (const [t, s] of [["Economy", ".cp-econ"], ["Energy", ".ch76-lead"], ["Energy", ".ch59-etop>.kpis"], ["Justice", ".cp-justice"]]) { await go(t, "st"); const w = await p.evaluate(s => document.querySelector(s).getBoundingClientRect().width, s); assert.ok(w > 600, t + " " + w); }
  await p.setViewportSize({ width: 1706, height: 919 });
});
test("a tied Senate count says who breaks the tie, on the Office desk too", { skip, timeout: 60000 }, async () => {
  const src = await p.evaluate(async () => (await (await fetch("src/screens.js")).text())); assert.equal((src.match(/likely confirmed/g) || []).length, (src.match(/the Vice President can break the tie/g) || []).length);
});
test("page tabs follow the title and leave the picture at the top right free", { skip, timeout: 60000 }, async () => {
  await career(); await p.setViewportSize({ width: 1706, height: 919 });
  for (const [t, s] of [["Economy", ".economic-report>.subnav"], ["Energy", ".economic-report>.subnav"], ["Justice", ".economic-report>.subnav"], ["News", ".mp-nav"], ["Legislature", ".cir-mast-foot"], ["History", ".economic-report>.subnav"], ["Courts", ".court-rules"], ["Elections", ".elh-figs"]]) { await go(t); const r = await p.evaluate(s => document.querySelector(s).getBoundingClientRect().right, s); assert.ok(r < 1290, t + " tabs end at " + Math.round(r)); }
});
test("Drafting reads title, then text, then the buttons", { skip, timeout: 60000 }, async () => {
  await career(); await go("Draft");
  const y = await p.evaluate(() => [".dft", "textarea", ".draft-actions", ".dfx-tray"].map(s => Math.round(document.querySelector(".draft-editor " + s).getBoundingClientRect().top)));
  assert.deepEqual(y, [...y].sort((a, b) => a - b)); assert.ok(y[2] - y[1] < 200, "an empty text box is short: " + y);
});
test("a legislator can act from the Executive page", { skip, timeout: 60000 }, async () => {
  await career(); await go("Executive"); assert.equal(await p.locator(".xg-from-b button").count(), 2);
  await p.locator(".xg-from-b button").first().click(); await p.waitForTimeout(400); assert.equal(await p.evaluate(() => tab), "Draft");
});
test("the first-day Office leads with the work to start, and no words leave their tile on the Nation page", { skip, timeout: 90000 }, async () => {
  await career(); await go("Office");
  const o = await p.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(), m = r(".dk-main"), b = r(".dk-brief"); return { wide: m.width > b.width * 1.5, first: m.left < b.left, level: Math.abs(m.bottom - b.bottom) }; });
  assert.ok(o.wide && o.first && o.level < 60, JSON.stringify(o));
  for (const [w, h] of [[1706, 919], [1138, 613], [778, 745]]) { await p.setViewportSize({ width: w, height: h }); await go("State"); const out = await p.evaluate(() => [...document.querySelectorAll(".cp-nation li")].flatMap(l => [...l.children].filter(e => e.scrollWidth > l.clientWidth - 8 || e.getBoundingClientRect().right > l.getBoundingClientRect().right - 4).map(e => e.textContent))); assert.deepEqual(out, [], w + " wide"); }
  await p.setViewportSize({ width: 1706, height: 919 });
});
test("each other front page gives its first sentence", { skip, timeout: 60000 }, async () => {
  await career(); await go("News"); const t = await p.locator(".pd-others .pd-other-b").allTextContents(); assert.equal(t.length, 2); assert.ok(t.every(x => /[.?!]$/.test(x) && x.length > 15), t.join("|"));
});
test("every page title has one face, one size and one left edge", { skip, timeout: 90000 }, async () => {
  await career(); const S = [];
  for (const t of ["Stories", "People", "Legislature", "Draft", "Laws", "Courts", "Justice", "State", "Economy", "Energy", "News", "History"]) { await go(t); S.push(await p.evaluate(t => { const h = document.querySelector("#main-content :is(.scene-heading>h2,.report-hero-heading>h2,.cir-mast-row>h1)"), c = getComputedStyle(h); return [t, c.fontFamily, c.fontWeight, c.fontSize, Math.round(h.getBoundingClientRect().left)]; }, t)); }
  for (const x of S) { assert.deepEqual(x.slice(1, 4), S[0].slice(1, 4), x[0]); assert.ok(Math.abs(x[4] - S[0][4]) <= 1, x[0] + " starts at " + x[4]); }
});
test("a nominee likely to be rejected has a quiet button whose words can be read", { skip, timeout: 60000 }, async () => {
  const say = "Senate about 17 to 83: likely rejected"; await career(); await go("Executive");
  const c = await p.evaluate(say => { const d = document.createElement("div"); d.className = "dec"; d.innerHTML = pickPeopleH([G.me, G.me].map(m => ({ m, btn: "Nominate", cost: say, go: "" })), { label: "x" }); document.querySelector("#main-content").append(d); const b = d.querySelector(".pp-go"), s = b.querySelector(".opt-cost"); const r = [b.classList.contains("pp-no"), getComputedStyle(b).backgroundColor, getComputedStyle(s).webkitTextFillColor]; d.remove(); return r; }, say);
  assert.deepEqual(c, [true, "rgba(0, 0, 0, 0)", "rgb(91, 35, 32)"]);
});
test("a legislator with no bill is told to write one, and that button alone is gold", { skip, timeout: 60000 }, async () => {
  await career(); await go("Office"); assert.equal(await p.locator(".dk-clear h3").textContent(), "Write your first bill");
  assert.deepEqual(await p.locator(".dk-powers button:not(.s) b").allTextContents(), ["Start with this bill"]);
});
test("every picture ends above the first panel and reaches the window's edge; no box is drawn over it", { skip, timeout: 60000 }, async () => {
  await career(); await p.setViewportSize({ width: 1706, height: 919 });
  for (const [t, s] of [["Stories", ".sty-first"], ["People", ".pc-who"], ["Laws", ".law-baseline"], ["News", ".mp-A"], ["History", ".cp-first"], ["Economy", ".cp-econ"], ["Energy", ".ch76-lead"], ["Justice", ".cp-justice"], ["State", ".cp-nation"], ["Courts", ".ct-lead"], ["Elections", ".rk-next"], ["Office", ".dk-main"]]) {
    await go(t); const r = await p.evaluate(s => { const m = document.querySelector("#main-content"), c = getComputedStyle(m); return { shown: /scenes\//.test(c.backgroundImage), stage: !!m.querySelector(".bst .bst-pic img,.bst .bst-pic .pt,.bst .bst-pic svg"), art: m.getBoundingClientRect().top + parseFloat(c.getPropertyValue("--art-h")), top: document.querySelector(s).getBoundingClientRect().top, pos: c.backgroundPosition.split(",").pop().trim() }; }, s);
    if (await p.evaluate(() => !!document.querySelector("#main-content>.bk"))) continue; // since 2027-01-01 the place fills the whole width behind the page (back.js); scene-pictures.test.js reads those
    if (!r.shown) { assert.ok(["Stories", "People"].includes(t) && r.stage, t + ": no picture at the top, so people stand on the stage"); continue; } // these two open on people instead of a place (stage.js)
    assert.ok(r.top >= r.art - 6, t + ": the panel starts at " + r.top + ", the picture ends at " + r.art); assert.match(r.pos, /^(100%|calc\(100% - 0px\)) /, t);
  }
});
test("the Nation page says where the state does best and worst", { skip, timeout: 60000 }, async () => {
  await career(); await go("State"); const r = await p.evaluate(() => { const n = c => document.querySelectorAll(".cp-nation .cpn-track .cpn-me." + c).length, W = ["none", "one", "two", "three", "four"], g = n("g"), b = n("b"); return [document.querySelector(".cp-nation h3").textContent, `Ohio does ${g >= b ? "better" : "worse"} than the average state on ${W[Math.max(g, b)]} of four measures`]; });
  assert.equal(r[0], r[1]);
});
test("every scene stands whole: the band holds the picture's subject", { skip, timeout: 60000 }, async () => {
  // Top and bottom of the subject in the drawing's own units (400 by 225), read from the drawings.
  const S = { "citizen-office": [28, 120], "campaign-hq": [25, 130], "president-office": [22, 120], "press-desk": [18, 120], "national-atlas": [20, 110], "judicial-chamber": [5, 105] };
  await career(); await go("Legislature"); await p.setViewportSize({ width: 1706, height: 919 }); await p.evaluate(() => { const m = document.querySelector("#main-content"); m.classList.remove("bk-on"); m.dataset.screen = "Plain"; m.querySelector(":scope>.bk")?.remove(); }); // every page has a drawn place now; the older strip is what stands there without one
  for (const [k, [a, b]] of Object.entries(S)) { const r = await p.evaluate(k => { const m = document.querySelector("#main-content"), was = m.style.getPropertyValue("--office-bg"); m.style.setProperty("--office-bg", `url("assets/scenes/${k}.webp")`); const c = getComputedStyle(m), w = parseFloat(c.backgroundSize.split(",").pop()), y = parseFloat(c.getPropertyValue("--art-y")), h = parseFloat(c.getPropertyValue("--art-h")); m.style.setProperty("--office-bg", was); return [y, y + h / (w / 400)]; }, k);
    assert.ok(r[0] <= a + 4 && r[1] >= b - 6, k + " shows " + r.map(Math.round) + " of its subject " + [a, b]); }
});
test("Energy says what the average state has, an empty docket shows no row of zeros, and a short edition fills its side column", { skip, timeout: 60000 }, async () => {
  await career(); await p.setViewportSize({ width: 1706, height: 919 });
  await p.evaluate(() => { tab = "Energy"; G.mm = []; render(); });
  const e = await p.evaluate(() => { const was = JSON.stringify(G), L = Object.values(G.S).map(enPreviewGrid), a = L.reduce((t, x) => t + x.en.p, 0) / L.length; render(); return { pure: JSON.stringify(G) === was, want: "the average state pays " + f1(a) + "¢", kp: [...document.querySelectorAll(".kpis .kp")].map(x => x.textContent) }; });
  assert.ok(e.pure, "reading the other states changes nothing"); assert.ok(e.kp[0].includes(e.want), e.kp[0]);
  assert.equal(e.kp.filter(t => /average state/.test(t)).length, 4);
  await p.evaluate(() => { tab = "Courts"; render(); });
  assert.deepEqual(await p.evaluate(() => [G.ct.cs.length, document.querySelectorAll(".court-docket .court-stages").length]), [0, 0]);
  await p.evaluate(() => { tab = "News"; render(); });
  assert.equal(await p.evaluate(() => !!document.querySelector(".pd-col .mp-brief") && document.querySelectorAll(".mp-brief").length === 1), true);
});
test("first pages open with something to do: a checked bill, three people, the weakest department, signatures so far", { skip, timeout: 90000 }, async () => {
  await career(); await p.setViewportSize({ width: 1706, height: 919 }); await go("Office");
  const o = await p.evaluate(() => { const x = starterIdeas()[0]; return { want: [x.text, `${x.yy} of ${x.tot} would vote Yea today`], got: [document.querySelector(".dk-idea").textContent, document.querySelector(".dk-votes span").textContent], pass: x.yy * 2 > x.tot, text: x.text }; });
  assert.ok(o.pass); assert.equal(o.got[0], o.want[0]); assert.ok(o.got[1].startsWith(o.want[1]) && /^(?:\. You promised to act on [a-z]+\.)?$/.test(o.got[1].slice(o.want[1].length)), o.got[1]);
  await p.locator(".dk-one button").click(); await p.waitForTimeout(300); assert.deepEqual(await p.evaluate(() => [tab, TXT]), ["Draft", o.text]);
  await go("Executive"); const e = await p.evaluate(() => { const L = ags("S").map(a => [Math.round(a.perf), (AGD.find(x => x[0] === a.id) || [])[1]]).sort((a, b) => a[0] - b[0]); return [document.querySelector(".xg-from h3").textContent, L[0]]; });
  assert.ok(e[0].startsWith(e[1][1]) && e[0].includes(e[1][0] + " of 100"), JSON.stringify(e));
  await go("Stories"); assert.equal(await p.locator(".bst-first h3").first().textContent(), "Who will you meet first?"); assert.equal(await p.locator(".sty-meet .bst-cand button:not(.bst-p)").count(), 3);
  await go("Elections"); assert.equal(await p.evaluate(() => { const h = document.querySelector(".rkv > .el-hero"); return h ? getComputedStyle(h).backdropFilter : "none"; }), "none", "the drawing behind the head is not blurred");
});
test("a picture is shown whole or not at all: none behind the welcome or a race under way, and no figure stands on it", { skip, timeout: 90000 }, async () => {
  const bg = () => p.evaluate(() => getComputedStyle(document.querySelector("#main-content>.bk i") || document.querySelector("#main-content")).backgroundImage);
  for (const [w, h] of [[1706, 919], [1138, 613]]) {
    await career(); await p.setViewportSize({ width: w, height: h });
    await go("Office"); assert.match(await bg(), /scenes\//);
    await p.evaluate(() => { G.intro = 1; render(); }); assert.ok(await p.locator(".arrival").count()); assert.equal(await bg(), "none");
    await p.evaluate(() => { G.intro = 0; for (let i = 0; i < 3; i++) { tick(); G.mm = []; if (G.en) enClose(); } QREP = null; tab = "Office"; render(); });
    const f = await p.evaluate(() => { const m = document.querySelector("#main-content"), e = document.querySelector(".office-head-figs"), c = getComputedStyle(m); return e && { right: e.getBoundingClientRect().right, art: m.getBoundingClientRect().right - parseFloat(c.backgroundSize.split(",").pop()) * .6 }; });
    assert.ok(f, "this career has a figure in the head"); if (!(await p.locator("#main-content>.bk").count())) assert.ok(f.right <= f.art + 12, JSON.stringify(f)); // on a whole-width place the words sit on its dark side: painted-contrast-1227 reads their contrast
    await p.evaluate(() => { CD.sel = "seat"; CD.ask = "seat"; cdFile("seat"); G.mm = []; tab = "Elections"; render(); }); assert.ok(await p.locator(".el-vs").count());
    // the race has its own drawn place, as wide as the page and tall enough to stand whole behind the two candidates; without one there is no picture at all
    const place = await p.evaluate(() => { const m = document.querySelector("#main-content"), i = m.querySelector(":scope>.bk i"); return i && m.classList.contains("bk-on") ? { w: i.getBoundingClientRect().width / m.clientWidth, h: i.getBoundingClientRect().height } : null; });
    if (place) assert.ok(place.w >= .98 && place.h >= 200, JSON.stringify(place)); else assert.equal(await bg(), "none");
  }
});
test("the first bill fits a promise when its chances are about as good, and its drawing fits the bill", { skip, timeout: 60000 }, async () => {
  await career({ sd: 3 }); const r = await p.evaluate(() => { const out = {}; for (const k of [[], ["edu"], ["inf"], ["hlt"]]) { G.plat = k; out[k.join() || "none"] = starterIdeas()[0]; } return out; });
  assert.equal(r.none.promised, false); assert.ok(["edu", "inf", "hlt"].some(k => r[k].cat === k && r[k].promised), "a promise leads at least once " + JSON.stringify(r));
  for (const k of ["edu", "inf", "hlt"]) assert.ok(r[k].cat === k || r[k].p - .35 > 0, k + " gives way only to a bill with clearly better chances");
});
test("small windows: no Economy figure is cut off, and the governor's portrait never covers the Executive heading", { skip, timeout: 120000 }, async () => {
  for (const [w, h] of [[1138, 613], [1280, 720], [1024, 768], [960, 700], [778, 745]]) {
    await career(); await p.setViewportSize({ width: w, height: h });
    await p.evaluate(() => { ESUA = G; ESUB = "st"; }); await go("Economy");
    for (const i of [0, 3]) { await p.locator(".cp-tile").nth(i).click(); await p.waitForTimeout(200);
      const r = await p.evaluate(() => { const T = [...document.querySelectorAll(".cp-tile")]; return { n: T.length, cut: T.map(t => { const b = t.querySelector("b"), g = document.createRange(); g.selectNodeContents(b); return Math.round(g.getBoundingClientRect().right - t.getBoundingClientRect().right + 4); }).filter(x => x > 0), wrap: [...document.querySelectorAll(".ev-r em")].filter(e => e.getClientRects().length && e.scrollWidth > e.clientWidth + 1).length }; });
      assert.equal(r.n, 4); assert.deepEqual(r.cut, [], `${w}: figures inside their cards`); assert.equal(r.wrap, 0, `${w}: chart values fit`); }
    await go("Executive"); const f = await p.evaluate(() => { const a = document.querySelector(".xhero-face").getBoundingClientRect(); return { gap: Math.min(...[...document.querySelectorAll(".xhero h2,.xhero .xm-role")].map(e => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect().left; })) - a.right }; });
    assert.ok(f.gap >= 8, `${w}: heading clears the portrait by ${f.gap}`);
  }
});
test("Office with approval, warmest and coolest tie in the head: the name keeps its line at every size and nothing stands on a picture", { skip, timeout: 90000 }, async () => {
  for (const [w, h] of [[1138, 613], [1280, 720], [1440, 900], [1706, 919]]) {
    await career(); await p.setViewportSize({ width: w, height: h });
    await p.evaluate(() => { G.apH = [45, 44]; const M = members("SH").filter(m => !m.P); M[0].rel = 100; M[0].nm = "Alexandra Fitzgerald"; M[1].rel = -100; M[1].nm = "John Williamson"; }); await go("Office");
    const r = await p.evaluate(() => { const t = document.querySelector(".dk-hero .dk-id-t h2"), R = document.createRange(); R.selectNodeContents([...t.childNodes].find(x => /Dana/.test(x.textContent))); const b = R.getBoundingClientRect(), f = document.querySelector(".office-head-figs"), s = f.getBoundingClientRect(); return { n: f.children.length, lines: new Set([...R.getClientRects()].map(x => Math.round(x.top / 12))).size, beside: Math.abs(t.querySelector("span").getBoundingClientRect().top + 9 - (b.top + b.bottom) / 2) < 16, hit: s.left < b.right - 1 && s.top < b.bottom - 1 && s.bottom > b.top + 1, head: document.querySelector(".dk-hero").getBoundingClientRect().height, bg: getComputedStyle(document.querySelector("#main-content")).backgroundImage }; });
    if (process.env.SHOT) { await p.screenshot({ path: `/tmp/p4/f3-${w}.png` }); console.log(w, JSON.stringify(r)); continue; }
    assert.equal(r.n, 3); assert.equal(r.lines, 1, `${w}: ${JSON.stringify(r)}`); assert.ok(r.beside, `${w}: the party stands beside the name`); assert.equal(r.hit, false); assert.ok(r.head <= 190, `${w}: head ${r.head}`); assert.equal(r.bg, "none");

  }
});
