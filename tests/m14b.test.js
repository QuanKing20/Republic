const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");
const { idle, J, asGov, SH, snap, erun1, erun } = require("./m14b-helpers.js");

test("M14b energy tab renders, drafts parse, the nation map and policy pages work", () => {
  const g = newGame("OH", "D", 4); idle(g, 6);
  for (const sub of ["st", "map", "law"]) { g.run(`ENSUB='${sub}';tab='Energy';render()`); const h = g.el("app").innerHTML; assert.ok(h.includes("Energy") && !/NaN|undefined|Infinity/.test(h), sub); }
  g.run("ENSUB='map';ENMET='price';render()"); assert.ok(/<svg class="usmap(?: [^"]*)?"/.test(g.el("app").innerHTML), "the nation page draws a map");
  for (let i = 0; i < 8; i++) {
    const r = J(g, `(()=>{const t=enTpl(G.S.OH)[${i}];const r=parse("Title: "+t[1]+"\\n"+t[2],G.S.OH);return{p:r.P.length,bad:r.bad}})()`);
    assert.ok(r.p >= 1 && r.bad.length == 0, "template " + i + " parses: " + JSON.stringify(r));
  }
  g.run("eDraft(3)"); assert.equal(g.run("tab"), "Draft"); assert.ok(/nuclear plant/.test(g.run("TXT")));
  g.run("tab='Draft';an()"); const h = g.el("app").innerHTML; assert.ok(/Electricity price/.test(h) && /cannot lower prices before it runs/.test(h), "the analysis explains that a plant cannot lower prices at once");
});

test("M14b every state starts from a believable grid: real mix, price, spare capacity", () => {
  const g = newGame("OH", "D", 5); idle(g, 1); const ids = ["OH", "WV", "WA", "TX", "CA", "VT", "WY", "FL"], rms = {}; ids.forEach(id => rms[id] = []);
  for (let i = 0; i < 8; i++) { idle(g, 1); for (const id of ids) rms[id].push(g.run(`G.S.${id}.en.rm`)); }
  const r = J(g, `(()=>{const o={};for(const id of __qaData.ids){const s=G.S[id],sh=${SH}(s.en.g);o[id]={coal:sh.coal,gas:sh.gas,hyd:s.en.g.hyd/sh.T,nuc:sh.nuc,p:s.en.p,H:s.en.H}}return o})()`, { ids });
  assert.ok(r.WV.coal > .6, "West Virginia runs on coal: " + r.WV.coal);
  assert.ok(r.WA.hyd > .5, "Washington runs on rivers: " + r.WA.hyd);
  assert.ok(r.FL.gas > .6 && r.WY.coal > .6 && r.OH.coal > .2 && r.OH.coal < .5, JSON.stringify([r.FL.gas, r.WY.coal, r.OH.coal]));
  assert.ok(r.CA.p > r.WV.p + 5, "prices differ by state like the real ones: CA " + r.CA.p + " WV " + r.WV.p);
  for (const id of ids) { const m = rms[id].reduce((a, b) => a + b, 0) / rms[id].length; assert.ok(m > .1 && m < .35, id + " starts with normal spare capacity on average: " + m); assert.ok(Math.min(...rms[id]) > -.05, id + " is never in shortage at the start"); assert.ok(r[id].H > 1 && r[id].H < 60, id + " outage minutes " + r[id].H); }
});

test("M14b physical accounting: capacity is conserved, output meets demand, no plant runs past its size", () => {
  const g = newGame("OH", "D", 8); const E0 = J(g, "(()=>{G.S.OH.en||stepS(G.S.OH,{});return G.S.OH.en.c})()"); const t0 = Object.values(E0).reduce((a, b) => a + b, 0);
  idle(g, 80);
  const r = J(g, `(()=>{const E=G.S.OH.en,t=Object.values(E.c).reduce((a,b)=>a+b,0),T=Object.values(E.g).reduce((a,b)=>a+b,0),run={};for(const k of ENS)run[k]=E.g[k]/Math.max(.001,E.c[k]*8.76);return{t,cm:E.cm||0,rt:E.rt,T,D:E.D,imp:E.imp,ue:E.ue,run,neg:ENS.filter(k=>E.c[k]<0).length}})()`);
  assert.ok(Math.abs(r.t - (t0 + r.cm - r.rt)) < .02 * t0, `capacity = start + completed − retired: ${t0} + ${r.cm} − ${r.rt} ≈ ${r.t}`);
  assert.ok(r.cm > 0 && r.rt > 0, "plants were both built and retired in twenty years: " + JSON.stringify([r.cm, r.rt]));
  assert.ok(Math.abs(r.T + r.imp * 1 + 0 - r.D / .96) < .08 * r.D, `generation + imports covers demand plus losses: ${r.T} + ${r.imp} vs ${r.D / .96}`);
  assert.equal(r.neg, 0); for (const k in r.run) assert.ok(r.run[k] <= 1.001, k + " cannot run more than all year: " + r.run[k]);
  assert.ok(r.run.win < .5 && r.run.sol < .35, "wind and solar run at realistic capacity factors: " + JSON.stringify(r.run));
});

test("M14b jurisdiction: Congress can tax and subsidize, only states authorize plants, set rates and permit", () => {
  const g = newGame("OH", "D", 6); idle(g, 4);
  const bad = (t, fed) => J(g, `(()=>{const r=parse(__qaData.v0,G.S.OH,${fed ? 1 : 0});return{p:r.P.length,why:r.bad.map(b=>b.why).join("|")}})()`, { v0: "Title: T\n" + t });
  assert.ok(/cannot authorize|siting|sited/.test(bad("Authorize a 1 gigawatt nuclear plant.", 1).why) && bad("Authorize a 1 gigawatt nuclear plant.", 1).p == 0, "no federal plant orders");
  assert.ok(/state utility commissions/.test(bad("Limit increases in electricity rates to 3 percent a year.", 1).why), "no federal rate caps");
  assert.equal(bad("Impose a carbon tax of $30 per ton on power plants.", 1).p, 1, "a federal carbon price is a federal power");
  assert.equal(bad("Authorize a 1 gigawatt nuclear plant.", 0).p, 1, "a state may authorize a plant");
  // a federal carbon price reaches every state through the federal channel
  const before = J(g, "(()=>{const o={};for(const id in G.S)o[id]=G.S[id].en.co2;return o})()");
  g.run(`(()=>{const f=G.lid;for(const id in G.S)enact(G.S[id],{p:[{t:"ctax",d:60,dl:0}],dl:0},"[Federal] Carbon Price Act",G.n.q,f)})()`); idle(g, 16);
  const after = J(g, "(()=>{const o={};for(const id in G.S)o[id]=[G.S[id].en.co2,G.S[id].en.lam,G.S[id].fx.rev];return o})()");
  const down = Object.keys(before).filter(id => after[id][0] < before[id] * .97 && before[id] > 5);
  assert.ok(down.length >= 25, "coal-heavy states cut emissions under a federal price: " + down.length);
  assert.ok(after.OH[2] > 0, "federal revenue accrues to the federal ledger, not state reserves");
});

test("M14b unsupported or unsafe energy text is never silently dropped or widened", () => {
  const g = newGame("OH", "D", 6); idle(g, 2);
  const P = t => J(g, `(()=>{const r=parse(__qaData.v0,G.S.OH,0);return{p:r.P.map(p=>p.t),bad:r.bad.map(b=>b.why)}})()`, { v0: "Title: T\n" + t });
  assert.ok(P("Provide a tax credit for solar power.").bad.some(w => /per megawatt/.test(w)), "a credit with no amount is rejected with a reason");
  assert.ok(P("Authorize a 9 gigawatt gas plant.").bad.some(w => /between 50 megawatts and 5 gigawatts/.test(w)), "oversized plants are rejected");
  assert.ok(P("Authorize a 1 gigawatt hydro plant.").bad.some(w => /hydro/.test(w)), "new large hydro is not modeled and says so");
  assert.ok(P("Phase out coal power plants.").bad.some(w => /by when/.test(w)));
  assert.ok(P("Require 50 percent renewable electricity by 2070.").bad.length >= 1, "target years beyond the model are rejected");
  assert.ok(P("Impose a carbon tax on power plants.").bad.some(w => /per ton/.test(w)));
  assert.ok(P("Impose a carbon tax of $20 per ton on power plants and a carbon tax of $40 per ton on power plants.").bad.some(w => /one carbon price/.test(w)), "only one carbon price per bill");
  assert.equal(P("Authorize a 2 gigawatt wind farm and a 1 gigawatt solar farm.").p.length, 2, "two plants in one bill both parse");
  assert.equal(P("Provide a production credit of $15 per megawatt-hour for wind and solar power.").p.length, 1, "the source list is not split in two");
});

test("M14b stories: the rate case, grid emergency, plant dispute and employer demand act on the real model", () => {
  const g = newGame("OH", "D", 7); asGov(g); idle(g, 10); asGov(g);
  assert.ok(J(g, "G.S.OH.en.act&&!!G.S.OH.en.act.ceo&&!!who(G.S.OH.en.act.puc)"), "the utility, the commission and the advocates are persistent people");
  const ids = J(g, "(()=>{const E=G.S.OH.en;return[E.act.ceo,E.act.puc,E.act.adv,E.act.env]})()"); idle(g, 2); assert.deepEqual(J(g, "(()=>{const E=G.S.OH.en;return[E.act.ceo,E.act.puc,E.act.adv,E.act.env]})()"), ids, "the same people hold the jobs from quarter to quarter");
  const mk = (code) => { g.run(`G.off=1;G.cap=4;`); return g.run(`(()=>{const s=${code};if(s){sxRng(()=>sxAsk(s,0));return s.id}return -1})()`); };
  // rate case: the player's stance moves the commission's decision
  g.run("G.S.OH.en.rc={ask:.3,q:G.n.q,a:null,hold:0}");
  const rid = mk("STY.rate.mk()"); assert.ok(rid > 0); const a0 = g.run("G.S.OH.en.pa");
  g.run(`sxDo(${rid},'cons')`); assert.ok(g.run("G.S.OH.en.rc.a") < a0 - .15, "testifying with the consumer advocate lowers what the commission will grant");
  const ceo = J(g, "(()=>{const m=who(G.S.OH.en.act.ceo);return m.mem.length})()"); assert.ok(ceo >= 1, "the utility remembers");
  // grid emergency
  g.run("G.S.OH.en.rm=.02;G.S.OH.en.ue=0");
  const gid = mk("STY.grid.mk()"); const res0 = g.run("G.S.OH.res"), dr0 = g.run("G.S.OH.en.dr||0");
  g.run(`sxDo(${gid},'hold')`); assert.equal(g.run("G.S.OH.en.hold"), 8, "an emergency order freezes retirements");
  g.run(`sxDo(${gid},'harden')`); assert.ok(g.run("G.S.OH.res") < res0, "hardening comes out of the reserve"); assert.ok(g.run("G.S.OH.en.gxq") > 0);
  const c0 = J(g, "G.S.OH.en.c"); g.run("G.S.OH.en.hf=1"); idle(g, 4); asGov(g);
  assert.ok(["coal", "gas"].every(k => g.run(`G.S.OH.en.c.${k}`) >= c0[k] - 1e-9), "no fossil plant retires while the emergency order stands");
  // plant dispute
  const j = J(g, "(()=>{const j=enStart(G.S.OH,'gas',.6,'util','test');j.opp=.7;return j})()"); const pid = mk("STY.plant.mk(" + j.id + ")");
  g.run(`sxDo(${pid},'meet')`); assert.ok(g.run(`G.S.OH.en.pj.find(x=>x.id==${j.id}).opp`) < .55, "a community agreement lowers opposition");
  // employer
  g.run("G.S.OH.en.ix=2;G.S.OH.en.rm=.05");
  const b = J(g, "(()=>{const b=G.sx.biz.find(x=>x.st=='OH'&&(x.ind==1||x.ind==0));return b?b.id:null})()"); assert.ok(b, "an energy-intensive employer exists");
  const iid = mk("STY.ind.mk(G.sx.biz.find(x=>x.id=='" + b + "'))"); const b0 = g.run("G.S.OH.en.base"), pj0 = g.run("G.S.OH.en.pj.length");
  g.run(`sxDo(${iid},'rate')`); assert.ok(g.run("G.S.OH.en.base") > b0, "a special industrial rate is paid by other customers");
  assert.ok(g.run("G.S.OH.en.ixo") < 0, "and lowers the industrial cost index");
});

test("M14b state-owned plants are paid by the state; utility plants by ratepayers", () => {
  // The rate base also grows with plants the market builds on its own, and the two worlds (public vs utility ownership) drift apart for that reason (one seed in a dozen shows the
  // reverse order from background plants alone), so the rate-base claim is tested over six worlds: a public plant must almost always add less, and clearly less on average.
  // the state is given the reserves to pay for a public plant, so every world exercises both ownerships
  const run = (sd, own) => { const g = newGame("OH", "D", sd); idle(g, 4); g.run(`(()=>{const s=G.S.OH;s.res=Math.max(s.res,400);enact(s,{p:[{t:"eplant",src:"gas",gw:1,own:"${own}"}],dl:0},"Plant law",G.n.q)})()`);
    let dc = 0, rb0 = g.run("G.S.OH.en.rb"); for (let i = 0; i < 36; i++) { idle(g, 1); dc = Math.max(dc, g.run("G.S.OH.en.dc||0")); } return { dc, rb: g.run("G.S.OH.en.rb") - rb0, built: g.run("G.S.OH.en.cm||0") }; };
  const diffs = [];
  for (const sd of [7, 8, 9, 10, 11, 12]) {
    const pub = run(sd, "pub"), ut = run(sd, "util");
    assert.ok(pub.dc > 0 && ut.dc == 0, `construction is on the state's books only for a public plant (seed ${sd}): ${pub.dc} ${ut.dc}`);
    assert.ok(ut.built > 0 && ut.rb > 0, `a utility plant joins the rate base when finished (seed ${sd}): ${JSON.stringify(ut)}`);
    assert.ok(pub.built > 0, `the public plant is finished too (seed ${sd})`);
    diffs.push(ut.rb - pub.rb);
  }
  const mean = diffs.reduce((a, b) => a + b, 0) / diffs.length;
  assert.ok(diffs.filter(d => d > 0).length >= 5 && mean >= 500, `a public plant does not enter the rate base: utility minus public rate-base growth ${JSON.stringify(diffs.map(Math.round))}, mean ${Math.round(mean)}`);
});

test("M14b save and load keep the grid, projects, people and stories exactly", () => {
  const g = newGame("OH", "D", 6); idle(g, 24);
  const txt = g.run("saveText()"), h = newGame("OH", "D", 6);
  h.run(`loadText(${JSON.stringify(txt)})`);
  assert.equal(h.run("JSON.stringify(G.S.OH.en)"), g.run("JSON.stringify(G.S.OH.en)"));
  assert.equal(h.run("JSON.stringify(G.nrg)"), g.run("JSON.stringify(G.nrg)"));
  idle(g, 8); idle(h, 8);
  assert.equal(h.run("JSON.stringify([G.S.OH.en.p,G.S.OH.en.g,G.S.OH.en.c])"), g.run("JSON.stringify([G.S.OH.en.p,G.S.OH.en.g,G.S.OH.en.c])"), "same future after loading");
});
