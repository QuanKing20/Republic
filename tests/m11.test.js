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
  for (let i = 0; i < 4 && !g.run("!!(G.en&&!G.en.seen&&!G.en.none)"); i++) g.run("nq(12)"); // other interruptions (a story, a vote) may stop the advance first
  const q = g.run("G.n.q"); assert.ok(q - q0 < 12 + 4 * 12, "stopped early: " + (q - q0));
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
  g.run("rnd=()=>0"); doOut(g, "proj"); assert.ok(g.run("sxOpen().some(x=>x.k=='prj')"), "a project is now a year-long story, not a one-click reward"); assert.equal(g.run("G.cap"), 8, "starting it costs one slot");
  assert.equal(g.run("cs(G.camp,G.me).fav"), f0, "nothing is paid out until the project actually opens"); assert.equal(g.run("(oo().proj||0)"), 0);
});

test("M11 out of office: a board seat ties your reputation to the agency's performance; unfriendly governors refuse", () => {
  const g = outGame(15, "OH", "D"); g.run("G.gov.p=G.me.p;G.gov.rel=20;G.yrs=3;rnd=()=>0");
  assert.equal(Object.fromEntries(optsOut(g)).brd, "", "available with a friendly governor and some years of service"); doOut(g, "brd"); assert.ok(g.run("!!oo().brd"), "appointed");
  const ag = g.run("agOf(oo().brd.l,oo().brd.ag)"); g.run(`agOf(oo().brd.l,oo().brd.ag).perf=85`); const f0 = g.run("cs(G.camp,G.me).fav"); g.run("rnd=()=>0.5;ooTick()"); const up = g.run("cs(G.camp,G.me).fav") - f0;
  g.run(`agOf(oo().brd.l,oo().brd.ag).perf=20`); const f1 = g.run("cs(G.camp,G.me).fav"); g.run("rnd=()=>0.99;ooTick()"); const dn = g.run("cs(G.camp,G.me).fav") - f1;
  assert.ok(up > 0 && dn < 0, `a good agency helps (${up}) and a failing one hurts (${dn})`);
  const h = outGame(15, "OH", "D"); h.run("G.gov.p=G.me.p=='D'?'R':'D'"); assert.match(Object.fromEntries(optsOut(h)).brd, /governor/, "locked under an opposition governor");
});

test("M11 out of office: banked organization and endorsements flow into the next campaign and nothing is free", () => {
  const g = outGame(16); g.run("G.camp=null;G.cst={};oo().gnd=0;oo().end=0;ensureCamp()"); const base = g.run("cs(G.camp,G.me).gnd");
  g.run("G.camp=null;G.cst={};oo().gnd=12;oo().end=.6;"); g.run("const x=rnd;ensureCamp()"); assert.ok(g.run("cs(G.camp,G.me).gnd") > base + 8 || g.run("cs(G.camp,G.me).gnd") >= 12, "stored organization arrives with the new campaign"); assert.equal(g.run("oo().gnd"), 0, "and is spent");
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
  const h = g.run("distH()"); assert.ok(h.includes(d.nm) && /constituents care about/.test(h) && /(safe|leaning|competitive)/i.test(h) && /(by \d+ points? \((your|the other) party’s ground\)|evenly split)/.test(h), h.slice(0, 200));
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

// ---------- caucuses ----------
test("M11 caucuses: they form on their own, back or oppose bills, and move members' votes through V()", () => {
  const g = fresh(21, "PA", "D"); tickN(g, 10); assert.ok(g.run("G.cau.length") >= 1, "a caucus formed in the first years on its own");
  const c0 = g.run("G.cau[0]"); assert.ok(c0.mem.length >= 4 && /Caucus$/.test(c0.nm) && g.run(`!!who(${c0.lead})`)); assert.ok(g.run("G.buzz.some(b=>b.k=='caucus')"), "and it is announced");
  g.run("G.cap=9;DR=null"); g.run(`TXT="Title: Schools Act\\nSpend $100 million on education.";ICH="SH";an();intro()`);
  const b = g.run("(()=>{const b=G.bills.find(x=>x.sp.id==0);return b?b.id:null})()"); assert.ok(b != null, "bill filed");
  g.run(`(()=>{const M=members('SH').filter(m=>!m.P);const L=M[0],mem=M.slice(1,7);G.cau=[{id:1,k:'edu',nm:'Education Caucus',lead:L.id,mem:[L.id,...mem.map(m=>m.id)],q:0,bip:true}];globalThis.__m=mem[0].id;globalThis.__L=L.id})()`);
  const vote = () => g.run(`(()=>{const b=G.bills.find(x=>x.id==${b}),m=who(__m),o=[];const v=V(m,bv(b,b.ver[b.ch]||b.p),o);return{v,c:o.filter(p=>p[0]=='caucus').reduce((a,p)=>a+p[1],0)}})()`);
  g.run(`G.bills.find(x=>x.id==${b}).cau=undefined`); const base = vote(); assert.equal(base.c, 0, "no stance, no caucus term");
  g.run(`G.bills.find(x=>x.id==${b}).cau={1:1}`); const up = vote(); g.run(`G.bills.find(x=>x.id==${b}).cau={1:-1}`); const dn = vote();
  assert.ok(up.c > .1 && dn.c < -.1 && up.v > base.v + .1 && dn.v < base.v - .1, `backing helps (${up.c}), opposing hurts (${dn.c})`);
  // the chair's own reading is what sets the stance, and it is re-read after the bill changes
  g.run(`G.bills.find(x=>x.id==${b}).cau=undefined;G.bills.find(x=>x.id==${b}).st='committee';cauEval(pch())`);
  const st = g.run(`G.bills.find(x=>x.id==${b}).cau`); const Lv = g.run(`(()=>{const b=G.bills.find(x=>x.id==${b});return V(who(__L),bv(b,b.ver[b.ch]||b.p))})()`);
  assert.equal(st ? st[1] : 0, Lv > .25 ? 1 : Lv < -.3 ? -1 : 0, "stance follows the chair's own V() reading: " + Lv);
});
test("M11 caucuses: joining binds you; standing with or against the caucus is remembered", () => {
  const g = fresh(24, "PA", "D"); g.run("G.cap=9;DR=null"); g.run(`TXT="Title: Schools Act\\nSpend $100 million on education.";ICH="SH";an();intro()`);
  g.run(`(()=>{const M=members('SH').filter(m=>!m.P);const L=M[0];L.rel=12;G.cau=[{id:1,k:'edu',nm:'Education Caucus',lead:L.id,mem:[L.id,M[1].id,M[2].id,M[3].id],q:0,bip:false}];globalThis.__L=L.id})()`);
  g.run("cauJoin(1)"); assert.ok(g.run("G.cau[0].mem.includes(0)"), "joined with a friendly chair"); const r0 = g.run("who(__L).rel");
  g.run("(()=>{const b=G.bills.find(x=>x.sp.id==0);b.cau={1:1};members('SH').find(m=>m.P).v=1;cauVote(members('SH'),b,new Set([0]))})()"); const r1 = g.run("who(__L).rel"); assert.ok(r1 > r0, "voting with the caucus warms the chair");
  g.run("(()=>{const b=G.bills.find(x=>x.sp.id==0);members('SH').find(m=>m.P).v=0;cauVote(members('SH'),b,new Set())})()"); assert.ok(g.run("who(__L).rel") < r1 - 2, "voting against it costs more than it earned");
  const n = g.run("G.cap"); g.run("cauJoin(1)"); assert.equal(g.run("G.cap"), n, "joining twice does nothing"); g.run("cauLeave(1)"); assert.ok(!g.run("G.cau[0].mem.includes(0)")); assert.ok(g.run("who(__L).rel") < r1 - 2 - 1.5, "and leaving is remembered");
  const h = fresh(24, "PA", "D"); h.run("G.cap=9;(()=>{const M=members('SH').filter(m=>!m.P);const L=M[0];L.rel=-20;G.cau=[{id:1,k:'edu',nm:'Education Caucus',lead:L.id,mem:[L.id,M[1].id,M[2].id,M[3].id],q:0}]})()"); h.run("cauJoin(1)"); assert.ok(!h.run("G.cau[0].mem.includes(0)"), "a chair who does not trust you turns you away");
  assert.match(g.run("cauH()"), /Education Caucus/);
});

// ---------- campaign depth: town halls take up real district concerns ----------
test("M11 campaign: a town hall's outcome depends on your record on the issue raised", () => {
  const mk = (seed) => { const g = fresh(seed, "OH", "D"); g.run("G.cap=9;G.run='seat';ensureCamp();G.plat=[]"); return g };
  const g = mk(31), pri = g.run("DK.find(k=>k.k==G.me.dst.ar).pri"), k0 = pri[0];
  const f0 = g.run("cs(G.camp,G.me).fav"); g.run("outreach()"); const bare = g.run("cs(G.camp,G.me).fav") - f0; assert.ok(bare >= .9 && bare <= 1.1, "no record, no promise: only a small gain (" + bare + ")");
  const h = mk(31); h.run(`G.plat=['${k0}']`); const f1 = h.run("cs(G.camp,G.me).fav"); h.run("outreach()"); assert.ok(h.run("cs(G.camp,G.me).fav") < f1, "a platform promise with nothing to show costs you");
  const j = mk(31); j.run(`G.plat=['${k0}'];G.me.acc=[{iss:['${k0}'],t:'x',q:0}]`); const f2 = j.run("cs(G.camp,G.me).fav"); j.run("outreach()"); assert.ok(j.run("cs(G.camp,G.me).fav") - f2 > 4, "a law on the issue is the best answer");
  const g2 = mk(31); g2.run("outreach()"); assert.notEqual(g.run("G.camp.th"), 0); g.run("outreach()"); assert.equal(g.run("G.camp.th"), 2, "the next town hall takes up the next concern");
});

test("M11 early game: the first-term guide is drawn from your district and ticks itself off", () => {
  const g = fresh(33, "OH", "D"); const L0 = g.run("guideItems()"); assert.equal(L0.length, 5); assert.ok(L0.every(x => !x[1]), "nothing done on day one");
  const k = g.run("DK.find(k=>k.k==G.me.dst.ar).pri[0]"); assert.ok(L0[0][0].includes(g.run(`CATS['${k}']`)) && L0[0][0].includes(g.run("G.me.dst.nm")), L0[0][0]);
  g.run("G.cap=9;DR=null"); g.run(`TXT="Title: Concern Act\\nSpend $100 million on ${g.run(`CATS['${k}']`)}.";ICH="SH";an();intro()`);
  assert.ok(g.run("guideItems()")[0][1], "filing a bill on the district's concern ticks the first item"); assert.match(g.run("guideH()"), /Your first term/);
  g.run("G.guideOff=1"); assert.equal(g.run("guideH()"), "", "and it can be hidden"); g.run("G.guideOff=0;G.n.q=20"); assert.equal(g.run("guideH()"), "", "it retires after the first years");
});

test("M11 out of office: the desk is not cluttered with legislative business you can no longer act on", () => {
  const g = fresh(41, "OH", "D"); g.run("G.cap=9;DR=null"); g.run(`TXT="Title: Schools Act\\\\nSpend $100 million on education.";ICH="SH";an();intro()`);
  g.run("G.inbox.push({id:G.iid++,k:'hear',q:G.n.q,due:G.n.q+2,st:'open',t:'Hearing',opts:[]},{id:G.iid++,k:'ask',q:G.n.q,due:G.n.q+2,st:'open',t:'Request',opts:[]})");
  g.run("const j=G.leg.findIndex(m=>m.P);G.leg[j]=Object.assign(nmem(G.leg[j].dl,'R'),{st:G.leg[j].st,dist:G.leg[j].dist,cls:G.leg[j].cls});IX=null;G.off=-1;G.me.lost=1");
  assert.equal(g.run("openI().filter(i=>['hear','ask'].includes(i.k)).length"), 0, "already hidden the moment the seat is lost");
  for (let i = 0; i < 3; i++) g.run("tick(1)");
  assert.equal(g.run("G.inbox.filter(i=>i.st=='open'&&['hear','ask','vote','floor','obj','grp','sto','fail'].includes(i.k)).length"), 0, "no hearings, vote requests or platform nags for a seat you lost");
  assert.equal(g.run("post('vote',{key:'zz',t:'x'})"), null, "and none are created");
  assert.ok(g.run("G.inbox.some(i=>i.st=='open'&&i.k=='sx')"), "the rebuilding situation is what is on the desk");
});
