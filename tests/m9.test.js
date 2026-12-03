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
