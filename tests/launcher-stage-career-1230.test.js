// playwright launcher tests. Keep each group within the browser runner timeout.
const {test,assert,path,chromium,start,open,untilVote,go}=require("./launcher-stage-support.js");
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
      if (role === "governor") { await p.evaluate(() => { G.inbox = G.inbox.filter(i => i.id < 90000); }); await Q.adv(p, 1); for (let k = 0; k < 20 && await p.evaluate(() => G.bills.filter(b => b.st === "exec" && b.lvl !== "F").length) < 1; k++) await Q.adv(p, 1); await p.evaluate(() => { G.mm = []; tab = "Executive"; render(); }); await p.waitForTimeout(400); assert.deepEqual(await p.evaluate(() => { const bar = document.querySelector("#bar").getBoundingClientRect().top; return [...document.querySelector(".xg-sheets .sgn").querySelectorAll("button")].filter(e => /^(Sign|Veto)/.test(e.textContent.trim())).map(e => e.getBoundingClientRect().bottom <= bar); }), [true, true]); }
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

test("a private meeting gives a long reply the room the answers leave: nothing is cut and no answer is under the bar", async () => {
  const game = start(path.resolve(__dirname, "../desktop-preview"), { testPort: 30970, desktop: true }); await game.listen(); const b = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    const p = await open(b, game, "office", 0, 778, 745); const id = await p.evaluate(() => { newGame({ st: "OH", pt: "D", sd: 5, ix: -40, se: "comp", nm: "Dana Whitfield", age: 36, bg: "teacher", pri: ["edu", "hlt"], start: "office" }); G.intro = 0; for (let i = 0; i < 3; i++) { if (G.en) enClose(); G.inbox = []; tick(1); } G.mm = []; QREP = null; TTL = ""; TXT = "Give a tax credit of $200 to every veteran."; tab = "Draft"; render(); an(); intro(); return G.bills.find(x => x.sp && x.sp.id === 0).id; });
    for (const [w, h] of [[778, 745], [1138, 613], [1280, 720]]) { await p.setViewportSize({ width: w, height: h }); let n = 0;
      for (const m of await p.evaluate(() => members("SH").filter(m => !m.P).map(m => m.id).filter((x, i) => i % 7 === 0 || i < 12))) {
        await p.evaluate(([m, id]) => { G.cap = 4; G.met = {}; G.cv = null; tab = "Legislature"; talk(m, id); proMeet(m); }, [m, id]); await p.waitForTimeout(220);
        const r = await p.evaluate(() => { const t = document.querySelector(".meeting-transcript"); if (!t) return null; return { cut: t.scrollHeight - t.clientHeight, under: Math.round(Math.max(...[...document.querySelectorAll(".meeting-room button")].filter(e => e.offsetWidth).map(e => e.getBoundingClientRect().bottom)) - document.querySelector("#bar").getBoundingClientRect().top) }; });
        if (r) { n++; assert.ok(r.cut <= 1 && r.under <= 0, `${w}x${h}, member ${m}: ${JSON.stringify(r)}`); } }
      assert.ok(n > 15, n + " meetings"); }
    assert.deepEqual(p.errs, []);
  } finally { await b.close(); game.server.close(); }
});

test("Chamber: the steps of a bill do not look like buttons, one gold button at a time, and the key names your seat only where you sit", async () => {
  const game = start(path.resolve(__dirname, "../desktop-preview"), { testPort: 30971, desktop: true }); await game.listen(); const b = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    const p = await open(b, game, "office", 0, 1138, 613); await p.evaluate(() => { TTL = ""; TXT = "Give a tax credit of $200 to every veteran."; tab = "Draft"; render(); an(); intro(); G.mm = []; CHV = "SH"; G.foc = null; }); await go(p, "Legislature");
    const look = () => p.evaluate(() => { const bg = e => getComputedStyle(e).backgroundColor, S = [...document.querySelectorAll(".bc>.stg>span")].filter(e => e.offsetWidth), B = [...document.querySelectorAll("main.view button")].filter(e => e.offsetWidth && /^(Draft|Work on this bill)/.test(e.textContent.trim())); return { steps: S.map(bg), gold: B.filter(e => { const c = bg(e).match(/\d+/g).map(Number); return c[0] > 200 && c[1] > 150; }).map(e => e.textContent.trim()), key: document.querySelector("main.view").innerText.includes("your seat") }; });
    const r = await look(); assert.ok(r.steps.length >= 5 && r.steps.every(c => c === "rgba(0, 0, 0, 0)"), r.steps.join(" ")); assert.deepEqual(r.gold, ["Work on this bill"]); assert.ok(r.key, "the key names your seat");
    await p.evaluate(() => { CHV = "SS"; }); await go(p, "Legislature"); assert.ok(!(await look()).key, "you do not sit in the State Senate"); assert.deepEqual(p.errs, []);
  } finally { await b.close(); game.server.close(); }
});

test("Laws never says a bill still needs a hearing it has had, and a story's answer is one card whose label costs no extra line", async () => {
  const game = start(path.resolve(__dirname, "../desktop-preview"), { testPort: 30973, desktop: true }); await game.listen(); const b = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    const p = await open(b, game, "office", 0, 1706, 919); await p.evaluate(() => { TTL = ""; TXT = "Give a tax credit of $200 to every veteran."; tab = "Draft"; render(); an(); intro(); G.mm = []; });
    const lead = async hn => { await p.evaluate(h => { const b = G.bills.find(x => x.sp && x.sp.id === 0); b.st = "committee"; b.hn = h; }, hn); await go(p, "Laws"); return p.locator("main.view .bst-law .bst-lead").first().textContent(); };
    assert.match(await lead(0), /has to hear it/); assert.match(await lead(1), /has held its hearing/);
    await p.evaluate(() => { for (let i = 0; i < 12 && !(G.sx.act || []).some(s => sxStatus(s).k === "decide"); i++) { G.mm = []; nq(1); } G.mm = []; QREP = null; }); await go(p, "Stories");
    await p.waitForFunction(() => [...document.querySelectorAll(".bst-story .opts>.chx>.chx-f")].some(e => e.dataset.done), null, { timeout: 20000 });
    const r = await p.evaluate(() => [...document.querySelectorAll(".bst-story .opts>.chx")].filter(c => !c.querySelector("button").disabled).map(c => { const a = getComputedStyle(c, "::after"), t = c.querySelector("button"), R = document.createRange(); R.selectNodeContents(t); return { pos: a.position, w: parseFloat(a.width), room: c.getBoundingClientRect().right - Math.max(...[...R.getClientRects()].map(q => q.right)) }; }));
    assert.ok(r.length >= 2, "answers to choose from"); for (const x of r) { assert.equal(x.pos, "absolute"); assert.ok(x.room >= 90, "the title keeps clear of its label: " + JSON.stringify(x)); } assert.deepEqual(p.errs, []);
  } finally { await b.close(); game.server.close(); }
});

test("Elections: once filing has closed the page does not say an office is open to you this year", async () => {
  const game = start(path.resolve(__dirname, "../desktop-preview"), { testPort: 30975, desktop: true }); await game.listen(); const b = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    const p = await open(b, game, "office", 0, 1138, 613); await p.evaluate(() => { setExec("gov", G.me, "defeated"); G.me.tm = 1; G.off = 1; syncSeat(); G.camp = null; G.run = "none"; G.mm = []; tab = "Office"; }); const head = async () => { await go(p, "Elections"); return p.evaluate(() => [filingOpen(), document.querySelector(".cdp-h").innerText]); };
    const a = await head(); assert.equal(a[0], true); assert.match(a[1], /open to you in 2028|Which office do you want in 2028/);
    await p.evaluate(() => { for (let i = 0; i < 8 && filingOpen(); i++) { if (G.en) enClose(); G.mm = []; tick(1); } G.mm = []; QREP = null; });
    const z = await head(); assert.equal(z[0], false); assert.match(z[1], /What a run takes/); assert.doesNotMatch(z[1], /open to you|do you want|deadline/); assert.deepEqual(p.errs, []);
  } finally { await b.close(); game.server.close(); }
});

test("one fact once: a campaign warning gives figures and no false deadline, an open story is not listed under itself, and a hopeless count says so", async () => {
  const game = start(path.resolve(__dirname, "../desktop-preview"), { testPort: 30977, desktop: true }); await game.listen(); const b = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    const p = await open(b, game, "office", 5, 1138, 613);
    const card = await p.evaluate(() => { const C = G.camp; const it = { id: 990001, k: "camp", sub: "behind", race: C.id, st: "open", due: G.n.q + 2, t: "You trail X: 46% to 51%", body: "Latest published poll: you 46%, X 51%.\nYou are behind.\n\nSince last quarter: your standing is down 2.0 points.", opts: [{ id: "hq", l: "Open campaign headquarters" }, { id: "later", l: "Not now" }] }; const d = document.createElement("div"); d.innerHTML = itemH(it); return d.textContent; });
    assert.doesNotMatch(card, /quarters left|Latest published poll/); assert.match(card, /Campaign fund/); assert.match(card, /in \d quarters?/); assert.match(card, /down 2\.0 points/);
    for (let i = 0; i < 12; i++) { if (await p.evaluate(() => (G.sx.st || []).filter(s => s.open && sxStatus(s).k === "decide").length >= 1)) break; await p.evaluate(() => { if (G.en) enClose(); G.mm = []; tick(1); G.mm = []; QREP = null; }); }
    await go(p, "Stories");
    const r = await p.evaluate(() => ({ on: [...document.querySelectorAll(".sty-row.on")].filter(e => e.offsetWidth).length, big: !!document.querySelector(".bst-story"), secs: [...document.querySelectorAll(".sty-sec")].filter(e => e.offsetWidth).map(e => [+e.querySelector("i").textContent, e.querySelectorAll(".sty-row:not(.on)").length]) }));
    assert.ok(r.big, "a story stands open"); assert.equal(r.on, 0); for (const [n, rows] of r.secs) assert.equal(n, rows, "the count is the rows under it");
    await untilVote(p); await go(p, "Legislature"); const c = await p.evaluate(() => { const e = document.querySelector(".lgx-count"); if (!e) return null; const n = [...e.querySelectorAll("b")].map(x => +x.textContent), q = e.querySelector("p"); return { n, t: q.textContent, cut: q.scrollWidth > q.clientWidth + 1 }; });
    assert.ok(c, "a count is on the page"); assert.equal(/would not pass it/.test(c.t), c.n[0] + c.n[1] < c.n[3] && c.n[1] > 0, JSON.stringify(c)); assert.equal(c.cut, false); assert.deepEqual(p.errs, []);
  } finally { await b.close(); game.server.close(); }
});

test("The Nation headline counts the colored dots below it, and the Chamber fits a page at 200% zoom", async () => {
  const game = start(path.resolve(__dirname, "../desktop-preview"), { testPort: 30979, desktop: true }); await game.listen(); const b = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    const p = await open(b, game, "office", 4, 640, 360);
    const bad = await p.evaluate(() => { const W = ["none", "one", "two", "three", "four", "five", "six"], out = []; let said = 0; tab = "Nation";
      for (const id of Object.keys(G.S)) { SSEL = id; const d = document.createElement("div"); d.innerHTML = cpNationH(); const h = d.querySelector("h3").textContent, n = c => d.querySelectorAll(".cpn-track .cpn-me." + c).length, all = d.querySelectorAll(".cpn-track").length, m = / does (better|worse) than the average state on (?:(\w+) of (\w+) measures|(every) measure)$/.exec(h);
        if (!m) { if (n("g") || n("b")) out.push(h); continue; } said++; const c = m[1] === "better" ? n("g") : n("b"), o = m[1] === "better" ? n("b") : n("g"); if (c < o || (m[4] ? c !== all : W[c] !== m[2] || W[all] !== m[3])) out.push([h, n("g"), n("n"), n("b")]); } return { out, said }; });
    assert.deepEqual(bad.out, []); assert.ok(bad.said > 40, "the headline says something in nearly every state");
    await go(p, "Legislature"); const wide = await p.evaluate(() => [...document.querySelectorAll("main.view .cir-mast *, main.view .lgx-swing, main.view .lgx-biz-row, main.view .lgx-biz-acts, main.view .lgx-biz-list")].filter(e => e.offsetWidth && getComputedStyle(e).display !== "inline" && !["SELECT", "BUTTON"].includes(e.tagName) && getComputedStyle(e).position !== "absolute" && (e.scrollWidth > e.clientWidth + 2 || e.getBoundingClientRect().right > innerWidth + 1)).map(e => e.className + " " + e.clientWidth + " " + e.scrollWidth));
    assert.deepEqual(wide, []); assert.deepEqual(p.errs, []);
  } finally { await b.close(); game.server.close(); }
});

test("Stories: a story picked far down the list, by mouse or keyboard, comes into view with the keyboard on its headline", async () => {
  const game = start(path.resolve(__dirname, "../desktop-preview"), { testPort: 30983, desktop: true }); await game.listen(); const b = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    for (const [w, h] of [[1706, 919], [1138, 613], [778, 745]]) {
      const p = await open(b, game, "office", 12, w, h); await go(p, "Stories");
      for (const how of ["mouse", "Enter"]) {
        await p.waitForFunction(() => { const L = [...document.querySelectorAll("[data-chx]")].filter(e => e.offsetParent); return L.every(e => e.dataset.done); }, null, { timeout: 20000 });
        const t = await p.evaluate(() => { const L = [...document.querySelectorAll(".sty-row:not(.on)")].filter(e => e.checkVisibility({ contentVisibilityAuto: false }) && !e.closest("details:not([open])")), r = L[L.length - 1], m = appMain(); if (!r) return null; r.scrollIntoView({ block: "center" }); r.focus({ preventScroll: true }); const q = r.getBoundingClientRect(), s = document.querySelector(".sty-pane h3").getBoundingClientRect(); return { id: r.dataset.file, x: q.left + q.width / 2, y: q.top + q.height / 2, off: s.bottom < m.getBoundingClientRect().top }; });
        assert.ok(t, "another story to pick"); if (h === 613) assert.ok(t.off, "the open story is out of sight before the pick");
        if (how === "mouse") await p.mouse.click(t.x, t.y); else await p.keyboard.press("Enter");
        await p.waitForFunction(id => { const c = document.querySelector(`.sty-pane [data-sid="${id}"]`), k = c && c.querySelector("h3"); return k && document.activeElement === k; }, t.id, { timeout: 8000 }); await p.waitForTimeout(500);
        const r = await p.evaluate(id => { const k = document.querySelector(`.sty-pane [data-sid="${id}"] h3`), q = k.getBoundingClientRect(), o = document.elementFromPoint(q.left + 20, q.top + q.height / 2); const bar = document.querySelector("header.top").getBoundingClientRect(); return { hit: !!o && k.contains(o), under: bar.top < 5 && q.top < bar.bottom - 1, focus: document.activeElement === k, gap: Math.max(0, ...[...document.querySelectorAll(".sty-sec")].filter(e => e.offsetWidth).map(e => { const L = [...e.children].filter(c => c.offsetHeight); return Math.round(e.getBoundingClientRect().bottom - L[L.length - 1].getBoundingClientRect().bottom); })) }; }, t.id);
        assert.deepEqual([r.hit, r.under, r.focus], [true, false, true], `${w}x${h} ${how}`); assert.ok(r.gap <= 24, "no empty space under a group: " + r.gap);
      }
      // the keyboard is given to the headline once: moved on to something else, it stays there
      const kept = await p.evaluate(async () => { const r = [...document.querySelectorAll(".sty-row:not(.on)")].find(e => e.checkVisibility({ contentVisibilityAuto: false }) && !e.closest("details:not([open])")), id = r.dataset.file; r.click(); const t0 = performance.now(); while (performance.now() - t0 < 6000) { const h = document.querySelector(`.sty-pane [data-sid="${id}"] h3`); if (h && document.activeElement === h) break; await new Promise(q => requestAnimationFrame(q)); } const b = document.querySelector(".sty-row:not(.on)"); b.focus({ preventScroll: true }); for (let i = 0; i < 15; i++) await new Promise(q => requestAnimationFrame(q)); return document.activeElement === b || document.activeElement.className; });
      assert.equal(kept, true, `${w}x${h}: the keyboard stays where it was moved`);
      assert.deepEqual(p.errs, []); await p.close();
    }
  } finally { await b.close(); game.server.close(); }
});

test("Elections: a long verdict and its opened small print stay clear of the race calendar", async () => {
  const game = start(path.resolve(__dirname, "../desktop-preview"), { testPort: 30985, desktop: true }); await game.listen(); const b = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    const p = await b.newPage({ viewport: { width: 1706, height: 919 } }); await p.goto(game.origin + "/"); await p.waitForFunction(() => typeof newGame === "function" && typeof MN !== "undefined"); await p.waitForTimeout(400);
    await p.evaluate(() => { MN.on = 0; startFresh(); newGame({ st: "OH", pt: "D", sd: 12, ix: -40, se: "comp", nm: "Dana Reyes", age: 50, bg: "teacher", pri: ["edu", "hlt"], start: "office" }); G.intro = 0; for (let i = 0; i < 6; i++) { if (G.en) enClose(); G.mm = []; tick(1); } G.mm = []; QREP = null; });
    for (const [w, h] of [[1706, 919], [1500, 900], [1440, 900]]) {
      await p.setViewportSize({ width: w, height: h }); await go(p, "Elections");
      for (const open of [false, true]) { const r = await p.evaluate(async o => { const m = document.querySelector(".vs-mid"), d = m.querySelector(".vs-sure"); d.open = o; await new Promise(r => setTimeout(r, 200)); return [m.querySelector(".vs-verdict").textContent, Math.round(document.querySelector(".rk-phase").getBoundingClientRect().top - Math.max(...[...m.children].filter(e => e.offsetHeight).map(e => e.getBoundingClientRect().bottom)))]; }, open);
        assert.ok(r[0].length > 30, "a long verdict: " + r[0]); assert.ok(r[1] >= 8, `${w} ${open ? "open" : "closed"}: ${r[1]} px`); }
    }
  } finally { await b.close(); game.server.close(); }
});

