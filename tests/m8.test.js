const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");
const fresh = (seed = 21, st = "OH", pt = "D") => { const g = newGame(st, pt, seed); g.run("lbills=function(){};scandal=function(){};G.bills=[]"); return g; };
const asExec = (g, k) => g.run(`(()=>{const w={nm:G.me.nm,p:G.me.p,ideo:G.me.ideo,int:G.me.int,id:0,P:1};setExec('${k}',w,"defeated");G.off=${k == "gov" ? 1 : 2}})()`);
const tickN = (g, n) => { for (let i = 0; i < n; i++) g.run("tick(1)"); };

// ================= Part A: the six independently reproduced bugs
test("BUG1: the contractor wage order covers only contract workers; the general minimum wage never moves", () => {
  const g = fresh(31); asExec(g, "gov"); g.run("tick(1);xNomAll('S');G.cap=4");
  g.run("G.S.OH.mw=14");const mw0 = g.run("G.S.OH.mw"), u0 = g.run("G.S.OH.u");
  g.run("xOrder('wage',null);tick(1)");
  const o = g.run("G.ex.ord[G.ex.ord.length-1]"); assert.equal(o.nm, "Raise the wage floor for government contractors");
  assert.equal(g.run("G.S.OH.mw"), mw0, "the universal minimum wage is untouched");
  assert.ok(g.run("G.S.OH.cmw") > 0, "a separate contractor floor is in force");
  assert.ok(!g.run("G.S.OH.laws.some(l=>l.ord&&l.items.some(i=>i.p.t=='mw'))"), "the order contains no minimum-wage provision");
  const cov = g.run("cmwCov(G.S.OH)/.48"); assert.ok(cov > 0.005 && cov < 0.05, "covers a few percent of workers, not everyone: " + cov);
  assert.ok(g.run("G.S.OH.px.cost") > 0, "public contracts cost more");
  // other states (state-level order) keep their own cmw at zero
  assert.equal(g.run("G.S.TX.cmw||0"), 0);
  // the structural labour-market effect of the order is far smaller than the same size raise to the universal minimum wage
  const A = fresh(31); A.run("G.S.OH.mw=14.75");
  const m1 = g.run("(()=>{const s=G.S.OH,m=s.mw/(s.w*1000/2080*.8);return 14*s.lw*Math.max(0,m-.4)})()"), m2 = A.run("(()=>{const s=G.S.OH,m=s.mw/(s.w*1000/2080*.8);return 14*s.lw*Math.max(0,m-.4)})()");
  assert.ok(m2 > m1, "a universal raise bites on the labour market; the contractor floor does not");
  assert.ok(Math.abs(g.run("G.S.OH.u") - u0) < 1.5);
});
test("BUG1: a bill that says 'contractors' becomes a contractor provision, never the minimum wage", () => {
  const g = fresh(32);
  const r = g.run("parse('Require government contractors to pay $1.50 more per hour.',G.S.OH)");
  assert.equal(r.bad.length, 0); assert.equal(r.P.length, 1); assert.equal(r.P[0].t, "cmw"); assert.equal(r.P[0].d, 1.5);
  assert.ok(/contractors/.test(g.run(`D(${JSON.stringify(r.P[0])},G.S.OH)`)));
  const r2 = g.run("parse('Raise the minimum wage by $1.',G.S.OH)"); assert.equal(r2.P[0].t, "mw");
});

test("BUG2: repealing a law while it is enjoined means a later ruling can never revive it", () => {
  const g = fresh(33); const tx0 = g.run("G.S.OH.tx.sal");
  g.run("(()=>{const s=G.S.OH;const L=enact(s,{p:[{t:'tax',k:'sal',d:1}],t:'Test'},'Test',G.n.q);globalThis.__L=L.id})()");
  assert.equal(g.run("G.S.OH.tx.sal"), tx0 + 1);
  g.run("globalThis.__c={id:901,refs:[['OH',globalThis.__L]]};ctSet(globalThis.__c,[0],'enj')");
  assert.equal(g.run("G.S.OH.tx.sal"), tx0, "the injunction pauses the tax");
  g.run("repealLaw(G.S.OH,globalThis.__L)");
  assert.equal(g.run("G.S.OH.laws.find(l=>l.id==globalThis.__L).st"), "repealed");
  g.run("ctSet(globalThis.__c,[0],'act')"); // the court later upholds / lifts the injunction
  assert.equal(g.run("G.S.OH.tx.sal"), tx0, "a repealed law is not reactivated by a later ruling");
  assert.notEqual(g.run("G.S.OH.laws.find(l=>l.id==globalThis.__L).items[0].st"), "active");
  assert.equal(g.run("G.S.OH.laws.find(l=>l.id==globalThis.__L).st"), "repealed");
});
test("BUG3: overlapping injunctions are tracked independently; a provision returns only when nothing blocks it", () => {
  const g = fresh(34); const tx0 = g.run("G.S.OH.tx.sal");
  g.run("(()=>{const s=G.S.OH;const L=enact(s,{p:[{t:'tax',k:'sal',d:1}],t:'Test'},'Test',G.n.q);globalThis.__L=L.id;globalThis.__a={id:911,refs:[['OH',L.id]]};globalThis.__b={id:912,refs:[['OH',L.id]]}})()");
  g.run("ctSet(globalThis.__a,[0],'enj');ctSet(globalThis.__b,[0],'enj')");
  assert.equal(g.run("G.S.OH.tx.sal"), tx0); assert.equal(g.run("G.S.OH.laws.find(l=>l.id==globalThis.__L).items[0].blk.length"), 2);
  g.run("ctSet(globalThis.__a,[0],'act')");
  assert.equal(g.run("G.S.OH.tx.sal"), tx0, "still blocked by the second case");
  assert.equal(g.run("G.S.OH.laws.find(l=>l.id==globalThis.__L).items[0].st"), "enj");
  g.run("ctSet(globalThis.__b,[0],'act')");
  assert.equal(g.run("G.S.OH.tx.sal"), tx0 + 1, "restored once nothing blocks it");
  // an injunction plus a final strike: lifting the injunction must not undo the strike
  g.run("ctSet(globalThis.__a,[0],'enj');ctSet(globalThis.__b,[0],'void');ctSet(globalThis.__a,[0],'act')");
  assert.equal(g.run("G.S.OH.tx.sal"), tx0); assert.equal(g.run("G.S.OH.laws.find(l=>l.id==globalThis.__L).items[0].st"), "void");
  // applying the same case twice does not double-count it
  g.run("ctSet(globalThis.__a,[0],'enj');ctSet(globalThis.__a,[0],'enj')"); assert.equal(g.run("G.S.OH.laws.find(l=>l.id==globalThis.__L).items[0].blk.filter(b=>b.c==911).length"), 1);
});

test("BUG4: a fiscal year can have only one budget; reopening or re-enacting cannot stack spending", () => {
  const g = fresh(35); asExec(g, "gov"); g.run("tick(1);xNomAll('S')");
  g.run("for(let i=0;i<10&&(!G.ex.bud||G.ex.bud.st=='done'||!G.ex.bud.req);i++)tick(1)");
  g.run("G.sen.forEach(m=>{if(!m.P){m.p='D';m.rel=30}});G.leg.forEach(m=>{if(!m.P){m.p='D';m.rel=30}});bSet('edu',2)");
  const fy = g.run("G.ex.bud.fy"), e0 = g.run("G.S.OH.sp.edu");
  g.run("bEnact(0)"); const e1 = g.run("G.S.OH.sp.edu"); assert.ok(e1 > e0);
  const laws = g.run("G.S.OH.laws.filter(l=>/Budget/.test(l.title)).length");
  g.run("bOpen()"); assert.equal(g.run("G.ex.bud.st"), "done", "the enacted budget is not reopened for the same fiscal year");
  g.run("G.ex.bud.st='draft';bEnact(0);bEnact(1)");
  assert.equal(g.run("G.S.OH.sp.edu"), e1, "no second increase"); assert.equal(g.run("G.S.OH.laws.filter(l=>/Budget/.test(l.title)).length"), laws);
  assert.equal(g.run("G.ex.bud.fy"), fy);
});

test("BUG5: executive orders whose provisions have ended are marked expired, not active", () => {
  const g = fresh(36); asExec(g, "gov"); g.run("tick(1);xNomAll('S');G.cap=4");
  g.run("mkOrder('S',{nm:'Short test order',doc:'ultra',key:'reg',P:()=>[{t:'reg',d:-1,len:2,o:1}],proc:0,ag:'com',dir:.5,g:[]})");
  const id = g.run("G.ex.ord[G.ex.ord.length-1].id"); assert.equal(g.run(`G.ex.ord.find(x=>x.id==${id}).st`), "active");
  tickN(g, 4);
  assert.equal(g.run(`G.ex.ord.find(x=>x.id==${id}).st`), "expired"); assert.ok(g.run(`G.ex.ord.find(x=>x.id==${id}).end`) != null);
  assert.ok(!g.run("G.ex.ord.filter(x=>x.st=='active').some(x=>x.nm=='Short test order')"));
  // a long order stays active
  g.run("mkOrder('S',{nm:'Long test order',doc:'ultra',key:'reg',P:()=>[{t:'reg',d:1,len:12,o:1}],proc:0,ag:'com',dir:.5,g:[]})"); tickN(g, 4);
  assert.equal(g.run("G.ex.ord.find(x=>x.nm=='Long test order').st"), "active");
});
