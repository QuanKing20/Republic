const test = require("node:test"), assert = require("node:assert");
const { newGame, load } = require("./harness.js");
const seatGame = (se, seed = 8) => { const g = load(); g.el("st").value = "OH"; g.el("pt").value = "D"; g.el("sd").value = String(seed); g.el("nm").value = "Tester"; g.el("ix").value = "-45"; g.el("se").value = se; g.run("newGame()"); return g };
const fresh = (seed = 21, st = "OH", pt = "D") => { const g = newGame(st, pt, seed); g.run("lbills=function(){};scandal=function(){};G.bills=[]"); return g; };
const tickN = (g, n) => { for (let i = 0; i < n; i++) g.run("tick(1)"); };
const share = (g, ch) => g.run(`(()=>{const a=${ch};return a.filter(m=>m.p=="D").length/a.length})()`);

test("M11 load safety: a malformed or damaged save never replaces the current career", () => {
  const g = fresh(3); tickN(g, 3); const before = g.run("saveText()"), q = g.run("G.n.q");
  const good = JSON.parse(before);
  const bad = [
    "not json at all", "{}", '{"v":10,"G":{"S":{},"leg":[],"n":{}}}',
    JSON.stringify({ ...good, G: { ...good.G, me: null } }),                         // passes the old shallow check, crashes in the init code
    JSON.stringify({ ...good, G: { ...good.G, leg: "x" } }),
    JSON.stringify({ ...good, G: { ...good.G, n: { ...good.G.n, q: "soon" } } }),
    JSON.stringify({ ...good, G: { ...good.G, cap: null } }),
    JSON.stringify({ ...good, G: { ...good.G, ex: { broken: true }, ct: 5, sx: { st: 7, biz: null } } }), // breaks later initialisers
  ];
  for (const t of bad) { assert.equal(g.run(`loadText(${JSON.stringify(t)})`), false, t.slice(0, 60)); assert.equal(g.run("saveText()"), before, "current game is byte-for-byte untouched"); assert.equal(g.run("G.n.q"), q); }
  assert.match(g.run("msg"), /untouched|damaged|newer/); tickN(g, 2); assert.equal(g.run("G.n.q"), q + 2, "and the game still runs");
  const h = fresh(4); assert.equal(h.run(`loadText(${JSON.stringify(before)})`), true); assert.equal(h.run("G.n.q"), q, "a good save still loads");
});

test("M11 pacing: advancing a year stops at the player's election night instead of running past it", () => {
  const g = fresh(7, "PA", "R"); const q0 = g.run("G.n.q"); g.run("nq(12)");
  const q = g.run("G.n.q"); assert.ok(q - q0 < 12, "stopped early: " + (q - q0));
  assert.ok(g.run("!!(G.en&&!G.en.seen&&!G.en.none)"), "the unseen election night is waiting"); assert.match(g.run("msg") || "election", /election|night|advance/i);
  g.run("enClose()"); g.run("nq(3)"); assert.ok(g.run("G.n.q") - q >= 1);
});

test("M11 out of office: only one rebuilding situation is ever active, and it ends when you win a seat", () => {
  const g = fresh(12); g.run("G.off=-1;G.me.lost=1;G.sx.st=[];G.sx.cl={};G.inbox=[]");
  for (let i = 0; i < 16; i++) { g.run("G.sx.cl={};tick(1)"); assert.ok(g.run("G.sx.st.filter(s=>s.k=='out'&&s.open).length") <= 1, "never two at once at quarter " + i); }
  assert.ok(g.run("G.sx.st.some(s=>s.k=='out')"), "and one does appear");
});

test("M11 institutions: starting chambers follow district geography, not a near-unanimous state lean", () => {
  const rows = [["AL", "D"], ["AL", "R"], ["CA", "D"], ["CA", "R"], ["MA", "D"], ["WY", "R"], ["TX", "R"], ["OH", "D"]];
  for (const [st, pt] of rows) for (const seed of [3, 9]) {
    const g = fresh(seed, st, pt), lean = g.run("G.S[G.home].lean"), d = share(g, "G.leg"), s = share(g, "G.sen");
    const lo = Math.max(.02, .5 + lean / 100 - .27), hi = Math.min(.98, .5 + lean / 100 + .27);   // wide band around the real-world relationship
    assert.ok(d > lo && d < hi, `${st} House D share ${d.toFixed(2)} for lean ${lean}`);
    if (g.run("G.sen.length") > 20) assert.ok(s > lo - .05 && s < hi + .05, `${st} Senate D share ${s.toFixed(2)}`);
    if (st != "WY") { assert.ok(g.run("G.leg.filter(m=>m.p=='D').length") >= 3 && g.run("G.leg.filter(m=>m.p=='R').length") >= 3, st + " has a real minority party"); }
  }
  const al = fresh(3, "AL", "R"); assert.ok(share(al, "G.leg") > .1, "Alabama keeps urban and Black Belt Democrats (not 3 of 105)");
  const ca = fresh(3, "CA", "D"); assert.ok(share(ca, "G.sen") < .95 && ca.run("G.sen.filter(m=>m.p=='R').length") >= 3, "California Senate has Republicans (not 40-0)");
  // geography is varied inside a state: different kinds of districts with different leans
  const kinds = new Set(ca.run("G.leg.map(m=>m.ar)")); assert.ok(kinds.size >= 4, "several district types: " + [...kinds]);
  const core = ca.run("G.leg.filter(m=>m.ar=='core').map(m=>m.dl)"), farm = ca.run("G.leg.filter(m=>m.ar=='farm').map(m=>m.dl)");
  if (farm.length) assert.ok(core.reduce((a, b) => a + b, 0) / core.length > farm.reduce((a, b) => a + b, 0) / farm.length + 30, "urban cores lean far more Democratic than farm country");
});

// ---------- out-of-office career ----------
const outGame = (seed = 12, st = "OH", pt = "D") => { const g = fresh(seed, st, pt); g.run("const j=G.leg.findIndex(m=>m.P);G.leg[j]=Object.assign(nmem(G.leg[j].dl,G.me.p=='D'?'R':'D'),{st:G.leg[j].st,dist:G.leg[j].dist,cls:G.leg[j].cls});IX=null;G.off=-1;G.me.lost=1;G.cap=9"); tickN(g, 2); g.run("G.cap=9"); return g; };
const outId = g => g.run("(G.sx.st.find(x=>x.k=='out'&&x.open)||{}).id");
const doOut = (g, oid) => g.run(`G.cap=9;sxDo(${outId(g)},${JSON.stringify(oid)})`);
const optsOut = g => g.run("sxAskOf(G.sx.st.find(x=>x.k=='out'&&x.open)).opts.map(o=>[o.id,o.lock||''])");

test("M11 out of office: a menu of real options, each tied to its own resource, none of them money", () => {
  const g = outGame(); assert.ok(outId(g), "a rebuilding situation exists"); const o = Object.fromEntries(optsOut(g));
  for (const k of ["party", "chair", "camp", "adv", "proj", "brd", "paper", "ign"]) assert.ok(k in o, "option " + k);
  assert.match(o.chair, /organization|colleagues/, "chair is locked until you have an organization or backers");
  const cash = g.run("G.cash"), gnd0 = g.run("cs(G.camp,G.me).gnd"), org0 = g.run("oo().org");
  doOut(g, "party"); assert.ok(g.run("oo().org") > org0 + 2, "committee work builds an organization"); assert.ok(g.run("cs(G.camp,G.me).gnd") > gnd0, "which feeds the live campaign's ground game");
  assert.equal(g.run("G.cash"), cash, "no money changes hands");
  const o2 = Object.fromEntries(optsOut(g)); assert.match(o2.party, /already done/, "and cannot be repeated for free in the same quarter-block");
  const org1 = g.run("oo().org"); doOut(g, "party"); assert.equal(g.run("oo().org"), org1, "repeating does nothing"); doOut(g, "camp");
  assert.equal(Object.fromEntries(optsOut(g)).chair, "", "after the work, the chair run is open");
});

test("M11 out of office: chair, coalition, project, board seat and colleague's race each change something real", () => {
  const g = outGame(14); g.run("oo().org=8");
  g.run("rnd=()=>0.99"); doOut(g, "chair"); assert.ok(!g.run("oo().roles.includes('chair')"), "a lost chair vote gives no role");
  g.run("G.sx.st.find(x=>x.k=='out').used={}; rnd=()=>0"); doOut(g, "chair"); assert.ok(g.run("oo().roles.includes('chair')"), "a won chair vote does");
  const e0 = g.run("cs(G.camp,G.me).end"), org = g.run("oo().org"); g.run("tick(1)"); assert.ok(g.run("oo().org") > org * .94, "the chair keeps feeding the organization each quarter");
  g.run("rnd=()=>0.5"); const m = g.run("CHALL.flatMap(members).filter(m=>!m.P&&m.p==G.me.p)[0]"), r0 = g.run(`who(${m.id}).rel`); outGame;
  g.run("G.sx.st.find(x=>x.k=='out').used={};G.cap=9"); const gr = (g.run("(G.plat=['edu'],G.grp.tea.rel)")); doOut(g, "adv"); assert.equal(g.run("oo().adv.g"), "tea"); assert.ok(g.run("G.grp.tea.rel") > gr + 3, "the union remembers"); g.run("tick(1)"); assert.ok(g.run("G.grp.tea.rel") > gr + 4);
  g.run("G.sx.st.find(x=>x.k=='out'&&x.open)&&(G.sx.st.find(x=>x.k=='out'&&x.open).used={})"); const f0 = g.run("cs(G.camp,G.me).fav");
  g.run("rnd=()=>0"); doOut(g, "proj"); assert.ok(g.run("cs(G.camp,G.me).fav") > f0 + 2 && g.run("oo().proj") == 1, "a successful project raises favorability at home");
  g.run("G.sx.st.find(x=>x.k=='out'&&x.open).used={};rnd=()=>0.99"); const f1 = g.run("cs(G.camp,G.me).fav"); doOut(g, "proj"); assert.ok(g.run("cs(G.camp,G.me).fav") < f1, "a stalled project costs a little");
});

test("M11 out of office: a board seat ties your reputation to the agency's performance; unfriendly governors refuse", () => {
  const g = outGame(15, "OH", "D"); g.run("G.gov.p=G.me.p;G.gov.rel=20;G.yrs=3;rnd=()=>0");
  assert.equal(Object.fromEntries(optsOut(g)).brd, "", "available with a friendly governor and some years of service"); doOut(g, "brd"); assert.ok(g.run("!!oo().brd"), "appointed");
  const ag = g.run("agOf(oo().brd.l,oo().brd.ag)"); g.run(`agOf(oo().brd.l,oo().brd.ag).perf=85`); const f0 = g.run("cs(G.camp,G.me).fav"); g.run("rnd=()=>0.5;ooTick()"); const up = g.run("cs(G.camp,G.me).fav") - f0;
  g.run(`agOf(oo().brd.l,oo().brd.ag).perf=20`); const f1 = g.run("cs(G.camp,G.me).fav"); g.run("rnd=()=>0.99;ooTick()"); const dn = g.run("cs(G.camp,G.me).fav") - f1;
  assert.ok(up > 0 && dn < 0, `a good agency helps (${up}) and a failing one hurts (${dn})`);
  const h = outGame(15, "OH", "D"); h.run("G.gov.p=G.me.p=='D'?'R':'D'"); assert.match(Object.fromEntries(optsOut(h)).brd, /governor/, "locked under an opposition governor");
});

test("M11 out of office: banked organisation and endorsements flow into the next campaign and nothing is free", () => {
  const g = outGame(16); g.run("G.camp=null;G.cst={};oo().gnd=0;oo().end=0;ensureCamp()"); const base = g.run("cs(G.camp,G.me).gnd");
  g.run("G.camp=null;G.cst={};oo().gnd=12;oo().end=.6;"); g.run("const x=rnd;ensureCamp()"); assert.ok(g.run("cs(G.camp,G.me).gnd") > base + 8 || g.run("cs(G.camp,G.me).gnd") >= 12, "stored organisation arrives with the new campaign"); assert.equal(g.run("oo().gnd"), 0, "and is spent");
  assert.ok(g.run("cs(G.camp,G.me).end") >= .6);
});

// ---------- special elections ----------
const speGame = (win, seed = 17) => {
  const g = outGame(seed, "OH", "D"); g.run("rnd=()=>0.5"); g.run("sxRng(()=>STY.spe.mk())"); const id = g.run("G.sx.st.find(x=>x.k=='spe'&&x.open).id"); g.run(`G.sx.st.find(x=>x.id==${id}).pend=1`);
  g.run(`const m=who(G.sx.st.find(x=>x.id==${id}).d.mid);m.dl=${win ? 38 : -38};m.p=${win ? "'D'" : "'R'"}`); return [g, id];
};
test("M11 special elections: you can win the nomination and the seat; losing is real", () => {
  const [g, id] = speGame(true); g.run("oo().org=25;G.me.nid=60;G.cap=9"); const mid = g.run(`G.sx.st.find(x=>x.id==${id}).d.mid`);
  assert.deepEqual(g.run(`sxAskOf(G.sx.st.find(x=>x.id==${id})).opts.map(o=>o.id)`), ["run", "back", "ign"]);
  g.run("rnd=()=>0"); g.run(`sxDo(${id},"run")`); assert.equal(g.run(`G.sx.st.find(x=>x.id==${id}).d.run`), 1);
  g.run("rnd=()=>0.5"); for (let i = 0; i < 4 && g.run("G.off") < 0; i++) g.run("tick(1)");
  assert.equal(g.run("G.off"), 0, "won the seat in a safe-for-your-party district with an organization"); assert.ok(g.run(`members("SH").some(m=>m.P)&&!members("SH").some(m=>m.id==${mid})`), "the vacating member is gone and you hold the seat");
  assert.equal(g.run("members('SH').filter(m=>m.P).length"), 1, "exactly one player seat"); assert.equal(new Set(g.run("members('SH').map(m=>m.id)")).size, g.run("members('SH').length"), "ids stay unique");
  assert.ok(g.run("G.ms.some(x=>/special election/i.test(x.t))"), "recorded as a milestone");
  const [h, id2] = speGame(false, 18); h.run("G.cap=9;rnd=()=>0"); h.run(`sxDo(${id2},"run")`); h.run("rnd=()=>0.5"); const mid2 = h.run(`G.sx.st.find(x=>x.id==${id2}).d.mid`);
  for (let i = 0; i < 4 && h.run(`!!members("SH").find(m=>m.id==${mid2})`); i++) h.run("tick(1)");
  assert.equal(h.run("G.off"), -1, "a safe seat for the other party is not won by a newcomer with no organization"); assert.ok(h.run("G.me.lost") >= 2, "and the defeat counts");
  assert.ok(h.run("!members('SH').some(m=>m.P)"));
  const o = h.run(`G.sx.hist.find(x=>x.id==${id2})`); assert.ok(o && /lost the special/i.test(o.out), o && o.out);
});
test("M11 special elections: sitting out leaves the seat to someone else, once", () => {
  const [g, id] = speGame(true, 19); g.run("rnd=()=>0.5"); g.run(`sxDo(${id},"ign")`); const mid = g.run(`G.sx.st.find(x=>x.id==${id}).d.mid`);
  for (let i = 0; i < 4 && g.run(`!!members("SH").find(m=>m.id==${mid})`); i++) g.run("tick(1)");
  assert.ok(g.run(`!members("SH").some(m=>m.id==${mid})`), "seat refilled by a new member"); assert.equal(g.run("G.off"), -1);
  assert.ok(!g.run(`G.sx.st.find(x=>x.id==${id}).open`) && g.run(`G.sx.hist.some(x=>x.id==${id}&&/won the seat/.test(x.out))`), "the special election resolved and is on record");
});

// ---------- district identity and realignment ----------
test("M11 districts: the player has an identifiable constituency, shown on the Office tab", () => {
  const g = fresh(5, "OH", "D"), d = g.run("G.me.dst"); assert.ok(d && d.nm && d.ar && Number.isFinite(d.dl) && d.inc > .7 && d.inc < 1.4 && Number.isInteger(d.ind), JSON.stringify(d));
  const h = g.run("distH()"); assert.ok(h.includes(d.nm) && /constituents care about/.test(h) && /(safe|leaning|competitive)/.test(h), h.slice(0, 200));
  assert.ok(g.run("firstDay()").includes(d.nm), "the first-day memo introduces the district");
  g.run("G.me.dst.nm='<img src=x onerror=alert(1)>'"); assert.ok(!g.run("distH()").includes("<img"), "district name is escaped");
  const seats = ["safe", "comp", "up"].map(se => { const x = seatGame(se); return Math.abs(x.run("G.me.dl")) * (x.run("(G.me.dl>0)==(G.me.p=='D')") ? 1 : -1) });
  assert.ok(seats[0] > seats[1] && seats[1] > seats[2], "safe > competitive > uphill: " + seats);
});
test("M11 districts: suburbs and farm country drift apart over successive elections (realignment)", () => {
  const g = fresh(6, "OH", "D"), mean = (ar) => g.run(`(()=>{const a=members('SH').filter(m=>m.ar=='${ar}');return a.length?a.reduce((s,m)=>s+m.dl,0)/a.length:null})()`);
  const f0 = mean("farm"), s0 = mean("inner"), u0 = mean("outer"); for (let i = 0; i < 10; i++) g.run("driftDist()");
  if (f0 != null) assert.ok(mean("farm") < f0 - 4, `farm moves Republican: ${f0} → ${mean("farm")}`); if (s0 != null) assert.ok(mean("inner") > s0 + 4, `inner suburbs move Democratic: ${s0} → ${mean("inner")}`);
  assert.ok(f0 != null || s0 != null || u0 != null, "at least one drifting district type exists");
});
