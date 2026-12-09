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
  // the structural labor-market effect of the order is far smaller than the same size raise to the universal minimum wage
  const A = fresh(31); A.run("G.S.OH.mw=14.75");
  const m1 = g.run("(()=>{const s=G.S.OH,m=s.mw/(s.w*1000/2080*.8);return 14*s.lw*Math.max(0,m-.4)})()"), m2 = A.run("(()=>{const s=G.S.OH,m=s.mw/(s.w*1000/2080*.8);return 14*s.lw*Math.max(0,m-.4)})()");
  assert.ok(m2 > m1, "a universal raise bites on the labor market; the contractor floor does not");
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
  // a court may strike a long order down (that is its own status); what must never happen is that it is marked expired while its provisions still run
  const st = g.run("G.ex.ord.find(x=>x.nm=='Long test order').st"); assert.ok(st == "active" || st == "struck", "status " + st);
});

// ================= Part B: bug 6 and the economic engine
const lawFed = (g, txt, title = "Test Act") => g.run(`(()=>{const r=parse(__qaData.txt,G.S.OH,true);if(r.bad.length)throw new Error(JSON.stringify(r.bad));const fid=G.lid;for(const id in G.S)enact(G.S[id],{p:r.P,t:__qaData.title},"[Federal] "+__qaData.title,G.n.q,fid)})()`, { txt, title });
const sh = (g, e) => g.run(e);
test("BUG6: a shutdown closes services, builds backlogs, idles contractors and costs back pay (not just morale)", () => {
  const A = fresh(41), B = fresh(41);
  for (const g of [A, B]) tickN(g, 4);
  const perf0 = B.run("agOf('F','inf').perf"), bk0 = B.run("agOf('F','inf').bk"), u0 = B.run("G.S.OH.u");
  B.run("G.ex.sd={q:G.n.q,l:'F',end:G.n.q+3}");
  tickN(A, 3); tickN(B, 3);
  assert.ok(B.run("agOf('F','inf').bk") > bk0 + 6, "backlog builds while closed");
  assert.ok(B.run("agOf('F','inf').perf") < perf0, "agency performance falls");
  assert.ok(B.run("G.S.OH.agf.inf") < A.run("G.S.OH.agf.inf") - .04, "infrastructure/permits programs lose effectiveness");
  assert.ok(B.run("G.S.OH.agf.hou") < A.run("G.S.OH.agf.hou") - .04, "mortgage and housing services stall");
  assert.ok(B.run("G.S.OH.u") > A.run("G.S.OH.u") + .05, "contractors and government demand cut jobs: " + B.run("G.S.OH.u") + " vs " + A.run("G.S.OH.u"));
  assert.ok(B.run("G.S.OH.ec.ind[8].d") < A.run("G.S.OH.ec.ind[8].d"), "government demand falls");
  const bp = []; for (let i = 0; i < 4; i++) { tickN(B, 1); bp.push(B.run("G.F.out.bp")) }
  assert.ok(bp.some(x => x > 0), "back pay is paid once it ends: " + bp.join());
  assert.equal(B.run("G.ex.sd"), null, "the shutdown is cleared");
  assert.ok(A.run("G.F.dpt") < B.run("G.F.dpt") + 5);
});
test("federal tax laws change federal rates and federal revenue, never state budgets", () => {
  const g = fresh(42), s0 = g.run("G.S.OH.tx.inc"), f0 = g.run("G.S.OH.ftx.inc"), r0 = g.run("G.S.OH.rv||0");
  lawFed(g, "Raise income tax by 2 points", "Revenue Act"); tickN(g, 2);
  assert.equal(g.run("G.S.OH.tx.inc"), s0); assert.ok(g.run("G.S.OH.ftx.inc") > f0 + 1.9);
  const A = fresh(42); tickN(A, 2); assert.ok(g.run("G.F.rev.inc") > A.run("G.F.rev.inc") * 1.04, "federal income-tax revenue rises");
  assert.ok(Math.abs(g.run("G.S.OH.rv") - A.run("G.S.OH.rv")) < 40, "the state budget is not credited with federal taxes");
  assert.ok(g.run("G.S.OH.ec.hh[4].disp") < A.run("G.S.OH.ec.hh[4].disp"), "the taxpayers pay it");
});
test("a federal program with an absolute size is spread across states by population, not repeated 50 times", () => {
  const g = fresh(43); lawFed(g, "Build 20,000 homes over 4 years", "Homes Act"); tickN(g, 8);
  const tot = g.run("Object.values(G.S).reduce((a,s)=>a+s.laws[0].items[0].out.started,0)"), tx = g.run("G.S.TX.laws[0].items[0].out.started"), wy = g.run("G.S.WY.laws[0].items[0].out.started");
  assert.ok(tot < 20000 * 1.02 && tot > 20000 * .3, "nationwide total ~20,000 (ramping), got " + tot); assert.ok(tx > wy * 10);
});
test("accounting identities: taxes paid equal federal revenue; the ledger and the debt balance; no negative populations or prices", () => {
  const g = fresh(44); tickN(g, 12);
  const o = g.run(`(()=>{const F=G.F,r=F.rev,hh=Object.values(G.S).reduce((a,s)=>a+s.pop*s.ec.fedPc/1000,0);return{hh,types:r.inc+r.pay+r.corp+r.exc,tot:r.tot,pol:r.pol,out:F.out.tot}})()`);
  assert.ok(Math.abs(o.hh / o.types - 1) < .02, `household federal taxes ${o.hh} vs revenue by type ${o.types}`);
  const d0 = g.run("G.F.debt"), bal = g.run("G.F.out.tot-G.F.rev.tot"); tickN(g, 1);
  const d1 = g.run("G.F.debt"), bal1 = g.run("G.F.out.tot-G.F.rev.tot"); assert.ok(Math.abs((d1 - d0) - bal1 / 4) < Math.max(5, Math.abs(bal1) * .02), `debt change ${d1 - d0} vs deficit/4 ${bal1 / 4}`);
  assert.equal(g.run("Object.values(G.S).every(s=>s.pop>0&&s.w>0&&s.h>=2&&s.h<=12&&s.u>=2&&s.u<=16&&s.pov>=0&&s.pov<=40&&s.ec.hs.vac>0&&s.ec.hh.every(z=>isFinite(z.disp)&&z.hd>=0&&z.hd<=1))"), true);
  assert.equal(g.run("Object.values(G.S).every(s=>Object.values(s.ec.dm).every(isFinite)&&s.ec.dm.yo>0&&s.ec.dm.wk>0&&s.ec.dm.ol>0)"), true);
  // state ledger: reserve moves by (revenue - spending)/4 unless the balanced-budget rule cuts
  const S = fresh(45); S.run("sxTick=function(){}"); tickN(S, 3); const r0 = S.run("G.S.OH.res"); tickN(S, 1); const dr = S.run("G.S.OH.res") - r0, led = S.run("(G.S.OH.rv-G.S.OH.tot)/4");
  assert.ok(Math.abs(dr - led) < 1 || S.run("G.S.OH.res") == 0, `state reserve ${dr} vs ${led}`);
});
test("stability: 10, 30 and 50 simulated years stay finite and plausible, in several states", () => {
  const chk = (g, yrs, lbl) => { const o = g.run(`(()=>{const n=G.n,F=G.F;return{u:n.u,inf:n.inf,r:n.r,mr:n.mr,gdp:n.gdp,dpt:F.dpt,debt:F.debt,def:F.def,fin:Object.values(G.S).every(s=>['u','w','pop','pov','h','res','inv','rv','tot'].every(k=>isFinite(s[k]))&&s.pop>0&&s.u>=2&&s.u<=16&&s.h>=2&&s.h<=12),maxU:Math.max(...Object.values(G.S).map(s=>s.u)),minU:Math.min(...Object.values(G.S).map(s=>s.u))}})()`);
    assert.ok(o.fin, lbl + ": all state values finite and in range"); assert.ok(o.u > 2 && o.u < 12, `${lbl}: national unemployment ${o.u}`); assert.ok(o.inf > 0 && o.inf < 9, `${lbl}: inflation ${o.inf}`);
    assert.ok(o.dpt > 30 && o.dpt < 300, `${lbl}: debt/GDP ${o.dpt}`); assert.ok(o.mr > 2 && o.mr <= 16); assert.ok(o.gdp > 0 && isFinite(o.gdp)); return o };
  for (const [st, seed] of [["OH", 51], ["CA", 52], ["TX", 53]]) { const g = fresh(seed, st); tickN(g, 40); chk(g, 10, st + " 10y") }
  const g = fresh(55, "NY"); tickN(g, 120); chk(g, 30, "NY 30y"); tickN(g, 80); const o = chk(g, 50, "NY 50y");
  assert.ok(o.maxU - o.minU < 11, "state unemployment rates do not diverge forever");
});
test("extreme policy: confiscatory taxes, huge spending, wage shocks and housing reform behave sensibly", () => {
  const base = fresh(61), hi = fresh(61), lo = fresh(61);
  // Ohio's baseline law has no corporate income tax; this scenario compares rates around the old generic schedule
  for (const g of [base, hi, lo]) g.run("G.S.OH.tx.inc=4.5;G.S.OH.tx.corp=6");
  hi.run("G.S.OH.tx.inc=20;G.S.OH.tx.corp=15;G.S.OH.tx.sal=12"); lo.run("G.S.OH.tx.inc=3;G.S.OH.tx.corp=2");
  for (const g of [base, hi, lo]) tickN(g, 16);
  const Y = (g, e) => g.run("G.S.OH." + e);
  assert.ok(Y(hi, "pop") < Y(base, "pop") && Y(lo, "pop") > Y(hi, "pop"), "capital and people leave a confiscatory state");
  assert.ok(Y(hi, "inv") < Y(base, "inv") && Y(lo, "inv") >= Y(base, "inv") - .01);
  assert.ok(Y(hi, "rv") > Y(base, "rv") && Y(hi, "rv") < Y(base, "rv") * 2.4 && isFinite(Y(hi, "res")), "a Laffer curve: rates quadruple, revenue does not: " + Y(hi, "rv") + " vs " + Y(base, "rv"));
  const mw = fresh(62), mw0 = fresh(62); mw.run("G.S.OH.mw=22"); for (const g of [mw, mw0]) tickN(g, 12);
  assert.ok(mw.run("G.S.OH.u") > mw0.run("G.S.OH.u") + .3, "a high wage floor costs jobs"); assert.ok(mw.run("G.S.OH.ec.ind[7].e") < mw0.run("G.S.OH.ec.ind[7].e"), "low-wage hospitality shrinks first");
  const rf = fresh(66), r0 = fresh(66); rf.run("G.S.OH.reg=1"); for (const g of [rf, r0]) tickN(g, 24);
  assert.ok(rf.run("G.S.OH.ec.hs.bd") > r0.run("G.S.OH.ec.hs.bd") && rf.run("G.S.OH.h") < r0.run("G.S.OH.h"), "light land-use regulation builds more homes (more people move in to fill them) and lowers prices");
  assert.ok(isFinite(Y(hi, "pov")) && Y(hi, "pov") <= 40);
});
test("counterfactuals on identical seeds: tariffs, deficits and recessions have the expected causes", () => {
  const A = fresh(72), B = fresh(72); lawFed(B, "Raise tariffs by 15 points", "Tariff Act"); for (const g of [A, B]) tickN(g, 16);
  assert.ok(B.run("G.n.tf") > 8, "effective tariff rises with a lag: " + B.run("G.n.tf")); const mi = g => g.run("G.n.hist.slice(-8).reduce((a,r)=>a+r[3],0)/8");
  // One seed pair is dominated by unrelated random events (any other change to the random draws moves it by about a point), so the effect is measured over eight seed pairs:
  // the mean difference is +0.5 to +0.8 points and seven of eight pairs are positive.
  const dif = []; for (const sd of [72, 73, 74, 75, 76, 77, 78, 79]) { const a = fresh(sd), b = sd === 72 ? B : fresh(sd); if (sd !== 72) { lawFed(b, "Raise tariffs by 15 points", "Tariff Act"); tickN(a, 16); tickN(b, 16) } dif.push(sd === 72 ? mi(B) - mi(A) : mi(b) - mi(a)) }
  const mean = dif.reduce((x, y) => x + y, 0) / dif.length;
  assert.ok(mean > 0.2 && dif.filter(x => x > 0).length >= 6, "tariffs raise average inflation over the following two years: mean " + mean.toFixed(2) + " points, per seed " + dif.map(x => x.toFixed(2)));
  assert.ok(B.run("G.F.rev.tar") > A.run("G.F.rev.tar") * 5 + 20, "customs revenue appears"); assert.ok(B.run("G.n.rt") > A.run("G.n.rt"), "partners retaliate");
  assert.ok(B.run("G.n.rgdp") < A.run("G.n.rgdp") * 1.0, "real output ends lower with the tariff");
  // deficits: bigger unfunded federal spending raises the term premium and mortgage rate
  const C = fresh(72), D = fresh(72); lawFed(D, "Spend $120 per person on healthcare. Spend $120 per person on education", "Spending Act"); for (const g of [C, D]) tickN(g, 8);
  assert.ok(D.run("G.F.out.gr") > C.run("G.F.out.gr") * 1.03, "federal grants outlay rises: " + D.run("G.F.out.gr") + " vs " + C.run("G.F.out.gr"));
  // a state without the spending does not pay for it
  assert.ok(Math.abs(D.run("G.S.OH.tot") - C.run("G.S.OH.tot")) < 25);
  // the Fed is independent: the same shock, a hawkish vs dovish chair, yields different rates
  const H = fresh(73), L = fresh(73); H.run("G.fed.hawk=1"); L.run("G.fed.hawk=-1"); for (const g of [H, L]) tickN(g, 8);
  assert.ok(H.run("G.n.r") > L.run("G.n.r") + .3, "the chair’s lean moves rates");
});
test("tariffs are federal: a state legislature cannot pass them; the bill desk says why", () => {
  const g = fresh(81); assert.deepEqual(g.run(`parse("Raise tariffs by 5 points",G.S.OH).P.map(p=>[p.t,p.d])`), [["tariff", 5]]);
  g.run("G.off=0;syncSeat();TXT='Raise tariffs by 5 points. Spend $50 per person on education';ICH='SH';an()"); assert.ok(g.run("DR.bad.some(b=>/only Congress and the President/.test(b.why))")); assert.equal(g.run("DR.P.some(p=>p.t=='tariff')"), false);
  const e = fresh(82); asExec(e, "prs"); e.run("tick(1);G.cap=4;xOrder('tariff',null);tick(1)"); assert.ok(e.run("G.F.tar") >= 5, "an executive order sets tariffs: " + e.run("G.F.tar"));
});
test("bill analysis shows who gains, industries, uncertainty and renders; the Economy tab renders every view", () => {
  const g = fresh(91); tickN(g, 4); g.run("TXT='Pay $2,000 a year to households earning under $30,000. Raise income tax by 1 point on incomes over $200,000';ICH=introOpts()[0];an()");
  assert.ok(g.run("DR.rng&&DR.rng.lo&&DR.rng.hi")); const html = g.run("rD()"); assert.ok(/Who gains, who pays/.test(html) && /Uncertainty/.test(html) && /Lowest fifth/.test(html));
  assert.ok(g.run("DR.B.ec.hh[0].disp") > g.run("DR.A.ec.hh[0].disp"), "the transfer raises the bottom fifth’s income");
  for (const sub of ["ov", "st", "fed"]) { g.run(`ESUB='${sub}';tab='Economy';render()`); const h = g.el("app").innerHTML; assert.ok(h.includes("kpis") && !/NaN|undefined/.test(h), sub); }
});
test("economic developments become news and group letters; saves from v8 migrate", () => {
  const g = fresh(92); g.run("G.S.OH.ec.he=[];G.econK={}"); tickN(g, 3);
  g.run("G.S.OH.ec.he=[G.S.OH.ec.ind.map(z=>z.e*1.2),[],[],[]];econEvents()"); assert.ok(g.run("G.news.some(n=>/Layoffs hit|layoffs|Boom/i.test(n.t||n[0]||''))") || g.run("G.inbox.some(i=>i.k=='ecn')"), "a real labor-market development is reported");
  g.run("G.inbox.push({id:9999,k:'ecn',q:G.n.q,due:G.n.q+3,st:'open',g:'lab',iss:'inf',t:'x',body:'y',opts:[{id:'pledge',l:'p'}]});inboxAct(9999,'pledge')"); assert.ok(g.run("G.plat.includes('inf')"));
  const txt = g.run("saveText()"), o = JSON.parse(txt); o.v = 8; delete o.G.F; delete o.G.fed; delete o.G.n.mr; delete o.G.n.hist; for (const id in o.G.S) delete o.G.S[id].ec;
  const h = fresh(93); assert.equal(h.run(`loadText(${JSON.stringify(JSON.stringify(o))})`), true); tickN(h, 6);
  assert.ok(h.run("G.F.dpt") > 50 && h.run("G.S.OH.ec.hh.length") == 5 && isFinite(h.run("G.n.mr")));
});
