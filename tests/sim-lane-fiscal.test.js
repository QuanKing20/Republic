// Claude 1 (simulation lane) regression tests: Federal Reserve handover, state budget shortfall accounting, fiscal title exclusion.
// Sources: Federal Reserve Act s.10 (chair designated for a four-year term); NASBO "Budget Processes in the States" (balanced-budget
// rules are met by reserves, mid-year cuts and, when those fall short, deferred payments), see docs/research/sim-fiscal-fed-review.md.
const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");
const fresh = (seed = 42, st = "OH", pt = "D") => { const g = newGame(st, pt, seed); g.run("render=function(){}"); return g; };

test("Fed handover: the quarter a new chair takes office is set by the NEW chair's lean, not the predecessor's", () => {
  const g = fresh();
  g.run("G.n.pp='R';G.fed.hawk=-0.9;{let q=G.n.q;while(hn(G.n.fsd,q)<FEDRE)q++;G.n.q=q;G.fed.end=q}"); // a quarter whose draw is a replacement, not a reappointment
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
  a.run(`G.n.q=${qa};G.fed.end=${qa};G.fed.hawk=.4`);
  const nm = a.run("G.fed.nm");
  a.run("fedTick()");
  assert.equal(a.run("G.fed.nm"), nm, "reappointed: same person");
  assert.equal(a.run("G.fed.end"), qa + 16, "a new four-year term");
  assert.equal(a.run("G.fed.tm"), 2);
  assert.equal(a.run("G.fed.hawk"), .4);
  assert.match(a.run("G.news[0].h||G.news[0].t"), /reappointed to chair/);
  // reappointment and replacement leave the shared random stream in exactly the same place
  const c = fresh(); c.run(`G.n.q=${qa};G.fed.end=${qa};G.fed.hawk=.4;fedTick()`);
  const d = fresh(); d.run(`G.n.q=${qb};G.fed.end=${qb};fedTick()`);
  assert.equal(c.run("G.fed.tm"), 2, "one game reappointed");
  assert.equal(d.run("G.fed.tm"), undefined, "the other replaced the chair");
  assert.equal(c.run("rnd()"), d.run("rnd()"));
  // replaying the same game gives the same draw (deterministic)
  assert.equal(fresh().run(`hn(G.n.fsd,${qa})`), fresh().run(`hn(G.n.fsd,${qa})`));
});
test("Fed reappointment rate over many term ends is close to the recorded 7 of 12", () => {
  const g = fresh(); let n = 0, k = 0;
  for (let q = 0; q < 4000; q++) { n++; if (g.run(`hn(G.n.fsd,${q})<FEDRE`)) k++; }
  assert.ok(Math.abs(k / n - 7 / 12) < .03, `${k}/${n}`);
});
