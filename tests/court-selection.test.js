// Each state chooses its supreme court the way it really does: seats, term, who appoints, who votes.
const test = require("node:test"), assert = require("node:assert");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
const mk = (st, seed, role) => { const g = load(); g.run(`newGame({st:"${st}",pt:"D",sd:${seed},nm:"QA",start:"office",age:50});G.intro=0;MN.on=0`);
  g.run("lbills=function(){};scandal=function(){};G.bills=[];render=function(){}");
  if (role) { g.run(`(()=>{const w={nm:G.me.nm,p:G.me.p,ideo:G.me.ideo,int:G.me.int,id:0,P:1};setExec('gov',w,"defeated");G.off=1})()`); g.run("tick(1);xNomAll('S')"); } return g; };
test("the table covers all 50 states with the published counts: 8 partisan, 14 nonpartisan election states, two legislatures", () => {
  const g = load(); g.run(`newGame({st:"OH",pt:"D",sd:1,nm:"QA",start:"office",age:50});G.intro=0;MN.on=0`);
  const T = JSON.parse(g.run("JSON.stringify(CTSEL)")); const c = {}; for (const k in T) c[T[k][0]] = (c[T[k][0]] || 0) + 1;
  assert.equal(Object.keys(T).length, 50); assert.equal(c.pe, 8); assert.equal(c.ne, 14); assert.equal(c.lg, 2);
});
test("a new game seats the state's real number of justices", () => {
  for (const [st, n] of [["OH", 7], ["TX", 9], ["WV", 5], ["RI", 5], ["OK", 9]]) assert.equal(mk(st, 24).run("G.ct.sc.S.length"), n, st);
});
test("an elected bench follows the state: Alabama's is conservative, California's is not", () => {
  const mean = st => { const g = mk(st, 24); return g.run("G.ct.sc.S.map(i=>G.pool[i].ph).reduce((a,b)=>a+b,0)/G.ct.sc.S.length"); };
  assert.ok(mean("AL") > .2, "Alabama justices lean conservative: " + mean("AL")); assert.ok(mean("MA") < mean("AL"), "Massachusetts is to the left of Alabama");
});
test("the Courts tab says how this state chooses its justices", () => {
  assert.match(mk("OH", 24).run("ctSelText()"), /Ohio elects its Supreme Court justices in partisan elections to 6-year terms/);
  assert.match(mk("TN", 24).run("ctSelText()"), /governor appoints Supreme Court justices from a nominating commission/);
  assert.match(mk("NJ", 24).run("ctSelText()"), /governor nominates and the .* confirms/);
  assert.match(mk("VA", 24).run("ctSelText()"), /legislature elects the Supreme Court justices/);
});
test("in a state with no confirmation vote the governor's appointment seats the justice at once", () => {
  const g = mk("OH", 24, "gov"); g.run("G.ct.sc.S.forEach((id,i)=>{});const v={lv:'S',i:0,q:G.n.q,f:0};G.ct.sc.S[0]=null;G.ct.vac.push(v);ctNom('S',v)");
  const it = g.run("openI().find(i=>i.sub=='nom')"); assert.ok(it); assert.doesNotMatch(it.opts.map(o => o.l).join("|"), /outlook/); assert.match(it.why, /Nobody votes on the appointment/);
  g.run(`inboxAct(${it.id},'c0')`); assert.ok(g.run("!!G.ct.sc.S[0]"), "seated immediately");
});
test("in a confirmation state the outlook and the vote still apply", () => {
  const g = mk("NJ", 24, "gov"); g.run("const v={lv:'S',i:0,q:G.n.q,f:0};G.ct.sc.S[0]=null;G.ct.vac.push(v);ctNom('S',v)");
  const it = g.run("openI().find(i=>i.sub=='nom')"); assert.ok(it); assert.match(it.opts.map(o => o.l).join("|"), /outlook/);
});
test("voters remove a justice far from the state's lean at the end of a term, and the new one matches the voters", () => {
  let removed = 0;
  for (let seed = 24; seed < 40; seed++) { const g = mk("AL", seed); g.run("G.S.AL.lean=-26;const j=G.pool[G.ct.sc.S[0]];j.ph=-.9;j.te=G.n.q"); const id0 = g.run("G.ct.sc.S[0]"); g.run("ctStand()");
    if (g.run("G.ct.sc.S[0]") !== id0) { removed++; assert.ok(g.run("G.pool[G.ct.sc.S[0]].ph") > -.3, "the replacement is not as liberal as the justice the voters removed"); assert.ok(g.run("G.news.some(n=>/Voters replace Justice/.test(JSON.stringify(n)))")); } }
  assert.ok(removed >= 4, "a justice at odds with the electorate is often removed: " + removed);
});
test("a justice who matches the electorate is almost always kept; appointed-for-life benches never face voters", () => {
  let kept = 0; for (let seed = 24; seed < 40; seed++) { const g = mk("AL", seed); g.run("const j=G.pool[G.ct.sc.S[0]];j.ph=.7;j.te=G.n.q"); const id0 = g.run("G.ct.sc.S[0]"); g.run("ctStand()"); if (g.run("G.ct.sc.S[0]") === id0) kept++; }
  assert.ok(kept >= 14, "kept " + kept);
  const g = mk("NJ", 24); const ids = g.run("JSON.stringify(G.ct.sc.S)"); g.run("G.ct.sc.S.forEach(i=>{G.pool[i].te=G.n.q});ctStand()"); assert.equal(g.run("JSON.stringify(G.ct.sc.S)"), ids);
});
test("the state's court is named in full, not by its postal code", () => {
  const g = mk("OH", 24); assert.equal(g.run("CTN('S')"), "Ohio Supreme Court"); assert.match(g.run("G.pool[G.ct.sc.S[0]].now"), /^Justice, Ohio Supreme Court$/);
});
