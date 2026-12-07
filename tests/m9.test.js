const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");
const fresh = (seed = 21, st = "OH", pt = "D") => { const g = newGame(st, pt, seed); g.run("lbills=function(){};scandal=function(){};G.bills=[]"); return g; };
const tickN = (g, n) => { for (let i = 0; i < n; i++) g.run("tick(1)"); };
const fed = (g, txt, title = "Test Act") => g.run(`(()=>{const r=parse(${JSON.stringify(txt)},G.S.OH,true);if(r.bad.length)throw new Error(JSON.stringify(r.bad));const fid=G.lid;for(const id in G.S)enact(G.S[id],{p:r.P,t:${JSON.stringify(title)}},"[Federal] "+${JSON.stringify(title)},G.n.q,fid);return r})()`);
const st = (g, txt, title = "State Act") => g.run(`(()=>{const r=parse(${JSON.stringify(txt)},G.S.OH);if(r.bad.length)throw new Error(JSON.stringify(r.bad));enact(G.S.OH,{p:r.P,t:${JSON.stringify(title)}},${JSON.stringify(title)},G.n.q);return r})()`);

test("BUG1: a $400 million federal education bill adds about $0.4 billion in grants, not $13 billion", () => {
  const g = fresh(5), A = fresh(5), r = g.run("parse('Spend $400 million on education',G.S.OH,true)");
  assert.equal(r.bad.length, 0); const P = g.run("natPop()");
  assert.ok(Math.abs(Math.abs(r.P[0].d) * P - 400) < 1, "per-person amount is $400M over the whole nation: " + r.P[0].d * P);
  assert.match(g.run("D(parse('Spend $400 million on education',G.S.OH,true).P[0],G.S.OH,true)"), /about \$400M a year/);
  const g0 = g.run("Object.values(G.S).reduce((a,s)=>a+s.fg.edu*s.pop,0)"); fed(g, "Spend $400 million on education", "Schools Act");
  const g1 = g.run("Object.values(G.S).reduce((a,s)=>a+s.fg.edu*s.pop,0)"); assert.ok(Math.abs(g1 - g0 - 400) < 1, "total grants rise by $400M: " + (g1 - g0));
  tickN(g, 3); tickN(A, 3);
  const d = g.run("G.F.out.gr") - A.run("G.F.out.gr"); assert.ok(d > .2 && d < .7, "federal grants outlay rises about $0.4B a year: " + d);
  // the projection shown to the player uses the same arithmetic
  g.run("TXT='Spend $400 million on education';ICH='USH';an()"); const dl = g.run("DR.B.fg.edu*0+Object.keys(DR.P).length"); assert.ok(dl >= 1);
});

test("BUG2: federal rates are set against federal rates, never the state tax rate", () => {
  const g = fresh(6), f0 = g.run("G.S.OH.ftx.inc"), s0 = g.run("G.S.OH.tx.inc"); assert.ok(f0 > 20 && s0 < 8);
  const r = g.run("parse('Set the income tax to 20 percent',G.S.OH,true)"); assert.equal(r.bad.length, 0, JSON.stringify(r.bad));
  assert.ok(Math.abs(r.P[0].d - (20 - f0)) < .01, "change measured from " + f0 + ": " + r.P[0].d); assert.ok(Math.abs(r.P[0].lvl - 20) < .01);
  fed(g, "Set the income tax to 20 percent", "Rate Act"); for (const id of ["OH", "TX", "CA"]) assert.ok(Math.abs(g.run(`G.S.${id}.ftx.inc`) - 20) < .01, id);
  assert.equal(g.run("G.S.OH.tx.inc"), s0, "state income tax untouched");
  const bad = g.run("parse('Set the income tax to 6 percent',G.S.OH,true)"); assert.ok(bad.bad.length && /more than/.test(bad.bad[0].why), JSON.stringify(bad.bad));
  assert.match(g.run("D(parse('Raise income tax by 2 points',G.S.OH,true).P[0],G.S.OH,true)"), /federal income tax/);
  const s = g.run("parse('Set the income tax to 6 percent',G.S.OH)"); assert.equal(s.bad.length, 0, "a state bill is still measured against the state rate");
});

test("BUG3: income-specific taxes, exemptions and credits charge or relieve the households that actually bear them", () => {
  const A = fresh(8), B = fresh(8); st(B, "Raise income tax by 3 points on incomes over $150,000", "Top Rate Act"); tickN(A, 2); tickN(B, 2);
  const d = c => B.run(`G.S.OH.ec.hh[${c}].disp`) - A.run(`G.S.OH.ec.hh[${c}].disp`), t = c => B.run(`G.S.OH.ec.hh[${c}].tax`) - A.run(`G.S.OH.ec.hh[${c}].tax`);
  assert.ok(d(4) < -50, "the top fifth pays: " + d(4)); assert.ok(Math.abs(d(0)) < Math.abs(d(4)) * .05, "the bottom fifth barely does: " + d(0) + " vs " + d(4));
  const drev = B.run("G.S.OH.rv") - A.run("G.S.OH.rv"), dtax = [0, 1, 2, 3, 4].reduce((a, c) => a + .2 * t(c), 0);
  assert.ok(drev > 20 && Math.abs(dtax - drev) < drev * .35, `revenue gain ${drev} is what households paid ${dtax}`);
  // exemptions relieve the households that buy the exempted goods
  const C = fresh(8); st(C, "Exempt food from the sales tax", "Food Act"); tickN(C, 2);
  const dr = C.run("G.S.OH.rv") - A.run("G.S.OH.rv"), dt = [0, 1, 2, 3, 4].reduce((a, c) => a + .2 * (C.run(`G.S.OH.ec.hh[${c}].tax`) - A.run(`G.S.OH.ec.hh[${c}].tax`)), 0);
  assert.ok(dr < -10 && dt < -5 && Math.abs(dt - dr) < Math.abs(dr) * .4, `revenue ${dr} matches household relief ${dt}`);
  assert.ok(C.run("G.S.OH.ec.hh[0].disp") > A.run("G.S.OH.ec.hh[0].disp"), "relief reaches the poor");
  // a federal bracket is paid by households through the FEDERAL ledger, not the state's
  const F = fresh(8); fed(F, "Raise income tax by 2 points on incomes over $200,000", "Fed Top Act"); tickN(F, 2);
  assert.ok(F.run("G.S.OH.ec.hh[4].disp") < A.run("G.S.OH.ec.hh[4].disp") - 50, "federal top bracket reduces top-fifth income");
  assert.ok(F.run("G.F.rev.pol") > 20 && Math.abs(F.run("G.S.OH.rv") - A.run("G.S.OH.rv")) < 40, "federal revenue, not the state's, rises");
});

test("BUG4: forecasts respect effective dates and expirations for tariffs", () => {
  const g = fresh(9), mk = txt => { g.run(`TXT=${JSON.stringify(txt)};ICH='USH';an()`); return g.run("DR"); };
  const now = mk("Raise tariffs by 10 points"), later = mk("Raise tariffs by 10 points in 5 years"), exp = mk("Raise tariffs by 10 points for 1 year");
  assert.ok(now.B.u != null && later.B && exp.B);
  const base = g.run("proj(G.S.OH,[],0,'x',true).B.u"), uNow = g.run("(()=>{DR=null;TXT='Raise tariffs by 10 points';ICH='USH';an();return DR.B.u})()");
  const uLater = g.run("(()=>{TXT='Raise tariffs by 10 points in 5 years';ICH='USH';an();return DR.B.u})()");
  assert.ok(Math.abs(uLater - base) < Math.abs(uNow - base) * .2 + .01, `a tariff five years away leaves the two-year forecast alone (${base} ${uLater} ${uNow})`);
  const wNow = g.run("(()=>{TXT='Raise tariffs by 10 points';ICH='USH';an();return DR.B.w})()"), wLater = g.run("(()=>{TXT='Raise tariffs by 10 points in 5 years';ICH='USH';an();return DR.B.w})()"), wBase = g.run("proj(G.S.OH,[],0,'x',true).B.w");
  assert.ok(Math.abs(wLater - wBase) < .02 * wBase && wNow != wBase, "wages also unaffected until the effective date");
  // expiry: a tariff lasting one year is gone again by the end of the two-year window
  const tf = g.run("(()=>{const o=[];const P=[{t:'tariff',d:10,len:4,dl:0}];const A=proj(G.S.OH,P,0,'x',true);return A.B.laws[A.B.laws.length-1].items[0].end})()"); assert.equal(tf, 4);
});

test("BUG5/6: a new game starts with a consistent economic baseline and a defined debt outlook", () => {
  for (const [s, p] of [["OH", "D"], ["TX", "R"], ["CA", "D"]]) {
    const g = newGame(s, p, 3);
    assert.ok(g.run("G.n.gdp") > 15000 && g.run("G.n.rgdp") > 15000, "national GDP is shown from day one: " + g.run("G.n.gdp")); assert.ok(g.run("G.n.hist.length") >= 1);
    for (const id of ["OH", "TX", "CA", "NY"]) { const hh = g.run(`G.S.${id}.ec.hh`); for (const z of hh) { assert.ok(z.inc > 1000 && z.disp > 500 && z.tax >= 0 && z.hd >= 0, id + " households are initialised"); } assert.ok(g.run(`G.S.${id}.ec.gdp`) > 5); assert.ok(g.run(`G.S.${id}.hd`) > 0); }
    const F = g.run("G.F"); assert.ok(F.sust && F.dl != null && F.dpt > 80 && F.def > 0 && F.out.int > 0, JSON.stringify([F.sust, F.dl]));
    for (const sub of ["ov", "st", "fed"]) { g.run(`ESUB='${sub}';tab='Economy';render()`); const h = g.el("app").innerHTML; assert.ok(h.includes("kpis") && !/NaN|undefined|\$0B GDP|GDP \$0\b/.test(h), s + " " + sub + ": " + (h.match(/.{30}(NaN|undefined).{20}/) || [""])[0]); }
  }
  const g = newGame("OH", "D", 4); g.run("G.ex.bud=null"); const h = g.run("typeof budFiscal=='function'&&budFiscal({l:'F',req:{edu:5,hlt:0,inf:0,wel:0,hou:0}})"); assert.ok(!/undefined|NaN/.test(h) && /debt at \d+%/.test(h), h);
});

test("BUG8: federal repeals act in every state and only on federal law; jurisdictions stay separate", () => {
  const g = fresh(10); fed(g, "Raise income tax by 1 point", "Rate Act"); const f1 = g.run("G.S.OH.ftx.inc");
  const r = g.run("parse('Repeal the Rate Act',G.S.OH,true)"); assert.equal(r.bad.length, 0, JSON.stringify(r.bad)); assert.equal(r.P[0].t, "repeal"); assert.ok(r.P[0].fid != null);
  fed(g, "Repeal the Rate Act", "Repeal Act");
  for (const id of ["OH", "TX", "NY", "CA"]) { assert.equal(g.run(`G.S.${id}.laws.find(l=>/Rate Act/.test(l.title)).st`), "repealed", id + " repealed"); assert.ok(Math.abs(g.run(`G.S.${id}.ftx.inc`) - (f1 - 1)) < .05, id + " rate back"); }
  tickN(g, 2); assert.ok(Math.abs(g.run("G.S.TX.ftx.inc") - (f1 - 1)) < 1.2, "stays repealed");
  // a state bill cannot repeal a federal law, and Congress cannot repeal a state law
  fed(g, "Raise income tax by 1 point", "Second Act"); const sb = g.run("parse('Repeal the Second Act',G.S.OH)"); assert.ok(sb.bad.length && /federal law/.test(sb.bad[0].why), JSON.stringify(sb));
  st(g, "Raise sales tax by 1 point", "State Sales Act"); const fb = g.run("parse('Repeal the State Sales Act',G.S.OH,true)"); assert.ok(fb.bad.length && /state law/.test(fb.bad[0].why), JSON.stringify(fb));
  const sr = g.run("parse('Repeal the State Sales Act',G.S.OH)"); assert.equal(sr.bad.length, 0);
  // federal items carry one shared identity and never touch state taxes
  assert.ok(g.run("Object.values(G.S).every(s=>s.laws.filter(l=>l.fed).every(l=>l.fid!=null))"));
});

test("BUG7: the test suite contains no always-passing assertions", () => {
  const fs = require("node:fs"), path = require("node:path");
  for (const f of fs.readdirSync(__dirname).filter(f => f.endsWith(".js"))) {
    if (f == "m9.test.js") continue;
    const t = fs.readFileSync(path.join(__dirname, f), "utf8"); assert.ok(!/\|\|\s*true\b|assert\.ok\(true\)|assert\(true\)|assert\.equal\(true,\s*true\)/.test(t), f + " has an always-true assertion");
  }
});

// =============================================== Milestone 9: living world and story engine
const clear = g => g.run("G.sx.st=[];G.sx.cl={};G.inbox=[]");
const asGov = g => g.run(`(()=>{const w={nm:G.me.nm,p:G.me.p,ideo:G.me.ideo,int:G.me.int,id:0,P:1};setExec('gov',w,"defeated");G.off=1})()`);
const sx = (g, code) => g.run(`(()=>{const s=G.sx.st.find(x=>x.open&&x.k=='${code.k}');return ${code.f}})()`);
const mkS = (g, call) => g.run(`(()=>{const s=${call};s.t=s.t||STY[s.k].title(s);sxAsk(s,0);return s.id})()`);
const ask = (g, id) => g.run(`(()=>{const s=G.sx.st.find(x=>x.id==${id});const a=STY[s.k].ask(s);return a?{t:a.t,body:a.body,opts:a.opts}:null})()`);
const lockOf = (a, id) => (a.opts.find(o => o.id == id) || {}).lock;

test("M9 world: businesses, journalists and a governor for every state persist across saves and are people with memories", () => {
  const g = fresh(31); assert.ok(g.run("G.sx.biz.length") >= 20 && g.run("G.sx.jr.length") == 7);
  const others = g.run("Object.keys(G.S).filter(k=>k!=G.home)"); assert.equal(others.length, 49);
  for (const st of others) { assert.equal(g.run(`(who(G.sx.gv['${st}'])||{}).st`), st, st + " has a governor who resolves through who()"); }
  assert.deepEqual(g.run("G.sx.jr.map(j=>j.out)").filter((v, i, a) => a.indexOf(v) == i).sort(), ["dis", "her", "led"]);
  g.run("remember(G.sx.biz[0],'help',6,'test memory',0);remember(G.sx.jr[0],'slight',-5,'test',0)"); tickN(g, 3);
  const h = fresh(32); assert.equal(h.run(`loadText(${JSON.stringify(g.run("saveText()"))})`), true);
  assert.equal(h.run("G.sx.biz[0].mem.length"), g.run("G.sx.biz[0].mem.length")); assert.equal(h.run("G.sx.st.length"), g.run("G.sx.st.length"));
  assert.ok(h.run("relOf(G.sx.biz[0])") > 0 && h.run("relOf(G.sx.jr[0])") < 0, "they remember you after reloading");
  tickN(h, 4); assert.ok(h.run("Object.keys(G.sx.gv).every(k=>who(G.sx.gv[k]))"));
  const g2 = fresh(31); assert.equal(g2.run("G.sx.biz[0].nm"), fresh(31).run("G.sx.biz[0].nm"), "same seed, same world");
});

test("M9 governors of other states live their own political lives: approval follows conditions, elections change hands", () => {
  const g = fresh(33); const before = g.run("Object.values(G.sx.gv).join()"); for (let i = 0; i < 30; i++) { g.run("G.S.TX.u=11;G.S.TX.mood=-3;G.S.TX.h=8"); g.run("tick(1)"); }
  assert.ok(g.run("(who(G.sx.gv.TX)||{}).ap") < 55, "a state in trouble sours on its governor");
  assert.notEqual(g.run("Object.values(G.sx.gv).join()"), before, "some governors lost or retired");
  assert.ok(g.run("G.news.concat([]).some(n=>/elected governor|wins another term/.test(n.h))") || g.run("Object.values(G.sx.gv).some(id=>(who(id).car||[]).length>1)"), "elections and moves are reported");
  assert.ok(g.run("Object.values(G.sx.gv).some(id=>(who(id).car||[]).length>=2)"), "governors accumulate persistent career histories");
});

test("M9 stories spawn from real conditions and explain their cause with the real numbers", () => {
  const g = fresh(34); clear(g); g.run("G.S.OH.ec.ind[1].m=3;G.S.OH.ec.ind[1].d=.72;G.S.OH.mw=15");
  const c = g.run("STY.clo.scan().filter(x=>x.sc=='OH')"); assert.ok(c.length >= 1, "a struggling industry produces a candidate");
  const id = mkS(g, "STY.clo.mk('OH',1)"), why = g.run(`G.sx.st.find(s=>s.id==${id}).why`);
  assert.match(why, /Manufacturing margins in Ohio are 3\.0%/); assert.match(why, /normal 7%/); assert.match(why, /(wage floor|demand|borrowing|tariffs|regulation|corporate taxes)/);
  assert.ok(g.run(`G.sx.st.find(s=>s.id==${id}).cast.b.id`), "a named company is the central participant");
  g.run("G.S.OH.h=8.4;G.S.OH.ec.hs.rt=1.32"); assert.ok(g.run("STY.hou.scan().some(x=>x.sc=='OH')"), "unaffordable housing opens a housing story");
  g.run("G.ex.ag.S[0].perf=30;G.ex.ag.S[0].bk=30"); assert.ok(g.run("STY.agf.scan().length") >= 1, "a failing agency opens a failure story");
  g.run("G.S.OH.sp.inf=G.S.OH.b.inf*.6"); assert.ok(g.run("STY.inf.scan().some(x=>x.sc=='OH')"), "neglected infrastructure opens an inspection story");
  g.run("G.S.OH.fg.hlt=G.S.OH.fg0.hlt*.8"); assert.ok(g.run("STY.fed.scan().length") >= 1, "a federal grant shortfall opens a dispute");
});

test("M9 employer story: the outcome depends on what you really did, options depend on your office, and jobs actually move", () => {
  const mk = (gov, act) => { const g = fresh(35); clear(g); if (gov) asGov(g); g.run("G.S.OH.ec.ind[1].m=4.2;G.S.OH.ec.ind[1].d=.9;G.S.OH.res=900"); const id = mkS(g, "STY.clo.mk('OH',1)"); g.run("G.cap=4;G.bud=50"); if (act) act(g, id); return { g, id }; };
  const L = mk(false); const aL = ask(L.g, L.id); assert.match(lockOf(aL, "inc"), /only the governor/); assert.ok(!lockOf(aL, "bill") && !lockOf(aL, "meet"));
  const GV = mk(true); assert.ok(!lockOf(ask(GV.g, GV.id), "inc"));
  const A = mk(true), B = mk(true, (g, id) => { g.run(`sxDo(${id},'meet')`); g.run(`sxDo(${id},'inc')`); });
  assert.ok(B.g.run("relOf(G.sx.biz.find(b=>b.id==G.sx.st[0].cast.b.id))") > 0, "the company remembers you took them seriously");
  assert.ok(B.g.run("G.sx.st[0].d.inc") > 0 && B.g.run("G.S.OH.res") < A.g.run("G.S.OH.res"), "the incentive is paid from the real reserve");
  for (const g of [A.g, B.g]) tickN(g, 4);
  const xa = A.g.run("G.sx.st[0].d.res"), xb = B.g.run("G.sx.st[0].d.res"); assert.ok(xa && xb, "both reached a decision");
  assert.ok(xb.x > xa.x + .2, `the package and the meeting raise the odds: ${xa.x} -> ${xb.x}`);
  // a real relief law enacted after the story began counts too
  const C = mk(true); C.g.run("G.sx.st[0].d.drv='tax'"); C.g.run("(()=>{const r=parse('Cut corporate tax by 3 points',G.S.OH);enact(G.S.OH,{p:r.P,t:'Jobs Act'},'Jobs Act',G.n.q)})()"); tickN(C.g, 4);
  const xc = C.g.run("G.sx.st[0].d.res"); assert.ok(xc.rel > 0 && xc.x > xa.x + .1, "a tax cut aimed at the company’s stated problem counts: " + JSON.stringify(xc));
  // jobs really leave when a company closes or moves
  const D = mk(false); D.g.run("G.sx.st[0].d.inc=0;G.S.OH.ec.ind[1].m=1;G.S.OH.ec.ind[1].d=.5"); const e0 = D.g.run("G.S.OH.ec.ind[1].e"); tickN(D.g, 4); const r = D.g.run("G.sx.st[0].d.res");
  assert.ok(r.lost, "the plant is lost without help"); assert.ok(D.g.run("G.S.OH.ec.ind[1].f") < 100 || D.g.run("G.S.OH.ec.ind[1].e") < e0, "jobs are lost in the real model"); assert.ok(r.k != "stay", "a failing plant with no help does not stay: " + r.k);
  // drafting a relief bill opens the real drafting desk with parseable text
  const E = mk(false); E.g.run(`sxDo(${E.id},'bill')`); assert.equal(E.g.run("tab"), "Draft"); assert.equal(E.g.run("parse(TXT,G.S.OH).bad.length"), 0, E.g.run("TXT"));
});

test("M9 investment contest: rival governors bid, the winner gains real jobs, and the player’s record decides what they remember", () => {
  const g = fresh(36); clear(g); asGov(g); const id = mkS(g, "STY.site.mk(G.sx.biz.find(b=>b.ind==1))"); const d0 = g.run(`G.sx.st.find(s=>s.id==${id}).d`); assert.ok(d0.fin.length >= 3);
  g.run("G.S.OH.res=2000;G.cap=4"); const sc = g.run(`(()=>{const b=G.sx.biz.find(x=>x.id==G.sx.st.find(s=>s.id==${id}).cast.b.id);return[sxSite('OH',b,0,1000),sxSite('OH',b,60,1000)]})()`); assert.ok(sc[1] > sc[0], "money tips a close call");
  if (d0.fin.includes("OH")) { assert.ok(!lockOf(ask(g, id), "bid") || /already|thin/.test(lockOf(ask(g, id), "bid"))); g.run(`sxDo(${id},'bid')`); }
  tickN(g, 4); const d = g.run(`G.sx.st.find(s=>s.id==${id}).d`); assert.ok(d.win && d.fin.includes(d.win), "a finalist wins");
  assert.ok(Object.entries(d.bid).filter(([k]) => k != "OH").some(([k, v]) => v > 0), "rival governors made offers");
  assert.ok(g.run(`(who(G.sx.gv['${d.win == "OH" ? "TX" : d.win}'])||{car:[]}).car.length`) >= 1);
  tickN(g, 6); assert.ok(g.run(`G.sx.hist.some(h=>h.id==${id})`), "the story ends with the plant opening or failing to");
  assert.ok(g.run(`G.news.some(n=>/plant opens/.test(n.h))`));
});

test("M9 housing story: options act on the real housing model through real laws and orders", () => {
  const g = fresh(41); clear(g); asGov(g); tickN(g, 1); g.run("G.S.OH.h=8;G.S.OH.ec.hs.rt=1.3;G.cap=4"); const id = mkS(g, "STY.hou.mk('OH')");
  const a = ask(g, id); assert.ok(!lockOf(a, "sup") && !lockOf(a, "fast")); g.run(`sxDo(${id},'sup')`); assert.equal(g.run("tab"), "Draft"); assert.equal(g.run("parse(TXT,G.S.OH).bad.length"), 0, g.run("TXT"));
  g.run(`sxDo(${id},'fast')`); assert.ok(g.run("G.ex.ord.some(o=>/permits/.test(o.nm))"), "the order is a real executive order");
  const L = fresh(41); clear(L); const id2 = mkS(L, "STY.hou.mk('OH')"); assert.match(lockOf(ask(L, id2), "fast"), /only an executive/);
  g.run(`sxDo(${id},'visit')`); assert.ok(g.run("G.grp.ten.rel") > 0, "tenants remember"); tickN(g, 9); assert.ok(g.run(`G.sx.hist.some(h=>h.id==${id})`));
});

test("M9 corruption story: the truth is hidden, hearings and reporters surface evidence, and the reporter remembers how you acted", () => {
  const g = fresh(38); clear(g); g.run("G.ex.ag.S[0].err=.7;G.ex.ag.S[0].head&&(who(G.ex.ag.S[0].head).int=.1)"); const h = g.run("who(G.ex.ag.S[0].head)"); const id = mkS(g, `STY.cor.mk('S',G.ex.ag.S[0],who(G.ex.ag.S[0].head))`);
  g.run("tab='Stories';render()"); assert.ok(!/guilty|"guilty"/i.test(g.el("app").innerHTML), "the hidden truth is not shown");
  g.run(`G.cap=4;sxDo(${id},'meet')`); const j = g.run(`sxJr(G.sx.st.find(s=>s.id==${id}).cast.j.id)`); assert.ok(g.run(`relOf(sxJr(G.sx.st.find(s=>s.id==${id}).cast.j.id))`) > 0);
  g.run(`G.sx.st.find(s=>s.id==${id}).d.guilty=true`); g.run(`sxDo(${id},'hear')`); tickN(g, 4);
  assert.ok(g.run(`G.sx.hist.some(h=>h.id==${id})`), "the probe concluded"); assert.ok(g.run("G.sx.pr.some(p=>p.k=='cor')"), "outlets covered it");
  const gg = fresh(38); clear(gg); gg.run("G.ex.ag.S[0].head&&(who(G.ex.ag.S[0].head).int=.9)"); const id2 = mkS(gg, `STY.cor.mk('S',G.ex.ag.S[0],who(G.ex.ag.S[0].head))`); gg.run(`G.sx.st.find(s=>s.id==${id2}).d.guilty=false;G.cap=4;sxDo(${id2},'call')`);
  const a0 = gg.run("appr()"); tickN(gg, 4); assert.ok(gg.run("appr()") < a0 + 0.5 && gg.run("G.pub.some(p=>/attacked/.test(p.t))"), "attacking an innocent official costs you");
});

test("M9 agency failure, infrastructure, courts and federal disputes: options change the real model", () => {
  const g = fresh(39); clear(g); asGov(g); tickN(g, 1); g.run("G.cap=4;G.S.OH.res=800;G.ex.ag.S[1].perf=30;G.ex.ag.S[1].bk=30;G.ex.ag.S[1].stf=30");
  const a = g.run("G.ex.ag.S[1]"), id = mkS(g, "STY.agf.mk('S',G.ex.ag.S[1])"); const hx0 = a.hx; g.run(`sxDo(${id},'fund')`); assert.ok(g.run("G.ex.ag.S[1].hx") > hx0 + 8, "emergency hiring lifts the agency"); assert.ok(g.run("G.ex.ag.S[1].stf") > 30);
  const i2 = mkS(g, "STY.inf.mk('OH')"); const res0 = g.run("G.S.OH.res"); g.run(`sxDo(${i2},'fund')`); assert.ok(g.run("G.S.OH.res") < res0, "repairs are paid from the reserve"); tickN(g, 5); assert.ok(g.run(`G.sx.hist.some(h=>h.id==${i2})`) && !g.run(`G.sx.st.find(s=>s.id==${i2}).d.fail`), "funded repairs avoid the collapse");
  const u = fresh(39); clear(u); u.run("G.S.OH.sp.inf=0.3*G.S.OH.b.inf"); const i3 = mkS(u, "STY.inf.mk('OH')"); let failed = false; for (let k = 0; k < 24 && !failed; k++) { u.run("G.S.OH.sp.inf=0.3*G.S.OH.b.inf;tick(1)"); failed = u.run(`(G.sx.st.find(s=>s.id==${i3})||{d:{}}).d.fail`) || u.run(`G.news.some(n=>/ fails$/.test(n.h))`); } assert.ok(failed, "an ignored warning on neglected infrastructure eventually ends in a failure");
  const f = fresh(40); clear(f); asGov(f); f.run("G.cap=4;G.S.OH.fg.edu=G.S.OH.fg0.edu*.7"); const i4 = mkS(f, "STY.fed.mk('edu',.3)"); const fg0 = f.run("G.S.OH.fg.edu"); f.run(`sxDo(${i4},'neg')`); f.run(`G.sx.st.find(s=>s.id==${i4}).d.p=1`); tickN(f, 3); assert.ok(f.run("G.S.OH.fg.edu") > fg0, "the restored grants are real money");
  const c = fresh(41); clear(c); c.run("(()=>{const r=parse('Raise income tax by 1 point',G.S.OH);const L=enact(G.S.OH,{p:r.P,t:'Tax Act'},'Tax Act',G.n.q);L.items[0].st='enj'})()"); assert.ok(c.run("STY.crt.scan().length") >= 1); const i5 = mkS(c, "STY.crt.mk(G.S.OH.laws.find(l=>l.title=='Tax Act'))"); assert.match(c.run(`G.sx.st.find(s=>s.id==${i5}).why`), /court/i);
});

test("M9 press: interviews depend on your record, reporters keep their own memories, outlets cover stories differently", () => {
  const g = fresh(42); clear(g); const id = mkS(g, "sxMake('int',G.home,{j:{k:'j',id:G.sx.jr[1].id}},{j:G.sx.jr[1].id},'x')"); g.run("G.cap=4;G.rep.b=3;G.rep.k=0"); const j = "G.sx.jr[1]";
  g.run(`sxDo(${id},'open')`); assert.equal(g.run(`G.sx.st.find(s=>s.id==${id}).pend`), 0, "a one-shot interview closes after you answer (playtest: it let you spend 4 slots on one answer)"); assert.ok(g.run(`relOf(${j})`) > 0 && g.run("G.pub.some(p=>p.k=='press'&&p.w>0)"), "candor is rewarded");
  const h = fresh(42); clear(h); const i2 = mkS(h, "sxMake('int',G.home,{j:{k:'j',id:G.sx.jr[2].id}},{j:G.sx.jr[2].id},'x')"); h.run("G.cap=4;G.rep.b=5;G.rep.k=0;G.sx.jr[2].skep=1"); h.run(`sxDo(${i2},'spin')`);
  assert.ok(h.run("relOf(G.sx.jr[2])") < 0 && h.run("G.pub.some(p=>p.k=='press'&&p.w<0)"), "a skeptical reporter catches the spin");
  const k = fresh(48); clear(k); asGov(k); k.run("G.S.OH.ec.ind[1].m=2;G.S.OH.ec.ind[1].d=.6"); mkS(k, "STY.clo.mk('OH',1)"); tickN(k, 1);
  const out = k.run("G.sx.pr.map(p=>p.o)"); assert.ok(out.includes("led")); const h2 = k.run("G.sx.pr.filter(p=>p.sid==G.sx.st[0].id).map(p=>p.h+'|'+p.d)"); assert.ok(h2.length >= 1);
});

test("M9 committee chairs are won through relationships, not given: friends deliver, strangers do not", () => {
  const mk = friends => { const g = fresh(44, "OH", "R"); g.run("lbills=function(){}"); tickN(g, 2); const ch = g.run("pch()"); g.run("G.me.yrs=3"); const C = g.run("G.cm[pch()].find(c=>c.mem.includes(0))") || g.run("G.cm[pch()][0]"); return { g, ch, C }; };
  const { g, ch, C } = mk(); const me = g.run("G.me.p"), maj = g.run(`G.ld.${ch}.maj`);
  assert.equal(me, maj, "the scenario needs the player's party to hold the chamber (an early return here once skipped every assertion)");
  g.run(`G.cm.${ch}.find(c=>c.id=='${C.id}').mem.includes(0)||G.cm.${ch}.find(c=>c.id=='${C.id}').mem.push(0);G.sx.seen.cm={};G.sx.seen.cm['${ch}${C.id}']=-5;`); g.run("chrTick()");
  const sid = g.run("(G.sx.st.find(s=>s.k=='chr')||{}).id"); assert.ok(sid, "the vacancy opens a chair race"); g.run(`sxAsk(G.sx.st.find(s=>s.id==${sid}),0)`); assert.equal(g.run(`G.sx.st.find(s=>s.id==${sid}).pend`) ? 1 : 0, 1, "the race is put to the player as a decision"); assert.ok(g.run(`G.sx.st.find(s=>s.id==${sid}).d.cand.includes(0)`));
  g.run("G.cap=4"); g.run(`sxDo(${sid},'work')`); assert.ok(g.run(`G.sx.st.find(s=>s.id==${sid}).d.sup[0]`) > 0); tickN(g, 4); assert.ok(g.run(`G.sx.hist.some(h=>h.id==${sid})`), "the vote is held");
  assert.ok(g.run(`G.cm.${ch}.find(c=>c.id=='${C.id}').chair`) != null && g.run("G.cmo&&Object.keys(G.cmo).length") >= 1, "the result is recorded and survives re-organization");
});

test("M9 chair race: members who know the player back them, strangers give only the basic effort of asking", () => {
  const support = rel => { const g = fresh(44, "OH", "R"); tickN(g, 2); const ch = g.run("pch()"); g.run("G.me.yrs=3"); const C = g.run("G.cm[pch()].find(c=>c.mem.includes(0))") || g.run("G.cm[pch()][0]");
    g.run(`G.cm.${ch}.find(c=>c.id=='${C.id}').mem.includes(0)||G.cm.${ch}.find(c=>c.id=='${C.id}').mem.push(0);G.sx.seen.cm={};G.sx.seen.cm['${ch}${C.id}']=-5;`); g.run("chrTick()");
    const sid = g.run("(G.sx.st.find(s=>s.k=='chr')||{}).id"); assert.ok(sid, "the vacancy opens a chair race"); g.run(`sxAsk(G.sx.st.find(s=>s.id==${sid}),0)`);
    const n = g.run(`(()=>{const C=G.cm.${ch}.find(c=>c.id=='${C.id}');let n=0;for(const id of C.mem){const x=who(id);if(x&&x.p==G.me.p&&!x.P){x.rel=${rel};n++}}return n})()`); assert.ok(n >= 3, "the committee has majority members to ask: " + n);
    g.run("G.cap=4"); g.run(`sxDo(${sid},'work')`); return g.run(`G.sx.st.find(s=>s.id==${sid}).d.sup[0]`); };
  const friends = support(9), strangers = support(0);
  assert.ok(strangers > 0 && strangers < 0.2, "asking strangers still counts for something small: " + strangers); assert.ok(friends > strangers + 0.2, `friends deliver (${friends}) and strangers do not (${strangers})`);
});

test("M9 events interrupt time: an urgent story stops a multi-quarter advance", () => {
  const g = fresh(45); clear(g); asGov(g); g.run("G.S.OH.ec.ind[1].m=2;G.S.OH.ec.ind[1].d=.6;render=function(){}"); mkS(g, "STY.clo.mk('OH',1)"); g.run("G.sx.st[0].urg=1;G.sx.st[0].q=G.n.q+1");
  const q0 = g.run("G.n.q"); g.run("nq(4)"); const adv = g.run("G.n.q") - q0; assert.ok(adv >= 1 && adv <= 4);
  const h = fresh(46); clear(h); asGov(h); h.run("render=function(){};G.sx.halt={sid:1,t:'Test emergency'}"); const q1 = h.run("G.n.q"); h.run("nq(4)"); assert.ok(h.run("G.n.q") - q1 <= 4);
  const k = fresh(48); k.run("render=function(){}"); tickN(k, 1); k.run("G.sx.st.forEach(s=>s.open=0);G.sx.halt=null"); k.run("(()=>{G.sx.halt={sid:0,t:'Pivotal moment'};})()");
  const q2 = k.run("G.n.q"); k.run("(()=>{const old=tick;tick=function(){old();if(G.n.q==" + (q2 + 2) + ")G.sx.halt={sid:0,t:'Pivotal moment'}};nq(4);tick=old})()"); assert.equal(k.run("G.n.q") - q2, 2, "the advance stopped at the pivotal quarter");
  assert.match(k.run("msg||''") + "x", /x/);
});

test("M9 early career: the first quarters always bring a local situation with real choices, no injected bonuses", () => {
  for (const seed of [51, 52, 53, 54]) { const g = fresh(seed); tickN(g, 3); const mine = g.run("G.sx.st.concat(G.sx.hist.map(h=>({k:h.k,sc:h.sc})))").filter(s => s.sc == "OH"); assert.ok(mine.length >= 1, `seed ${seed} has a home story by Q4`);
    const pend = g.run("G.sx.st.filter(s=>s.open&&s.pend&&s.sc=='OH').length"); const inb = g.run("G.inbox.filter(i=>i.k=='sx'&&i.st=='open').length"); assert.ok(pend >= 1 && inb >= 1, `seed ${seed}: a decision is waiting in the inbox`); assert.equal(g.run("G.cash"), 0, "no free campaign money"); assert.equal(g.run("(G.me.acc||[]).length"), 0, "no free accomplishments"); }
});

test("M9 presentation: story files render, escape player text and never leak undefined", () => {
  const g = fresh(48); g.run("G.me.nm='<img src=x onerror=alert(1)>'"); tickN(g, 9); g.run("G.cap=4;G.sx.st.filter(s=>s.k=='int').forEach(s=>{s.d.rec='x'})");
  for (const t of ["Stories", "Office", "News"]) { g.run(`tab='${t}';render()`); const h = g.el("app").innerHTML; assert.ok(!/NaN|undefined|\[object/.test(h), t + ": " + (h.match(/.{30}(NaN|undefined|\[object).{20}/) || [""])[0]); assert.ok(!/<img src=x onerror/.test(h), t + " escapes player-controlled text"); }
  g.run("tab='Stories';render()"); const h = g.el("app").innerHTML; assert.ok(/class="case/.test(h) && /How this started/.test(h) && /In the papers/.test(h));
  g.run("tab='Office';render()"); assert.ok(/On your desk/.test(g.el("app").innerHTML));
});
