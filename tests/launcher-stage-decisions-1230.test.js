// playwright launcher tests. Keep each group within the browser runner timeout.
const {test,assert,path,chromium,start,open,untilVote,go}=require("./launcher-stage-support.js");
test("one fact once: the Chamber's count, a story's deadline in Office, a race whose filing has closed, and how a nominee judges", async () => {
  const game = start(path.resolve(__dirname, "../desktop-preview"), { testPort: 30987, desktop: true }); await game.listen(); const b = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    const p = await open(b, game, "office", 1, 1138, 613);
    // the first quarter, in the first term too (this career may lose its seat), with a bill up for a vote here and a story waiting in Office
    for (let i = 0; i < 16; i++) { await go(p, "Legislature"); if (await p.evaluate(() => !!document.querySelector(".lgx-count") && !!document.querySelector(".lgx-biz-row.shown") && dkQueue(officeWork()).some(x => x.k[0] === "s"))) break; await p.evaluate(() => { if (G.en) enClose(); G.mm = []; tick(1); G.mm = []; QREP = null; }); }
    const c = await p.evaluate(() => { const bill = document.querySelector(".lgx-biz-row.shown"), L = document.querySelector(".lgx-count"), row = [...L.querySelectorAll("span")].map(e => Math.round(e.getBoundingClientRect().bottom)), yea = L.querySelector(".y b").textContent;
      return { yea, seats: document.querySelector(".lgx-plan .hc").textContent, n: members(pch()).length, card: bill && bill.querySelector(".lgx-biz-proj").textContent, rows: new Set(row).size, wide: document.documentElement.scrollWidth <= innerWidth }; });
    assert.equal(+c.seats, c.n, "the well of the chamber counts seats"); assert.ok(c.card !== null, "a bill is shown on the seats"); assert.equal(c.card.trim(), "", "its card does not repeat the count"); assert.equal(c.rows, 1, "the four figures stand on one line"); assert.ok(c.wide);
    await go(p, "Office");
    const list = await p.evaluate(() => dkQueue(officeWork()).filter(x => x.k[0] === "s").map(x => [x.due, sxStatus(G.sx.st.find(s => "s" + s.id === x.k)).left]));
    assert.ok(list.length, "a story waits in Office"); for (const [due, left] of list) assert.equal(due, left <= 0 ? "this quarter" : left === 1 ? "by next quarter" : left + " quarters");
    const q = await open(b, game, "office", 6, 1706, 919); await q.evaluate(() => { setExec("gov", G.me, "defeated"); G.me.tm = 1; G.off = 1; syncSeat(); G.camp = null; G.run = "none"; for (let i = 0; i < 8 && filingOpen(); i++) { if (G.en) enClose(); G.mm = []; tick(1); } G.mm = []; QREP = null; }); await go(q, "Elections");
    const r = await q.evaluate(() => { const e = document.querySelector(".cp-road"); return [filingOpen(), e.querySelectorAll("td .cp-past").length, e.querySelectorAll("td .cp-wait").length, e.innerText]; });
    assert.equal(r[0], false); assert.ok(r[1] > 0, "a closed race has its own mark"); assert.equal(r[3].match(/Filing for 2028 has closed/g).length, 1); assert.equal(/Cannot run yet/.test(r[3]), r[2] > 0, "the key lists only marks on the chart");
    const h = await q.evaluate(() => { const m = [{ me: "text" }, { me: "def" }].map((x, i) => Object.assign({}, members("SS")[i], { me: x.me, ph: 0, int: .9 })); const d = document.createElement("div"); d.innerHTML = nomineesH({ id: 1, t: "x" }, { l: "S", cands: m }); return d.innerText || d.textContent; });
    assert.match(h, /exact words of a law/); assert.match(h, /choices to lawmakers/); assert.deepEqual([...p.errs, ...q.errs], []);
  } finally { await b.close(); game.server.close(); }
});

test("Elections: with five plans every Choose button is in the first view of a wide window", async () => {
  const game = start(path.resolve(__dirname, "../desktop-preview"), { testPort: 30989, desktop: true }); await game.listen(); const b = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    const p = await open(b, game, "office", 4, 1706, 919); await go(p, "Elections");
    const r = await p.evaluate(() => { const bar = document.querySelector("#bar").getBoundingClientRect().top, B = [...document.querySelectorAll(".camp-plan>button")].slice(0, 5).map(e => e.getBoundingClientRect()); return { n: document.querySelector(".career-tasks").dataset.n, bar, low: Math.max(...B.map(q => q.bottom)), high: Math.min(...B.map(q => q.bottom)), wide: [...document.querySelectorAll(".camp-plan")].slice(0, 5).every(e => e.scrollWidth <= e.clientWidth + 1) }; });
    assert.equal(r.n, "5"); assert.ok(r.low <= r.bar, `${r.low} below the bar at ${r.bar}`); assert.ok(r.low - r.high < 2, "the buttons stand on one line"); assert.ok(r.wide);
    // where one row would run under the bottom bar, the first three plans stay in full view
    for (const [w, h] of [[1600, 900], [1600, 918], [1920, 1080]]) { await p.setViewportSize({ width: w, height: h }); await go(p, "Elections"); const s = await p.evaluate(() => [Math.max(...[...document.querySelectorAll(".camp-plan>button")].slice(0, 3).map(e => e.getBoundingClientRect().bottom)), document.querySelector("#bar").getBoundingClientRect().top]); assert.ok(s[0] <= s[1], `${w}x${h}: ${s}`); }
    const say = await p.evaluate(() => { for (let i = 0; i < 8 && filingOpen(); i++) { if (G.en) enClose(); G.mm = []; tick(1); } G.mm = []; G.camp = null; G.run = "none"; return rkNext(); }); assert.match(say, /Filing for 2028 has closed\.<\/h2>/); assert.doesNotMatch(say, /Until then/); assert.deepEqual(p.errs, []);
  } finally { await b.close(); game.server.close(); }
});

test("People: a long bill title in the headline does not push the list of colleagues out of the window", async () => {
  const game = start(path.resolve(__dirname, "../desktop-preview"), { testPort: 30991, desktop: true }); await game.listen(); const b = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    const p = await open(b, game, "office", 12, 1440, 900);
    // Give the first colleague a vote memory for a real bill. The career may have no such vote yet.
    await go(p, "People");
    await p.evaluate(() => {
      const m = who(STGT[0].id), bill = [...G.bills, ...(G.done || [])].find(b => b.t && b.t.length < 60);
      m.rel = 100;
      m.mem = [{ q: G.n.q, w: 2, t: "voted for your " + bill.t }];
      STGP = m.id;
    });
    const at = async t => { await go(p, "People"); await p.evaluate(t => { const old = /“([^”]+)”/.exec(document.querySelector(".bst h2").textContent)[1]; for (const y of [...G.bills, ...(G.done || [])]) if (y.t === old) y.t = t; for (const c of CHALL) for (const m of members(c)) for (const e of m.mem || []) if (e.t) e.t = e.t.replace(old, t); }, t); await go(p, "People"); return p.evaluate(() => { const h = document.querySelector(".bst h2"); return { t: h.textContent, h: Math.round(h.getBoundingClientRect().height), bst: Math.round(document.querySelector(".bst").getBoundingClientRect().height) }; }); };
    const a = await at("Health Act"), z = await at("Schools Investment Act of Ohio");
    assert.match(a.t, /Health Act/); assert.match(z.t, /Schools Investment Act of Ohio/); assert.ok(z.t.length > 45, z.t); assert.equal(z.h, a.h); assert.equal(z.bst, a.bst); assert.deepEqual(p.errs, []);
  } finally { await b.close(); game.server.close(); }
});

test("Stories: an answer that has to be read again keeps the height it had, so the rows below do not move", async () => {
  const game = start(path.resolve(__dirname, "../desktop-preview"), { testPort: 30993, desktop: true }); await game.listen(); const b = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    const p = await open(b, game, "office", 5, 1440, 900);
    for (let i = 0; i < 16 && !await p.evaluate(() => sxOpen().some(s => sxStatus(s).k === "decide")); i++) await p.evaluate(() => { if (G.en) enClose(); G.mm = []; tick(1); G.mm = []; QREP = null; });
    await p.evaluate(() => { sxOpenFile(sxOpen().find(s => sxStatus(s).k === "decide").id); }); await go(p, "Stories");
    await p.waitForFunction(() => { const L = [...document.querySelectorAll(".dec [data-chx]")].filter(e => e.offsetParent); return L.length > 1 && L.every(e => e.dataset.done); }, null, { timeout: 20000 });
    const r = await p.evaluate(() => { clearTimeout(CXT); CXT = 1; const step = chxFirst; chxFirst = () => {}; CXC.clear(); render(); chxFirst = step; return new Promise(d => setTimeout(() => d([...document.querySelectorAll(".dec .chx>.chx-r")].filter(e => e.offsetParent && e.style.minHeight).map(e => [e.style.minHeight, getComputedStyle(e).minHeight])), 100)); });
    assert.ok(r.length > 1, "answers being read again"); for (const [want, got] of r) assert.equal(got, want); assert.deepEqual(p.errs, []);
  } finally { await b.close(); game.server.close(); }
});

test("a settled story leads with what happened, and dates, names and the player's own election are said plainly", async () => {
  const game = start(path.resolve(__dirname, "../desktop-preview"), { testPort: 30995, desktop: true }); await game.listen(); const b = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    const p = await open(b, game, "office", 12, 1138, 613);
    // one story of the player's own, closed by events: nothing to answer
    await p.evaluate(() => { for (const s of G.sx.st) s.open = 0; const s = sxMake("site", G.home, {}, { bid: 0 }, "Heritage Systems needs a site and is comparing Ohio and Nevada."); s.t = "Heritage Systems shops a 2,200-job plant"; s.open = 1; s.log = [{ q: G.n.q - 3, t: "Heritage Systems shortlists Ohio, Nevada." }, { q: G.n.q - 1, t: "Heritage Systems chooses Nevada." }]; globalThis.SID = s.id; });
    const quiet = await p.evaluate(() => sxStatus(G.sx.st.find(s => s.id === SID)).a == null); assert.ok(quiet, "the story asks nothing");
    await go(p, "Stories");
    const r = await p.evaluate(() => { const d = document.querySelector(".sty-desk"), bar = document.querySelector("#bar").getBoundingClientRect().top; return { h: document.querySelector(".bst-story h3").textContent, steps: [...document.querySelectorAll(".sty-steps li")].map(e => e.textContent), top: document.querySelector(".ch67-counts").textContent, desk: d && d.textContent, in: d && d.getBoundingClientRect().bottom <= bar - 10, n: officeWork().total }; });
    assert.equal(r.h, "Heritage Systems chooses Nevada"); assert.equal(r.steps.length, 1, "the headline is not listed again"); assert.match(r.steps[0], /^Q\d \d{4}Heritage Systems shortlists/); assert.match(r.top, /Nothing here needs an answer/); assert.ok(r.n > 0); assert.match(r.desk, r.n === 1 ? /the decision/ : new RegExp(`the ${r.n} decisions`)); assert.ok(r.in, "the button is in view");
    await p.click(".sty-desk"); assert.equal(await p.evaluate(() => tab), "Office");
    assert.doesNotMatch(await p.evaluate(() => document.querySelector("main").innerText), /So far:/);
    // the page of colleagues opens on somebody with a painting when one is as warm as the warmest, and never on a colder one for the picture's sake
    const face = await p.evaluate(() => { const M = [[9, 1], [7, 2], [1, 3]].map(([rel, id]) => ({ id: 900000 + id, nm: "Test Person" + id, rel, mem: [{ t: "x", q: 1 }], p: "D" })), was = pfPick, own = G.me.pos; const run = has => { pfPick = m => has.includes(m.id) ? { id: 1 } : null; const h = String(peopleCoalitionH).match(/best=(dealt\.find\([\s\S]*?\|\|dealt\[0\])/)[1]; return Function("dealt", "drawn", "return " + h)(M, m => !!pfPick(m)).id - 900000; }; try { return [run([900002, 900003]), run([900003]), run([])]; } finally { pfPick = was; } }); assert.deepEqual(face, [2, 1, 1]);
    // a bill left alone: Stories says what the desk says
    const pv = await p.evaluate(() => { const b = { id: 880001, st: "exec", lvl: "S", t: "Water Act" }; G.bills.push(b); const s = G.sx.st[0], k = s.k, d = s.d; s.k = "pvs"; s.d = { bid: b.id }; try { return [chxFillH(`s:${s.id}:~`, { sure: [], may: [] }, ""), unsgLine(b)]; } finally { s.k = k; s.d = d; G.bills.pop(); } }); assert.match(pv[0], /If you give no answer:<\/b> it /); assert.ok(pv[1].endsWith(pv[0].replace(/<[^>]+>/g, "").replace("If you give no answer: ", "")), pv.join(" | "));
    // names, vote titles, the debate and the bottom bar
    const s = await p.evaluate(() => { const y = NEXTY(), C = { yr: y, k: "x", ph: "gen", id: 1, log: [], nom: {} }; return { nm: [cpShort({ nm: "Celeste Iverson" }), cpShort({ nm: "Ana de la Cruz" }), cpShort({ nm: "Cher" })], vote: [voteT("Close vote next quarter: Water Bond Act"), voteT("Floor vote next quarter: Water Bond Act"), voteT("Anything else")], pvs: (() => { const s = { open: 1, k: "pvs", due: G.n.q + 1, act: [] }, was = sxLiveAsk; sxLiveAsk = () => ({ opts: [] }); try { return [sxStatus(s).left, sxStatus({ ...s, k: "con" }).left]; } finally { sxLiveAsk = was; } })() }; });
    assert.deepEqual(s.nm, ["C. Iverson", "A. Cruz", "Cher"]); assert.deepEqual(s.vote, ["Close vote on “Water Bond Act”", "Floor vote on “Water Bond Act”", "Anything else"]); assert.deepEqual(s.pvs, [0, 1], "a bill on the desk is decided this quarter, other stories keep their date");
    // the approval line is on screen in a short window
    await go(p, "History"); const h = await p.evaluate(() => [Math.max(...[...document.querySelectorAll(".cpr-pt")].map(e => e.getBoundingClientRect().bottom)), document.querySelector("#bar").getBoundingClientRect().top, [...document.querySelectorAll(".cpr-mk")].every((e, i, L) => L.every(f => { if (f === e) return true; const T = x => [...x.querySelectorAll("b,.cpr-t")].map(z => z.getBoundingClientRect()); return !T(e).some(a => T(f).some(c => a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1)); }))]);
    assert.ok(h[0] < h[1], `the line ends at ${h[0]}, bar at ${h[1]}`); assert.ok(h[2], "no two milestones write over each other");
    // the race: plans before the calendar in a short window, and room under the buttons in a wide one
    // the member's own seat is on the ballot this year, whatever quarter that is in this career
    const q = await open(b, game, "office", 1, 1138, 613); await q.evaluate(() => { for (let i = 0; i < 16 && !(G.off >= 0 && G.camp && !G.camp.dead && inRace(G.camp) && G.camp.yr === NEXTY() && G.n.q % 4 < 2); i++) { if (G.en) enClose(); G.mm = []; tick(1); } G.mm = []; QREP = null; }); await go(q, "Elections");
    const e = await q.evaluate(() => [document.querySelector(".camp-plan .cp-fig").getBoundingClientRect().bottom, document.querySelector("#bar").getBoundingClientRect().top]); assert.ok(e[0] < e[1], `the first plan's gain is in view: ${e}`);
    const btn = await q.evaluate(() => Math.max(...[...document.querySelectorAll(".camp-plan>button")].slice(0, 3).map(z => z.getBoundingClientRect().bottom))); assert.ok(btn <= e[1], `the first plans can be chosen without scrolling: ${btn}`);
    await q.setViewportSize({ width: 1706, height: 919 }); await go(q, "Elections"); const w = await q.evaluate(() => [document.querySelector(".career-tasks").dataset.n, Math.max(...[...document.querySelectorAll(".camp-plan>button")].slice(0, 3).map(e => e.getBoundingClientRect().bottom)), document.querySelector("#bar").getBoundingClientRect().top]); assert.ok(w[0] < 5 && w[1] <= w[2] - 12, `room for a line that wraps: ${w}`);
    const bar = await q.evaluate(() => { for (let i = 0; i < 6 && !(calendar()[0] && calendar()[0].k === "elect"); i++) { if (G.en) enClose(); G.mm = []; tick(1); } G.mm = []; render(); return [!!(G.camp && inRace(G.camp)), document.querySelector("#bar .nx").textContent]; });
    assert.ok(bar[0], "still on the ballot"); assert.match(bar[1], /^Next: Your election · Q4 20\d\d/); assert.deepEqual([...p.errs, ...q.errs], []);
  } finally { await b.close(); game.server.close(); }
});

test("the plan buttons and a long story's button are in the first view", async () => {
  const game = start(path.resolve(__dirname, "../desktop-preview"), { testPort: 30997, desktop: true }); await game.listen(); const b = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    const p = await open(b, game, "office", 1, 1440, 900);
    await p.evaluate(() => { for (let i = 0; i < 16 && !(G.off >= 0 && G.camp && !G.camp.dead && inRace(G.camp) && G.camp.yr === NEXTY() && G.n.q % 4 < 2); i++) { if (G.en) enClose(); G.mm = []; tick(1); } G.mm = []; QREP = null; }); await go(p, "Elections");
    const e = await p.evaluate(() => { const R = z => z.getBoundingClientRect(), L = [...document.querySelectorAll(".career-tasks>.camp-plan")]; return { n: L.length, low: Math.max(...L.map(c => R(c.querySelector(":scope>button")).bottom)), bar: R(document.querySelector("#bar")).top, over: L.filter(c => { const a = c.querySelector(".cp-art"); if (!a) return true; const box=R(a); return [...c.querySelectorAll("b,small")].some(el=>{const range=document.createRange(); range.selectNodeContents(el); return [...range.getClientRects()].some(t=>t.width && t.height && box.right>t.left && box.left<t.right && box.top<t.bottom && box.bottom>t.top);}); }).length, out: L.filter(c => { const o = R(c); return [...c.querySelectorAll(".cp-dn,button")].some(x => R(x).left < o.left || R(x).right > o.right); }).length }; });
    assert.ok(e.n >= 3); assert.ok(e.low <= e.bar - 10, `the lowest button ends at ${e.low}, bar at ${e.bar}`); assert.equal(e.over, 0, "no picture covers words"); assert.equal(e.out, 0, "nothing leaves its card");
    // a story with long steps, in a small window
    await p.setViewportSize({ width: 1138, height: 613 });
    await p.evaluate(() => { for (const s of G.sx.st) s.open = 0; const s = sxMake("con", G.home, {}, { bid: 0 }, "A review of the state highway office finds that three contracts went to one company without the bids the law asks for."); s.t = "Highway contracts under review after an audit"; s.open = 1; s.log = [{ q: G.n.q - 3, t: "The state auditor asks the highway office for the records of three road contracts signed last year." }, { q: G.n.q - 2, t: "The highway office hands over the records of two contracts and says that the third file is missing." }, { q: G.n.q - 1, t: "The auditor reports that the third contract went to a company whose owner once ran the office." }]; });
    await go(p, "Stories");
    const r = await p.evaluate(() => { const d = document.querySelector(".sty-desk"); return [!!d, d && d.getBoundingClientRect().bottom, document.querySelector("#bar").getBoundingClientRect().top, document.querySelectorAll(".sty-steps li").length, parseFloat(getComputedStyle(document.querySelector(".sty-steps li")).fontSize)]; });
    assert.ok(r[0] && r[3] > 1, `a story with steps and the button: ${r}`); assert.ok(r[1] <= r[2] - 10, `the button is in view: ${r}`); assert.ok(r[4] >= 16, "the words stay large"); assert.deepEqual(p.errs, []);
    // a primary: the line about November stands clear of the race's dates, and the plans stay in view
    for (const [w, h] of [[1706, 919], [1440, 900]]) {
      const q = await open(b, game, "office", 0, w, h); await require("../tools/qa/screens/lib.js").career(q, "governor");
      const met = await q.evaluate(() => { tab = "Elections"; for (let i = 0; i < 12; i++) { if (G.en) enClose(); G.mm = []; QREP = null; render(); if (document.querySelector(".vs-cond") && document.querySelectorAll(".career-tasks>.camp-plan>button").length) return true; tick(1); } return false; }); assert.ok(met, "a contested primary"); await go(q, "Elections");
      const c = await q.evaluate(() => { const R = z => document.querySelector(z).getBoundingClientRect(); return { cond: R(".vs-cond").top, track: R(".rk-phase .rk-track").bottom, head: R(".rk-phase h2").bottom, sure: R(".vs-sure").bottom, top: R(".rk-phase .rk-track").top, end: R(".vs-cond").bottom, brief: R(".camp-brief").top, btn: Math.max(...[...document.querySelectorAll(".career-tasks>.camp-plan>button")].map(e => e.getBoundingClientRect().bottom)), bar: R("#bar").top }; });
      assert.ok(c.track <= c.cond && c.head <= c.cond && c.sure <= c.top && c.end <= c.brief, `no words over words at ${w}: ${JSON.stringify(c)}`); assert.ok(c.btn <= c.bar - 10, `plans in view at ${w}: ${JSON.stringify(c)}`); await q.close();
    }
    // "bills or allies may use your time better" leads to both
    const u = await open(b, game, "office", 1, 1440, 900); await u.evaluate(() => { document.body.insertAdjacentHTML("beforeend", `<div id="cpw">${cpWays("You are well ahead here, so any plan is safe, and bills or allies may use your time better.")}</div>`); });
    assert.equal(await u.evaluate(() => document.querySelector("#cpw").textContent), "You are well ahead here, so any plan is safe, and bills or allies may use your time better.");
    for (const [i, t] of [[0, "Draft"], [1, "People"]]) assert.equal(await u.evaluate(i => { tab = "Elections"; document.querySelectorAll("#cpw .cp-way")[i].click(); return tab; }, i), t);
    assert.equal(await u.evaluate(() => { const o = G.off; G.off = -1; try { return cpWays("bills or allies may use"); } finally { G.off = o; } }), "bills or allies may use", "out of office there is no bill to write"); await u.close();
    // out of office: the opening is said once
    const z = await open(b, game, "office", 0, 1440, 900), lib = require("../tools/qa/screens/lib.js"); await lib.career(z, "president"); await lib.adv(z, 10);
    const twice = await z.evaluate(() => { const s = G.sx.st.find(x => x.open && x.k === "out"), a = s && sxStatus(s).a; return !!a && sxDecisionBody(s, a).includes(stgLead(s.why, 2)[0]); }); assert.ok(twice, "the question opens with the same words as the story"); await go(z, "Stories");
    const said = await z.evaluate(() => { const c = document.querySelector(".ch67-card"), w = stgLead(G.sx.st.find(x => x.open && x.k === "out").why, 2)[0]; return c.innerText.split(w).length - 1; }); assert.equal(said, 1); await z.close();
  } finally { await b.close(); game.server.close(); }
});

test("small windows: the President's race says who leads, People's three answers are whole, and Office shows what a choice does", async () => {
  const game = start(path.resolve(__dirname, "../desktop-preview"), { testPort: 30999, desktop: true }), lib = require("../tools/qa/screens/lib.js"); await game.listen(); const b = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    const p = await open(b, game, "office", 0, 1138, 613); await lib.career(p, "president"); await lib.adv(p, 5);
    await p.evaluate(() => { G.mm=[]; msg=""; });
    await go(p, "Office");
    await p.waitForFunction(() => document.querySelectorAll(".office-ask .opts>.chx .chx-f").length === 6);
    const area = await p.evaluate(() => {
      const bar = document.querySelector("#bar").getBoundingClientRect().top;
      return [...document.querySelectorAll(".office-ask .opts>.chx")].map(el => {
        const b=el.querySelector("button").getBoundingClientRect(), f=el.querySelector(".chx-f").getBoundingClientRect();
        return b.height>0 && f.height>0 && b.bottom<=f.top+1 && f.bottom<=bar-10;
      });
    });
    assert.deepEqual(area, Array(6).fill(true), "all six buttons and effects clear the bar");
    const summary=p.locator(".office-ask .desk-context summary");
    await summary.focus();
    for(const open of [true,false]){
      await p.keyboard.press("Enter");
      assert.equal(await summary.evaluate(e=>e.parentElement.open),open);
    }
    const R = () => { const z = q => document.querySelector(q).getBoundingClientRect(); return { say: document.querySelector(".pc-ev .pc-arc strong").textContent, need: document.querySelector(".pc-ev .pc-arc small").textContent, ev: presPoll(G.camp).ev, all: [...document.querySelectorAll(".pc-ev .pc-person strong")].map(e => +e.textContent), arc: z(".pc-ev .pc-arc svg").bottom, top: z(".pc-ev .pc-arc strong").top, btn: Math.max(...[...document.querySelectorAll(".career-tasks>.camp-plan>button")].slice(0, 3).map(e => e.getBoundingClientRect().bottom)), bar: z("#bar").top }; };
    for (const [w, h] of [[1138, 613], [1440, 900], [1706, 919]]) {
      await p.setViewportSize({ width: w, height: h }); await go(p, "Elections"); const r = await p.evaluate(R), gap = r.all[0] - r.all[1];
      assert.equal(r.all[0], r.ev); assert.equal(r.say, gap ? `You ${gap > 0 ? "lead" : "trail"} by ${Math.abs(gap)} electoral vote${Math.abs(gap) === 1 ? "" : "s"}` : "A tie today"); assert.equal(r.need, r.ev < 270 ? `270 needed to win; you are ${270 - r.ev} short` : "270 needed to win");
      assert.ok(r.arc <= r.top + 1, `the headline stands under the dots at ${w}`); assert.ok(r.btn <= r.bar - 10, `plans in view at ${w}: ${r.btn} of ${r.bar}`);
    }
    // the cabinet, a speech and an order each have a picture of their own, and none of them is the chamber's
    const art = await p.evaluate(() => [["Your cabinet", "Fill your cabinet: 7 posts are empty"], ["Executive", "The annual address"], ["Optional", "Orders you may sign"], ["Signature issue", "What will you be known for?"]].map(([tag, t]) => [stgDeskKind({ tag, t }), paArt(stgDeskKind({ tag, t }))])); assert.deepEqual(art.map(x => x[0]), ["table", "podium", "order", "organizer"]); assert.ok(art.every(x => x[1].length > 400));
    // what holds back water is not drawn as a bridge
    const wet = await p.evaluate(() => ["The Eastside Levee is failing inspection", "The Oak Creek Dam is failing inspection", "The Route 9 Bridge is failing inspection"].map(t => stgArtOf(t))); assert.deepEqual(wet, ["levee", "dam", "bridge"]);
    for (const nm of ["Eastside Levee", "Oak Creek Dam"]) { await p.evaluate(nm => { for (const s of G.sx.st) s.open = 0; const s = sxMake("inf", G.home, {}, { nm, cost: 90, fix: 0, fail: 0 }, nm + " protects homes."); s.t = STY.inf.title(s); s.open = 1; }, nm); await go(p, "Stories"); const has = await p.evaluate(k => { const h = document.querySelector(".ch67-card").innerHTML; return ["dam", "levee", "bridge"].filter(z => { const d = document.createElement("div"); d.innerHTML = paArt(z); return h.includes(d.querySelector("svg").innerHTML); }); }); assert.deepEqual(has, [/Dam/.test(nm) ? "dam" : "levee"]); }
    // the adviser's poster gives the post held now, the same as the quotes beside it
    const post = await p.evaluate(() => { const n = pnsNow(), v = vpOf(), sp = who(G.ld.SH.lead); return [n ? sxPost(n) : "National Security Adviser", v ? sxPost(v) : "Vice President", sxPost(sp), sxPost(G.me)]; }); assert.equal(post[0], "National Security Adviser"); assert.equal(post[1], "Vice President"); assert.equal(post[3], ""); if (post[2]) assert.match(post[2], /^Speaker of the State House$/);
    const q = await open(b, game, "office", 0, 1138, 613); await lib.career(q, "legislator"); await lib.adv(q, 10);
    await go(q, "People"); const c = await q.evaluate(() => { const B = [...document.querySelectorAll(".bst-people .bst-c>button")]; return { n: B.length, low: Math.max(...B.map(e => e.getBoundingClientRect().bottom)), tops: new Set(B.map(e => Math.round(e.querySelector("b").getBoundingClientRect().top))).size, bar: document.querySelector("#bar").getBoundingClientRect().top }; });
    assert.equal(c.n, 3); assert.ok(c.low <= c.bar - 10, `${c.low} of ${c.bar}`); assert.equal(c.tops, 1, "the three titles stand on one line");
    await go(q, "Office"); const o = await q.evaluate(() => { const H = document.querySelector(".dk-hero"), W = [...H.querySelectorAll("h2,dd,dt")].map(e => e.getBoundingClientRect()), h = H.getBoundingClientRect(); return { h: h.height, out: W.some(r => r.height && (r.top < h.top - 4 || r.bottom > h.bottom + 4)), read: document.querySelector(".dk-read").getBoundingClientRect().top }; });
    assert.ok(o.h <= 50 && !o.out && o.read <= 145, JSON.stringify(o));
    const nom = await p.evaluate(async () => { G.inbox.length = 0; tab = "Office"; render(); await new Promise(r => setTimeout(r, 600)); const L = [...document.querySelectorAll(".office-choice small.m")]; return L.map(e => { const y = [...e.querySelectorAll(".oc-w,.oc-good,.oc-bad")].map(x => Math.round(x.getBoundingClientRect().top)); return [y.length, y[1] < y[2]]; }); });
    const pill = await p.evaluate(() => { const f = document.querySelector(".office-head-figs"); if (!f) return true; const r = f.getBoundingClientRect(); return [...f.querySelectorAll("dt,dd")].every(e => { const g = document.createRange(); g.selectNodeContents(e); const x = g.getBoundingClientRect(); return x.left >= r.left - 1 && x.right <= r.right + 1; }); }); assert.ok(pill, "the figure in the head stays inside its box");
    for (const [n, two] of nom) assert.ok(n >= 4 && two, "job and years first, then what they are like: " + nom);
    // what sets three causes apart is where the state stands, counted from the model
    const g = await q.evaluate(() => Object.keys(SIGK).map(k => {
      const v = sigVal(k), others = Object.keys(G.S).filter(z => z !== G.home).map(z => SIGK[k].g(G.S[z])).filter(Number.isFinite);
      return [k, sigStand(k), others.filter(x => x < v).length, others.length];
    }));
    for (const [k,t,n,total] of g) {
      const goal = {hou:"Bring housing costs down", cri:"Reduce violent crime", job:"Lower unemployment"}[k];
      const comparison = {hou:"higher housing costs", cri:"more violent crime", job:"higher unemployment"}[k];
      const rank = n >= total/2 ? "Ohio has "+comparison+" than "+n+" of the other "+total+" states." :
        n > 1 ? "Only "+n+" other states do better than Ohio." : n === 1 ? "Only 1 other state does better than Ohio." : "No other state does better than Ohio.";
      assert.equal(t,rank+" "+goal+" and pass a law on it within two years.");
    }
    assert.equal(new Set(g.map(x => x[1])).size, g.length);
    // stories with several open questions add up to the badge
    await go(q, "Stories"); const s = await q.evaluate(() => { return [document.querySelector(".ch67-counts").textContent, officeWork().total, sxOpen().filter(x => x.sc === G.home && sxStatus(x).k === "decide").length]; });
    if (s[2]) assert.equal((s[0].replace(/\d+ more stor.*/, "").match(/\d+/g) || []).reduce((a, x) => a + +x, 0) + 1, Math.max(s[1], s[2]), s.join(" | "));
    assert.deepEqual([...p.errs, ...q.errs], []);
  } finally { await b.close(); game.server.close(); }
});

// each kind of matter has its own picture, and a nominee's facts stand on two lines"

test("Office before the first bill: a file to read can be read on the cream card, and what happened lately has the whole side column", async () => {
  const game = start(path.resolve(__dirname, "../desktop-preview"), { testPort: 31001, desktop: true }); await game.listen(); const b = await chromium.launch({ args: ["--disable-gpu"] });
  try {
    const p = await open(b, game, "office", 0, 1440, 900);
    await p.evaluate(() => { for (const s of G.sx.st) s.open = 0; const s = sxMake("pcl", G.home, {}, { bid: 0 }, "A treaty ally asks for help."); s.t = "An ally asks for help"; s.open = 1; s.log = [{ q: G.n.q, t: "The ally sent a second letter." }]; G.inbox.length = 0; G.inbox.push(...["Andre Shaw is building a following", "Vacant seat: the seat of Alex Gomez"].map((t, i) => ({ id: 99000 + i, k: "note", st: "done", q: G.n.q, end: G.n.q, t, res: "You are the choice. You take the oath next quarter." }))); });
    for (const [w, h] of [[1440, 900], [1706, 919], [1138, 613]]) {
      await p.setViewportSize({ width: w, height: h }); await go(p, "Office");
      const r = await p.evaluate(() => { const L = s => { const c = s.match(/[\d.]+/g).slice(0, 3).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; }, cream = L("rgb(240,230,212)"), row = document.querySelector(".dk-first .dk-row"), side = document.querySelector(".dk-list"), H = [...side.querySelectorAll(".dk-ahead,.office-recent")].filter(e => e.getClientRects().length).map(e => e.getBoundingClientRect().width); return { n: row ? row.querySelectorAll(".dk-tag,b,em").length : 0, con: row ? [...row.querySelectorAll(".dk-tag,b,em")].map(e => { const a = L(getComputedStyle(e).color); return (Math.max(a, cream) + .05) / (Math.min(a, cream) + .05); }) : [], lists: H, side: side.clientWidth }; });
      assert.equal(r.n, 3); assert.ok(Math.min(...r.con) >= 4.5, `${w}: ${r.con}`); assert.equal(r.lists.length, 2, JSON.stringify(r)); assert.ok(r.lists.every(x => x >= r.side - 60), `${w}: ${JSON.stringify(r)}`);
    }
    assert.deepEqual(p.errs, []);
  } finally { await b.close(); game.server.close(); }
});

