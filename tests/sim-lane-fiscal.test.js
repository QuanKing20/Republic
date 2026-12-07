// Claude 1 (simulation lane) regression tests: Federal Reserve handover, state budget shortfall accounting, fiscal title exclusion.
// Sources: Federal Reserve Act s.10 (chair designated for a four-year term); NASBO "Budget Processes in the States" (balanced-budget
// rules are met by reserves, mid-year cuts and, when those fall short, deferred payments), see docs/research/sim-fiscal-fed-review.md.
const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");
const fresh = (seed = 42, st = "OH", pt = "D") => { const g = newGame(st, pt, seed); g.run("render=function(){}"); return g; };

test("Fed handover: the quarter a new chair takes office is set by the NEW chair's lean, not the predecessor's", () => {
  const g = fresh();
  g.run("G.n.pp='R';G.fed.hawk=-0.9;{let q=G.n.q;while(hn(G.n.fsd,q)<FEDRE)q++;G.n.q=q;G.fed.end=q;G.fed.pt=FEDWAIT}"); // a quarter whose draw is a replacement, not a reappointment
  const o = g.run(`(()=>{const n=G.n,r0=n.r,old=G.fed.hawk,oldNm=G.fed.nm;natStep(n);return{old,oldNm,nw:G.fed.hawk,nwNm:G.fed.nm,r0,r1:n.r,inf:n.inf,gap:n.gap}})()`);
  assert.notEqual(o.nwNm, o.oldNm, "a handover happened");
  assert.ok(Math.abs(o.nw - o.old) > .2, "the two chairs lean differently, so the test can tell them apart");
  const rule = h => .85 * o.r0 + .15 * (1 + 1.4 * o.inf + .4 * o.gap + .6 * h);
  assert.ok(Math.abs(o.r1 - rule(o.nw)) < 1e-9, `rate ${o.r1} follows the incoming chair (${rule(o.nw)}), not the outgoing (${rule(o.old)})`);
  assert.ok(Math.abs(o.r1 - rule(o.old)) > .02);
});
test("Fed: without a handover the sitting chair keeps setting rates and nobody is nominated", () => {
  const g = fresh();
  g.run("G.fed.end=G.n.q+5;G.fed.hawk=.7");
  const o = g.run(`(()=>{const n=G.n,r0=n.r,nm=G.fed.nm;natStep(n);return{same:G.fed.nm===nm,r0,r1:n.r,inf:n.inf,gap:n.gap}})()`);
  assert.ok(o.same);
  assert.ok(Math.abs(o.r1 - (.85 * o.r0 + .15 * (1 + 1.4 * o.inf + .4 * o.gap + .6 * .7))) < 1e-9);
});

// ---- state budget accounting
const step = g => g.run("(()=>{const s=G.S[G.home],r0=s.res;stepS(s,G.n);return{r0,r1:s.res,rv:s.rv,tot:s.tot,cutq:s.cutq,cutT:s.cutT}})()");
test("budget: a shortfall the capped cut cannot cover stays on the books as arrears (negative reserve), it is not erased", () => {
  const g = fresh();
  g.run("{const s=G.S[G.home];s.res=-.6*s.tot}");
  const a = step(g);
  assert.equal(a.cutq, .25, "the cut is capped at a quarter of programmes");
  assert.ok(a.r1 < -500, `arrears survive the capped cut: ${a.r0} -> ${a.r1}`);
  // exact identity: the reserve moves only by the quarter's own revenue less (post-cut) spending
  assert.ok(Math.abs(a.r1 - (a.r0 + (a.rv - a.tot) / 4)) < 1e-6);
  const b = step(g);
  assert.ok(Math.abs(b.r1 - (b.r0 + (b.rv - b.tot) / 4)) < 1e-6);
  assert.ok(b.r1 > a.r1 && b.r1 < 0, "arrears are paid down gradually out of the savings and are not forgiven in one step");
});
test("budget: arrears are retired over about a year, so cuts taper instead of repeating the maximum forever", () => {
  const g = fresh();
  g.run("{const s=G.S[G.home];s.res=-.6*s.tot}");
  const cuts = []; for (let i = 0; i < 8; i++) cuts.push(step(g).cutq);
  assert.equal(cuts[0], .25);
  assert.ok(cuts[7] < .25 && cuts.some((c, i) => i && c < cuts[i - 1]), `cuts ${cuts.map(c => c.toFixed(2))}`);
});
test("budget: a NEW gap the cap can cover is closed in the same quarter, exactly, with no phantom surplus", () => {
  const g = fresh();
  g.run("{const s=G.S[G.home];s.res=0;s.oth+=.12*s.rv}"); // spending now exceeds revenue by about 12% of revenue a year
  const a = step(g);
  assert.ok(a.cutq > 0 && a.cutq < .25, `a modest gap needs a partial cut: ${a.cutq}`);
  assert.ok(Math.abs(a.r1) < 1e-6, `the cut brings the reserve to exactly zero: ${a.r1}`);
});
test("budget: arrears already on the books are retired by a quarter each period, not forgiven", () => {
  const g = fresh();
  g.run("{const s=G.S[G.home];s.res=-.02*s.tot}");
  const a = step(g);
  assert.ok(a.cutq > 0 && a.cutq < .25);
  assert.ok(Math.abs(a.r1 - .75 * a.r0) < 1e-6, `${a.r0} -> ${a.r1}`);
});
test("budget: with a positive reserve there is no cut and the reserve simply moves by revenue less spending", () => {
  const g = fresh();
  const a = step(g);
  assert.equal(a.cutq, 0);
  assert.ok(Math.abs(a.r1 - (a.r0 + (a.rv - a.tot) / 4)) < 1e-6);
});
test("budget: emergency and settlement draws cannot forgive arrears (they used to clamp the reserve at zero)", () => {
  const g = fresh();
  g.run("G.S.OH.res=-100");
  for (let i = 0; i < 30; i++) g.run("npcDisaster({st:'OH',a:2,kind:'Flood'})");
  assert.ok(g.run("G.S.OH.res") < -100, "at least one declared emergency added to the arrears; none erased them");
});
test("budget: arrears stay finite over a long idle run in a stressed state", () => {
  const g = fresh(77, "WY", "R");
  g.run("{const s=G.S[G.home];s.res=-.4*s.tot;s.tx.corp=0;s.tx.inc=1}");
  for (let q = 0; q < 24; q++) g.run("tick(1)");
  const r = g.run("Object.values(G.S).map(s=>s.res)");
  assert.ok(r.every(Number.isFinite));
});

// ---- recentTitles: which law titles an NPC may not file again
test("recentTitles: a law enacted within three years or still in force blocks its title; repealed, lapsed old and other-level laws do not", () => {
  const g = fresh();
  const o = (g.run(`(()=>{const h=h0();h.laws=[];const q=G.n.q=60,mk=(title,age,st,fed,items)=>h.laws.push({title,q:q-age,st,fed:!!fed,items:items||[{st:'active',p:{t:'tax'}}]});
   mk('Recent Active',3,'active');mk('Recent Lapsed',3,'expired');mk('Old Active',30,'active');mk('Old Struck Item',30,'active',0,[{st:'active',p:{t:'tax'}},{st:'void',p:{t:'sp'}}]);
   mk('Old Wage',30,'active',0,[{st:'active',p:{t:'mw'}}]);mk('Old Lapsed',30,'expired');mk('Repealed Recent',2,'repealed');mk('[Federal] Federal Act',5,'active',1);
   const s=recentTitles(false),f=recentTitles(true),has=(x,t)=>x.has(t);
   return{recentActive:has(s,'Recent Active'),recentLapsed:has(s,'Recent Lapsed'),oldActive:has(s,'Old Active'),oldStruck:has(s,'Old Struck Item'),oldWage:has(s,'Old Wage'),oldLapsed:has(s,'Old Lapsed'),repealed:has(s,'Repealed Recent'),stateSeesFed:has(s,'Federal Act'),fedSeesFed:has(f,'Federal Act'),fedSeesState:has(f,'Recent Active')}})()`));
  assert.deepEqual(JSON.parse(JSON.stringify(o)), { recentActive: true, recentLapsed: true, oldActive: true, oldStruck: true, oldWage: true, oldLapsed: false, repealed: false, stateSeesFed: false, fedSeesFed: true, fedSeesState: false });
});

test("budget text: a negative reserve is described as arrears, never as a malformed amount like $-120", () => {
  const g = fresh();
  g.run("{const s=G.S[G.home];s.res=-.6*s.tot;stepS(s,G.n)}");
  const why = g.run("G.S[G.home].why.b");
  assert.match(why, /arrears of \$\d+/);
  assert.doesNotMatch(why, /\$-/);
  const html = g.run("ecState()"); // the state-economy view: KPI strip and "The state budget" card
  assert.match(html, /arrears \$\d+ each/);
  assert.match(html, /arrears of \$\d+/);
  assert.doesNotMatch(html, /\$-\d/);
  g.run("G.S[G.home].res=50;stepS(G.S[G.home],G.n)");
  assert.match(g.run("G.S[G.home].why.b"), /reserve \$\d+/);
});

// ---- one-off federal costs go through the ledger
test("federal one-off costs (deployment, cyber recovery) are booked as outlays, so debt moves only by the booked deficit", () => {
  const g = fresh(); g.run("tick(1)");
  const d0 = g.run("G.F.debt");
  g.run("frFx({d:{sev:1.5}},'deploy')");
  const cost = g.run("G.F.bp") / 4;
  assert.ok(cost > 5, `a deployment costs billions: ${cost}`);
  assert.equal(g.run("G.F.debt"), d0, "the debt does not jump outside the ledger");
  g.run("fedStep()");
  const o = g.run("({debt:G.F.debt,bp:G.F.out.bp,bal:G.F.out.tot-G.F.rev.tot,def:G.F.def,gdp:G.F.gdp})");
  assert.ok(Math.abs(o.bp - 4 * cost) < 1e-9, "outlays carry the one-off cost");
  assert.ok(Math.abs(o.debt - (d0 + o.bal / 4)) < 1e-6 * d0, "debt moved by exactly the booked deficit");
  assert.equal(g.run("G.F.bp"), 0, "the one-off bucket is cleared after it is booked");
});
test("the federal one-off helper ignores non-positive amounts and a missing ledger", () => {
  const g = fresh(); g.run("G.F.bp=0;fxOneOff(0);fxOneOff(-5)");
  assert.equal(g.run("G.F.bp"), 0);
  g.run("{const F=G.F;G.F=null;fxOneOff(5);G.F=F}");
  assert.equal(g.run("G.F.bp"), 0);
});

test("Fed reappointment: the same chair can be renominated; the draw is deterministic and the random stream does not depend on it", () => {
  const find = (g, want) => g.run(`(()=>{let q=G.n.q;while((hn(G.n.fsd,q)<FEDRE)!==${want})q++;return q})()`);
  const a = fresh(), qa = find(a, true), qb = find(a, false);
  a.run(`G.n.q=${qa};G.fed.end=${qa};G.fed.hawk=.4;G.fed.pt=FEDWAIT`);
  const nm = a.run("G.fed.nm");
  a.run("fedTick()");
  assert.equal(a.run("G.fed.nm"), nm, "reappointed: same person");
  assert.equal(a.run("G.fed.end"), qa + 16, "a new four-year term");
  assert.equal(a.run("G.fed.tm"), 2);
  assert.equal(a.run("G.fed.hawk"), .4);
  assert.match(a.run("G.news[0].h||G.news[0].t"), /reappointed to chair/);
  // reappointment and replacement leave the shared random stream in exactly the same place
  const c = fresh(); c.run(`G.n.q=${qa};G.fed.end=${qa};G.fed.hawk=.4;G.fed.pt=FEDWAIT;fedTick()`);
  const d = fresh(); d.run(`G.n.q=${qb};G.fed.end=${qb};G.fed.pt=FEDWAIT;fedTick()`);
  assert.equal(c.run("G.fed.tm"), 2, "one game reappointed");
  assert.equal(d.run("G.fed.tm"), undefined, "the other replaced the chair");
  assert.equal(c.run("rnd()"), d.run("rnd()"));
  // replaying the same game gives the same draw (deterministic)
  assert.equal(fresh().run(`hn(G.n.fsd,${qa})`), fresh().run(`hn(G.n.fsd,${qa})`));
});
// ---- Senate consent and chair pro tempore
const atEnd = (g, extra = "") => g.run(`(()=>{const n=G.n;n.pp='D';G.ld.USS.maj='D';let q=n.q;while(hn(n.fsd,q)<FEDRE)q++;n.q=q;G.fed.end=q;${extra};return q})()`); // a term end with a replacement nominee
test("Fed consent: a term that ends while the Senate has not acted leaves the sitting chair running the Fed as chair pro tempore", () => {
  const g = fresh(); atEnd(g, "G.ld.USS.maj='R'"); // hostile Senate
  let held = false;
  for (let s = 0; s < 400 && !held; s++) { const h = fresh(42 + s); atEnd(h, "G.ld.USS.maj='R'"); const nm = h.run("G.fed.nm"); h.run("fedTick()"); if (h.run("G.fed.nm") === nm && h.run("G.fed.pt") === 1) { held = true; assert.ok(h.run("G.fed.pend.nm"), "the nominee waits"); assert.match(h.run("G.news[0].h||G.news[0].t"), /pro tempore/); h.run("G.n.q++;fedTick()"); assert.ok([1, 2].includes(h.run("G.fed.pt")) || h.run("G.fed.pt") === undefined, "later quarters either wait again or confirm"); } }
  assert.ok(held, "some seed in a hostile Senate shows a delay");
});
test("Fed consent: a hold always ends (at most FEDWAIT quarters) and the chair is confirmed with a real roll call that is reported", () => {
  const g = fresh(); atEnd(g, "G.ld.USS.maj='R'"); const nm = g.run("G.fed.nm"), end = g.run("G.fed.end");
  let q = 0; for (; q < 8 && g.run("G.fed.nm") === nm; q++) { g.run("fedTick()"); if (g.run("G.fed.nm") === nm) g.run("G.n.q++"); }
  assert.ok(q <= g.run("FEDWAIT") + 1, `confirmed within the wait limit, took ${q} quarters`);
  assert.notEqual(g.run("G.fed.nm"), nm, "the nominee took office");
  assert.equal(g.run("G.fed.pend"), undefined); assert.equal(g.run("G.fed.pt"), undefined);
  assert.ok(g.run("G.fed.end") > end, "a new four-year term runs from confirmation");
  assert.match(g.run("G.news[0].h||G.news[0].t"), /confirmed to chair the Federal Reserve \(\d+–\d+\)/);
});
test("Fed consent: the roll call follows party and how far the nominee is from the centre", () => {
  const g = fresh(); g.run("G.n.pp='D';G.n.q=40");
  const v = h => g.run(`fedVote({hawk:${h}},G.n)`);
  const mod = v(0), ext = v(.95);
  assert.ok(mod.y > mod.n, "a moderate nominee is confirmed");
  assert.ok(ext.y < mod.y, `an extreme nominee draws fewer votes (${ext.y} vs ${mod.y})`);
  assert.equal(mod.y + mod.n, 100, "every senator votes");
  const same = fresh(); same.run("G.n.pp='R';G.n.q=40");
  assert.ok(Math.abs(same.run("fedVote({hawk:0},G.n).y") - mod.y) < 25, "party does not flip the result for a moderate");
});
test("Fed consent: a rejected nominee is replaced by a more moderate one and the old chair stays", () => {
  const g = fresh(); atEnd(g, "G.fed.pt=FEDWAIT;G.fed.pend={nm:'Test Nominee',hawk:.9,q0:0,end:0,by:'D',row:[]};fedVote=()=>({y:30,n:70,ok:false})");
  const nm = g.run("G.fed.nm"); g.run("fedTick()");
  assert.equal(g.run("G.fed.nm"), nm, "the old chair continues");
  assert.ok(g.run("G.fed.pend.hawk") !== .9 && g.run("G.fed.pend.nm") !== "Test Nominee", "a new nominee is named");
  assert.match(g.run("G.news[0].h||G.news[0].t"), /Senate rejects/);
});
test("Fed consent: the delay does not touch the shared random stream", () => {
  const a = fresh(), b = fresh(); atEnd(a); atEnd(b, "G.ld.USS.maj='R'");
  a.run("fedTick()"); b.run("fedTick()");
  assert.equal(a.run("rnd()"), b.run("rnd()"));
});
test("Fed reappointment rate over many term ends is close to the recorded 7 of 12", () => {
  const g = fresh(); let n = 0, k = 0;
  for (let q = 0; q < 4000; q++) { n++; if (g.run(`hn(G.n.fsd,${q})<FEDRE`)) k++; }
  assert.ok(Math.abs(k / n - 7 / 12) < .03, `${k}/${n}`);
});

// ---- state creditworthiness: late-payment interest, rating, bonds
const cst = (g, setup) => g.run(`(()=>{const s=G.S[G.home];${setup};return s})()`);
test("arrears carry statutory late-payment interest of 12% a year; bond service is interest plus 5% principal", () => {
  const g = fresh();
  assert.equal(g.run("stFin({res:-100,bd:0,by:0}).li"), 12);
  assert.equal(g.run("stFin({res:50,bd:0,by:0}).li"), 0, "a positive reserve owes no interest");
  assert.ok(Math.abs(g.run("stFin({res:0,bd:1000,by:6}).ds") - 110) < 1e-9);
});
test("committed financing costs enter the state's spending and cannot be cut", () => {
  const A = fresh(), B = fresh();
  A.run("{const s=G.S[G.home];s.res=1e5;s.bd=0;stepS(s,G.n)}"); B.run("{const s=G.S[G.home];s.res=1e5;s.bd=500;s.by=6;stepS(s,G.n)}");
  const dTot = B.run("G.S[G.home].tot") - A.run("G.S[G.home].tot");
  assert.ok(Math.abs(dTot - 55) < 1e-6, `bond service of 500 at 6% + 5% principal is 55 a year: ${dTot}`);
  assert.equal(B.run("G.S[G.home].cutq"), 0);
});
test("rating follows what is owed against a year's revenue; borrowing spread follows the rating", () => {
  const g = fresh(), gr = a => g.run(`stGrade(stSpread(${a}))`);
  assert.deepEqual([0, .05, .1, .25, .4, .45, .9].map(gr), ["AA", "AA", "A", "BBB", "BBB", "BB", "B"]);
  assert.ok(g.run("stSpread(.4)") > g.run("stSpread(.1)"), "a heavier backlog costs more to borrow against");
  assert.equal(g.run("stSpread(5)"), 3.5, "the spread is capped");
  assert.ok(Math.abs(g.run("stSpread(.4)") - 2.6) < 1e-9, "Illinois 2017: backlog about 40% of revenue, about 2.6 points over the safest borrowers (to verify)");
});
test("after a year of large arrears the legislature sells bonds that clear the backlog at market yield plus the rating spread", () => {
  const g = fresh();
  g.run("{const s=G.S[G.home];s.res=-.3*s.rv;s.arq=3;s.oth+=.9*s.rv;s.sp.hlt=s.sp.hlt;G.news.length=0}");
  const rv = g.run("G.S[G.home].rv||rev(G.S[G.home])"), n = g.run("({r:G.n.r,tp:G.n.tp})");
  g.run("stepS(G.S[G.home],G.n)");
  const s = cst(g, "");
  if (s.bd === undefined || !(s.bd > 0)) assert.fail("bonds were not issued");
  assert.equal(s.res, 0, "the backlog was paid");
  assert.equal(s.arq, 0);
  assert.ok(s.by > n.r + .8 * n.tp, `yield ${s.by} exceeds the safe rate ${n.r + .8 * n.tp}`);
  assert.match(g.run("G.news.map(x=>x.h||x.t).join('|')"), /borrows to pay its backlog/);
});
test("no bond sale for small or young arrears, and none once arrears plus bonds exceed a year of revenue", () => {
  const g = fresh();
  g.run("{const s=G.S[G.home];s.res=-.05*s.rv;s.arq=9;stepS(s,G.n)}");
  assert.ok(!(g.run("G.S[G.home].bd") > 0), "arrears under a quarter of revenue are not refinanced");
  const h = fresh();
  h.run("{const s=G.S[G.home];s.res=-.4*s.rv;s.arq=1;stepS(s,G.n)}");
  assert.ok(!(h.run("G.S[G.home].bd") > 0), "arrears younger than a year are not refinanced");
  const k = fresh();
  k.run("{const s=G.S[G.home];s.res=-.4*s.rv;s.arq=9;s.bd=1.2*s.rv;s.by=7;stepS(s,G.n)}");
  assert.ok(k.run("G.S[G.home].res") < 0, "lenders are closed: the backlog stays");
});
test("bond principal is retired over time", () => {
  const g = fresh();
  g.run("{const s=G.S[G.home];s.res=1e5;s.bd=1000;s.by=5;stepS(s,G.n)}");
  assert.ok(Math.abs(g.run("G.S[G.home].bd") - 1000 * (1 - .05 / 4)) < 1e-6);
});
test("projection clones never write news or history for credit events", () => {
  const g = fresh();
  g.run("G.news.length=0;{const s=JSON.parse(JSON.stringify(G.S[G.home]));s.res=-.3*s.rv;s.arq=9;s.oth+=.9*s.rv;stepS(s,G.n)}");
  assert.equal(g.run("G.news.filter(x=>/borrows|credit rating/.test(x.h||x.t)).length"), 0);
});
test("the state budget card shows rating, unpaid-bill interest and bond service, and stays silent for a debt-free state", () => {
  const g = fresh();
  assert.doesNotMatch(g.run("ecState()"), /Credit rating/);
  g.run("{const s=G.S[G.home];s.res=-.2*s.rv;s.bd=.3*s.rv;s.by=6;s.cg='BBB'}");
  const h = g.run("ecState()");
  assert.match(h, /Credit rating BBB\./);
  assert.match(h, /late-payment interest at 12% a year/);
  assert.match(h, /service takes \d+\.\d% of revenue/);
});

// ---- war powers (docs/research/war-powers.md)
const wpGame = (seed = 47, pt = "D") => { const g = newGame("OH", pt, seed); g.run("render=function(){};lbills=function(){};G.bills=[]"); g.run("G.off=2;G.prs=G.me;G.me.P=1;G.n.q=12;frInit();G.fr.tn=60;G.fr.rd=50;G.fr.al=60;G.cap=4"); return g; };
const wpDeploy = g => { g.run("globalThis.__s=STY.frc.mk();sxAsk(__s,false)"); g.run("STY.frc.act(__s,'deploy')"); };
test("war powers: a deployment starts the 60-day clock, costs money now and again each later quarter", () => {
  const g = wpGame(); wpDeploy(g);
  assert.equal(g.run("__s.d.wp"), 1); assert.equal(g.run("__s.d.dq"), 12); assert.equal(g.run("__s.stg"), 1, "a new stage so the clock decision is a fresh question");
  const c = g.run("__s.d.c"); assert.ok(c > 2);
  g.run("G.F.bp=0;G.n.q=13;STY.frc.step(__s)");
  assert.ok(Math.abs(g.run("G.F.bp") - 4 * c * .3) < 1e-9, "upkeep is booked through the federal ledger");
});
test("war powers: the President is asked about the clock one quarter later, with three real options", () => {
  const g = wpGame(); wpDeploy(g);
  assert.equal(g.run("STY.frc.ask(__s)"), null, "not asked in the quarter of the deployment");
  g.run("G.n.q=13");
  const a = g.run("STY.frc.ask(__s)");
  assert.deepEqual(a.opts.map(o => o.id), ["auth", "own", "recall"]);
  assert.match(a.why, /real vote/);
});
test("war powers: authorization is a real, belief-driven vote that depends on party and the crisis", () => {
  const g = wpGame(47, "D");
  const yeas = (pt, sv) => g.run(`(()=>{G.prs.p='${pt}';const v=wpVote(${sv});return v.USH.y+v.USS.y})()`);
  const dPres = g.run("(()=>{G.prs.p='D';const v=wpVote(1.5);return[v.USH.by.D[0]/(v.USH.by.D[0]+v.USH.by.D[1]),v.USH.by.R[0]/(v.USH.by.R[0]+v.USH.by.R[1])]})()");
  const rPres = g.run("(()=>{G.prs.p='R';const v=wpVote(1.5);return[v.USH.by.D[0]/(v.USH.by.D[0]+v.USH.by.D[1]),v.USH.by.R[0]/(v.USH.by.R[0]+v.USH.by.R[1])]})()");
  assert.ok(dPres[0] > rPres[0] + .15, `Democrats back a Democratic President more: ${dPres[0].toFixed(2)} vs ${rPres[0].toFixed(2)}`);
  assert.ok(rPres[1] > dPres[1] + .15, `Republicans back a Republican President more: ${rPres[1].toFixed(2)} vs ${dPres[1].toFixed(2)}`);
  assert.ok(yeas("D", 2.4) > yeas("D", .8) + 50, "a graver crisis wins more votes");
  assert.equal(yeas("D", 1.5), yeas("D", 1.5), "deterministic");
});
test("war powers: an authorization vote that passes both chambers ends the clock and rallies allies", () => {
  const g = wpGame(); wpDeploy(g); g.run("G.n.q=13");
  g.run("for(const ch of ['USH','USS'])for(const m of members(ch))m.p=wpPres();G.fr.al=90");
  const al0 = g.run("G.fr.al"), out = g.run("STY.frc.act(__s,'auth')");
  assert.match(out, /Congress authorizes/); assert.equal(g.run("__s.d.wp"), 2);
  g.run("G.pub=[];G.n.q=14;STY.frc.step(__s);G.n.q=15;STY.frc.step(__s)");
  assert.equal(g.run("G.pub.filter(e=>/outlasted/.test(e.t)).length"), 0, "an authorized deployment draws no oversight");
  assert.ok(g.run("G.fr.al") >= al0, "allies are not alarmed");
});
test("war powers: a refused authorization leaves forces in place and defying Congress costs more than continuing before a vote", () => {
  const cost = (act) => { const g = wpGame(); wpDeploy(g); g.run("G.n.q=13");
    g.run("for(const ch of ['USH','USS'])for(const m of members(ch))m.p=wpPres()==='D'?'R':'D'"); // the whole Congress belongs to the other party
    if (act === "def") { const o = g.run("STY.frc.act(__s,'auth')"); assert.match(o, /refuses/); assert.equal(g.run("__s.d.wp"), 3); g.run("STY.frc.act(__s,'own')"); }
    else g.run("STY.frc.act(__s,'own')");
    g.run("G.pub=[];G.F.dfx=1;G.n.q=14;STY.frc.step(__s);G.n.q=15;STY.frc.step(__s)");
    return { pub: g.run("G.pub.filter(e=>/outlasted/.test(e.t)).reduce((a,e)=>a+e.w,0)"), dfx: g.run("G.F.dfx") }; };
  const own = cost("own"), def = cost("def");
  assert.ok(own.pub < 0 && def.pub < own.pub, `public cost ${own.pub} vs ${def.pub}`);
  assert.ok(own.dfx < 1 && def.dfx < own.dfx, "Congress trims defense funding, more when defied");
});
test("war powers: with the President's party in control, continuing on own authority draws no funding limits", () => {
  const g = wpGame(); wpDeploy(g); g.run("G.n.q=13");
  g.run("for(const ch of ['USH','USS']){G.ld[ch].maj=wpPres()}STY.frc.act(__s,'own');G.F.dfx=1;G.n.q=14;STY.frc.step(__s);G.n.q=15;STY.frc.step(__s)");
  assert.equal(g.run("G.F.dfx"), 1);
  assert.ok(g.run("G.pub.filter(e=>/outlasted/.test(e.t)).length") >= 1, "the political cost remains but is milder");
});
test("war powers: withdrawing stops upkeep and oversight, and tension rebounds", () => {
  const g = wpGame(); wpDeploy(g); g.run("G.n.q=13");
  const tn0 = g.run("G.fr.tn"); const o = g.run("STY.frc.act(__s,'recall')");
  assert.match(o, /forces come home/); assert.equal(g.run("__s.d.wp"), 4); assert.ok(g.run("G.fr.tn") > tn0);
  g.run("G.F.bp=0;G.pub=[];G.n.q=15;STY.frc.step(__s)");
  assert.equal(g.run("G.F.bp"), 0); assert.equal(g.run("G.pub.length"), 0);
});
test("war powers: an AI President asks Congress only when the count is there, otherwise continues on its own authority", () => {
  const run = friendly => { const g = wpGame(); g.run("G.off=1;G.prs={id:9,nm:'X',p:'R'}"); g.run("globalThis.__s=STY.frc.mk()");
    g.run("G.n.pp='R';G.prs.p='R';frFx(__s,'deploy');__s.d.sev=2.4");
    if (friendly) g.run("for(const ch of ['USH','USS'])for(const m of members(ch))m.p='R';G.fr.al=90"); else g.run("for(const ch of ['USH','USS'])for(const m of members(ch))m.p='D'");
    g.run("G.n.q=13;STY.frc.step(__s)"); return g; };
  const f = run(true), h = run(false);
  assert.equal(f.run("__s.d.wp"), 2, "with the votes, the President asked and Congress authorized");
  assert.ok(f.run("__s.d.vote").length === 4);
  assert.equal(h.run("__s.d.vote"), undefined, "without the votes, no vote was forced");
  assert.equal(h.run("__s.d.wpd"), 1); assert.equal(h.run("__s.d.wp"), 1, "the deployment continues on Article II authority and oversight will follow");
});

// ---- macro transmission (Okun's law): see tools/sim-macro-irf.js and docs/research/sim-fiscal-fed-review.md section 8
test("a 4-point output-gap shock raises unemployment about 1.5 points and takes real GDP about as far below its path as the gap says", () => {
  const run = shock => { const g = fresh(31 + 0, "OH"); for (let q = 0; q < 12; q++) g.run("tick(1);if(G.en)G.en.seen=1"); if (shock) g.run(`G.n.gap-=${shock}`);
    const s = []; for (let q = 0; q < 12; q++) { g.run("tick(1);if(G.en)G.en.seen=1"); s.push(g.run("({u:G.n.u,y:G.n.rgdp,gap:G.n.gap})")); } return s; };
  const a = run(0), b = run(4), du = b.map((x, i) => x.u - a[i].u), dy = b.map((x, i) => (x.y / a[i].y - 1) * 100);
  const peakU = Math.max(...du), troughY = Math.min(...dy);
  assert.ok(peakU > .8 && peakU < 3, `unemployment peaks ${peakU.toFixed(2)} points above the control (Okun: about 0.5 per point of gap)`);
  assert.ok(troughY < -1.2 && troughY > -5, `real GDP troughs ${troughY.toFixed(2)}% below the control`);
});

// ---- the recession label follows measured activity
test("recession label: begins with two quarterly declines in real output or a 0.8-point rise in unemployment, ends after two quarters of growth; not from the latent gap", () => {
  const g = fresh(); g.run("for(let i=0;i<8;i++)tick(1);");
  const set = (rows) => g.run(`(()=>{const n=G.n;n.rec=0;n.recq=0;n.hist=${JSON.stringify(rows)};n.u=${rows[rows.length - 1][4]};n.gap=-5;natRec(n);return n.rec})()`);
  const row = (y, u) => [0, y, 0, 2, u, 3, 6, 4, 100, 1];
  assert.equal(set([row(100, 4), row(101, 4), row(102, 4), row(103, 4), row(104, 4)]), 0, "growing output, flat jobs: no recession even with a deeply negative gap");
  assert.equal(set([row(100, 4), row(101, 4), row(103, 4), row(102, 4), row(101, 4)]), 1, "two quarterly declines");
  assert.equal(set([row(100, 4), row(101, 4), row(102, 4), row(103, 4.4), row(104, 4.9)]), 1, "unemployment up 0.9 from its low while output still grows");
  assert.equal(set([row(100, 4), row(101, 4), row(102, 4), row(103, 4.3), row(104, 4.6)]), 0, "unemployment up only 0.6");
  // recovery needs two quarters of growth and unemployment within 0.5 of its low
  g.run(`(()=>{const n=G.n;n.rec=1;n.recq=0;n.q=10;n.hist=${JSON.stringify([row(100, 4), row(99, 5), row(100, 5), row(101, 4.2), row(102, 4.1)])};n.u=4.1;natRec(n)})()`);
  assert.equal(g.run("G.n.rec"), 0, "output grew two quarters and joblessness is back near its low");
  g.run(`(()=>{const n=G.n;n.rec=1;n.recq=0;n.q=10;n.hist=${JSON.stringify([row(100, 4), row(99, 5), row(100, 5.2), row(101, 5.2), row(102, 5.1)])};n.u=5.1;natRec(n)})()`);
  assert.equal(g.run("G.n.rec"), 1, "growing output with unemployment still above its low is not yet a recovery");
});

// ---- governors are judged against the nation, not a fixed 5% unemployment anchor (integration blocker #113)
test("governor approval benchmarks the state against the national economy: a uniform national level moves nobody", () => {
  const mean = (uNat, hNat) => { const g = fresh(5); g.run(`(()=>{G.n.u=${uNat};G.n.h=${hNat};G.n.mood=0;for(const s of Object.values(G.S)){s.u=${uNat};s.h=${hNat};s.mood=0}for(const id of Object.values(G.sx.gv)){const m=who(id);if(m){m.ap=50;m.gq=9999}}govTick()})()`);
    return g.run("(()=>{const a=Object.values(G.sx.gv).map(id=>who(id).ap);return a.reduce((x,y)=>x+y,0)/a.length})()"); };
  const lo = mean(3, 3.5), hi = mean(8, 7);
  assert.ok(Math.abs(lo - 50) < 1.5 && Math.abs(hi - 50) < 1.5, `same-as-nation states sit at the neutral 50 whatever the national level: ${lo.toFixed(2)} (u 3) and ${hi.toFixed(2)} (u 8)`);
});
test("governor approval: a state worse than the nation sours on its governor, one better than the nation warms to them", () => {
  const ap = d => { const g = fresh(5); g.run(`(()=>{G.n.u=5;G.n.h=5;G.n.mood=0;for(const s of Object.values(G.S)){s.u=5;s.h=5;s.mood=0}G.S.TX.u=${5 + d};for(const id of Object.values(G.sx.gv)){const m=who(id);if(m){m.ap=50;m.gq=9999}}govTick()})()`); return g.run("who(G.sx.gv.TX).ap"); };
  const worse = ap(3), better = ap(-3);
  assert.ok(worse < 50 - 0.15 * 3.2 * 3 + 4 && better > 50 + 0.15 * 3.2 * 3 - 4 && better - worse > 2.5, `worse ${worse.toFixed(1)}, better ${better.toFixed(1)}`);
});
