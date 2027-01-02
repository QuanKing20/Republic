// Elections: every move is a card whose figures are what the button really does. Executive: a hidden trait is not a public label.
// History: a new career opens on its first chapter, and the approval sentence includes today's figure.
const { test: nodeTest } = require("node:test"); const assert = require("node:assert/strict"), path = require("path");
const { start } = require("../desktop-preview/tools/runtime-profile/launch.cjs");
let chromium; try { ({ chromium } = require("playwright")); } catch (e) { chromium = null; }
nodeTest("launcher: campaign moves say what they do, one poll figure, public ethics only, first chapter", { skip: chromium ? false : "playwright is not installed", timeout: 180000 }, async () => {
  const game = start(path.resolve(__dirname, "../desktop-preview"), { testPort: 30890, desktop: true }); await game.listen();
  const browser = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    const p = await (await browser.newContext({ viewport: { width: 1706, height: 919 } })).newPage(), faults = []; p.on("pageerror", e => faults.push(e.message));
    await p.goto(game.origin + "/"); await p.waitForFunction(() => typeof newGame === "function" && typeof MN !== "undefined", null, { timeout: 30000 }); await p.waitForTimeout(600);
    // the career is prepared by script; the campaign account is filled by script so that every button can be tried
    await p.evaluate(() => { MN.on = 0; startFresh(); newGame({ st: "OH", pt: "D", sd: 11, ix: -40, se: "up", nm: "Walter Haas", age: 44, bg: "teacher", pri: ["edu", "hlt"], start: "office" }); G.intro = 0; G.mm = []; });
    const show = async t => { await p.evaluate(t => { QREP = null; G.mm = []; if (G.en) G.en.seen = 1; tab = t; render(); }, t); await p.waitForTimeout(400); };
    await show("History");
    const day1 = await p.evaluate(() => document.querySelector(".cp-first").innerText);
    assert.match(day1, /Walter Haas takes office/); assert.match(day1, /Education\s+Not started/); assert.match(day1, /November 2028/);
    await p.evaluate(() => { for (let i = 0; i < 4; i++) { tick(1); if (G.en) G.en.seen = 1; } G.mm = []; G.ms.push({ t: "Won the State House race", q: qlab(G.n.q) }); /* the career line opens with the first race told */ });
    await show("History");
    const ap = await p.evaluate(() => { const m = /Job approval is (\d+)% now; over these \d+ quarters (?:it ranged from (\d+)% to (\d+)%|it has not moved)/.exec(document.querySelector(".cpr-sub").textContent); return m && m.slice(1).map(Number); });
    assert.ok(ap, "the approval sentence is there"); if (ap[1]) assert.ok(ap[0] >= ap[1] && ap[0] <= ap[2], "today's approval lies inside the range it names: " + ap);

    await show("Executive");
    const eth = await p.evaluate(() => ({ low: ags("S").map(headOf).filter(h => h && h.int < .4 && !h.sc).length, shown: (document.querySelector("#main-content").innerText.match(/ethics questions/gi) || []).length }));
    assert.ok(eth.low > 0, "this cabinet has officials with a weak hidden trait"); assert.equal(eth.shown, 0, "a legislator is not told what nobody has found");
    await p.evaluate(() => { const h = ags("S").map(headOf).find(h => h); h.sc = 1; render(); }); await p.waitForTimeout(300);
    assert.ok(await p.evaluate(() => /ethics questions/i.test(document.querySelector("#main-content").innerText)), "an open probe is public"); await p.evaluate(() => { ags("S").map(headOf).forEach(h => { if (h) h.sc = 0; }); });

    await show("Elections"); await p.evaluate(() => document.querySelectorAll("main.view details.rk-fold").forEach(d => d.open = true));
    const el = await p.evaluate(() => { const C = G.camp, S = pollAsMe(C), me = f1(S.sh); return { me, head: document.querySelector(".vs-me .vs-fig").textContent.replace("%", ""), line: document.querySelector(".rk-stand .viz-current b").textContent, opp: document.querySelector(".rk-tbl").innerText, cards: [...document.querySelectorAll(".rk-ops .rk-op")].map(e => e.dataset.move).sort() }; });
    assert.equal(el.head, el.me); assert.equal(el.line, el.me, "the chart ends on the figure at the top of the page");
    assert.match(el.opp, /\b[1-9]\d* years? in public life, holds no office now/); assert.doesNotMatch(el.opp, /years in office/);
    assert.deepEqual(el.cards, ["att", "debate", "fld", "fund", "press", "rec", "town", "vol"]);

    // drawing the cards changes nothing; then every button is pressed on its own copy of the career and must do what its card says
    const r = await p.evaluate(() => {
      G.cash = 5000; const base = JSON.stringify(G); render(); const same = JSON.stringify(G) === base, out = [];
      const load = () => { G = JSON.parse(base); cashInit(); IX = null; relinkMe(); }, live = G;
      const share = () => { const x = pollAsMe(G.camp).sh; return G.me.p === "D" ? x : 100 - x; };
      for (const k of ["vol", "press"]) { load(); const d = rkData(), o = rkTry(d, k), a = share(); ({ vol: volunteerDrive, press: localPress })[k](); out.push([k, o.now, share() - a]); }
      for (const k of ["rec", "att", "fld"]) { load(); const m = rkMoves(rkData()).find(x => x.k === k), a = share(); const c0 = G.cash; (k === "fld" ? () => fieldBuy(2) : () => adBuy(k, 2))(); if(!(G.cash<c0))throw Error(k+" did not debit the campaign"); /* Measure the net effect, including the reduction in projected late ads. */ out.push([k, m.tiers[2].see.now, share() - a]); }
      load(); const k = contestOffice(G.camp), lo = fundAmt(k, 0), hi = fundAmt(k, 1), c = G.cash; fund(); const got = G.cash - c;
      load(); const n0 = G.camp.cs[0].nid, say = pressGain(G.camp.cs[0]).dn; localPress(); const nid = G.camp.cs[0].nid - n0;
      const town = []; for (const w of ["promise", "nothing", "law"]) { load(); const C = G.camp, k0 = townPlan(C).k; G.plat = w === "promise" ? [k0] : []; G.me.acc = w === "law" ? [{ iss: [k0] }] : []; const f = townPlan(C).f, b = C.cs[0].fav; outreach(); town.push([w, f, G.camp.cs[0].fav - b]); }
      G = live; IX = null; return { same, out, lo, hi, got, say, nid, town };
    });
    assert.ok(r.same, "drawing the page leaves the career as it was");
    for (const [k, said, did] of r.out) { assert.ok(Math.abs(said - did) < 1e-6, `${k}: the card says ${said}, the race moved ${did}`); assert.notEqual(did, 0, k + " moves the race"); }
    assert.ok(r.got >= r.lo - 1e-9 && r.got <= r.hi + 1e-9, `raised ${r.got}, said ${r.lo} to ${r.hi}`); assert.ok(Math.abs(r.say - r.nid) < 1e-6);
    for (const [w, said, did] of r.town) assert.ok(Math.abs(said - did) < 1e-6, `town hall with ${w}: the card says ${said}, favorability moved ${did}`);
    // a real click
    await show("Elections"); assert.equal(await p.evaluate(() => document.querySelector(".rk-fold").open), false, "the plans come first; the single moves wait below"); await p.click(".rk-fold > summary"); const cap = await p.evaluate(() => G.cap); await p.click('.rk-op[data-move="press"] button'); await p.waitForTimeout(300);
    assert.equal(await p.evaluate(() => G.cap), cap - 1); assert.match(await p.evaluate(() => document.querySelector('.rk-op[data-move="press"] button').textContent), /Done this quarter/);
    assert.equal(await p.evaluate(() => document.querySelector(".rk-fold").open), true, "the moves stay open after a move");
    for (const [w, h] of [[1706, 919], [1440, 900], [1038, 993], [778, 745]]) {
      await p.setViewportSize({ width: w, height: h }); await show("Elections");
      const bad = await p.evaluate(() => [...document.querySelectorAll(".rk-op, .rk-op dd, .rk-op dt, .rk-op button, .rk-op b")].filter(e => e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== "inline").map(e => e.className + ":" + e.textContent.slice(0, 40)));
      assert.deepEqual(bad, [], `nothing is cut at ${w}x${h}`);
    }
    // reading comfort: no body text under 12 pixels on Economy, and paragraphs stay near 80 characters a line
    await p.setViewportSize({ width: 1706, height: 919 });
    for (const [t, s] of [["Office", ".it>p"], ["Economy", ".gv-card>p.m"], ["Justice", ".just-brief>p.m"], ["State", ".nation-conditions>p.m"]]) {
      await show(t);
      const w = await p.evaluate(s => [...document.querySelectorAll("#main-content " + s)].filter(e => e.offsetHeight).map(e => { const r = document.createRange(); r.selectNodeContents(e); const n = new Set([...r.getClientRects()].map(x => Math.round(x.top / 6))).size; return n > 2 ? e.textContent.length / n : 0; }), s);
      assert.ok(w.length, t + ": the paragraphs are there"); assert.ok(Math.max(...w) <= 88, `${t}: characters a line ${w.map(Math.round)}`);
    }
    await show("Economy"); const tiny = await p.evaluate(() => [...document.querySelectorAll(".kp>span, .cp-tile>*")].filter(e => e.offsetHeight).map(e => parseFloat(getComputedStyle(e).fontSize))); assert.ok(tiny.length && Math.min(...tiny) >= 12, "Economy tiles: " + tiny);
    assert.deepEqual(faults, []);
  } finally { await browser.close(); game.server.close(); if (game.server.closeAllConnections) game.server.closeAllConnections(); }
});
