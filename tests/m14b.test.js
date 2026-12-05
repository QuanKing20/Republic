const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");
const idle = (g, q) => { for (let i = 0; i < q; i++) g.run("tick(1);G.inbox=[];G.cap=4"); };
const J = (g, code) => JSON.parse(g.run(`JSON.stringify(${code})`));
const asGov = g => g.run(`(()=>{const w={nm:G.me.nm,p:G.me.p,ideo:G.me.ideo,int:G.me.int,id:0,P:1};setExec('gov',w,"defeated");G.off=1})()`);
const SH = `(g=>{const T=Object.values(g).reduce((a,b)=>a+b,0);return{coal:g.coal/T,gas:g.gas/T,nuc:g.nuc/T,clean:(g.win+g.sol+g.hyd+g.nuc)/T,ren:(g.win+g.sol)/T,T}})`;
const snap = g => J(g, `(()=>{const s=G.S.OH,E=s.en,sh=${SH}(E.g);return{p:E.p,rm:E.rm,co2:E.co2,H:E.H,coal:sh.coal,gas:sh.gas,nuc:sh.nuc,clean:sh.clean,ren:sh.ren,cr:E.cr,cn:E.c.nuc,cap:Object.values(E.c).reduce((a,b)=>a+b,0),pj:E.pj.length,u:s.u}})()`);
// identical seeded world, one structural change, then idle; metrics are the mean of identical-seed pairs
const erun1 = (prov, seed, q, ext) => { const g = newGame("OH", "D", seed); idle(g, 4); g.run("frInit();G.fr.last=1e6"); /* isolate the power-sector experiment from foreign crises */
  if (prov) g.run(`(()=>{const s=G.S.OH;const P=${prov};enact(s,{p:P,dl:0},"Energy test law",G.n.q)})()`);
  const rm = []; for (let i = 0; i < q; i++) { idle(g, 1); rm.push(g.run("G.S.OH.en.rm")); }
  const o = snap(g); o.minrm = Math.min(...rm.slice(8)); o.rmS = rm; if (ext) Object.assign(o, ext(g)); return o; };
const erun = (prov, q = 60, seeds = [7, 8], ext) => { const R = seeds.map(sd => erun1(prov, sd, q, ext)), o = {}; for (const k of Object.keys(R[0])) if (typeof R[0][k] == "number") o[k] = R.reduce((a, r) => a + r[k], 0) / R.length; o.R = R; return o; };

test("M14b energy tab renders, drafts parse, the nation map and policy pages work", () => {
  const g = newGame("OH", "D", 4); idle(g, 6);
  for (const sub of ["st", "map", "law"]) { g.run(`ENSUB='${sub}';tab='Energy';render()`); const h = g.el("app").innerHTML; assert.ok(h.includes("Energy") && !/NaN|undefined|Infinity/.test(h), sub); }
  g.run("ENSUB='map';ENMET='price';render()"); assert.ok(/<svg class="usmap"/.test(g.el("app").innerHTML), "the nation page draws a map");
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
  const r = J(g, `(()=>{const o={};for(const id of${JSON.stringify(ids)}){const s=G.S[id],sh=${SH}(s.en.g);o[id]={coal:sh.coal,gas:sh.gas,hyd:s.en.g.hyd/sh.T,nuc:sh.nuc,p:s.en.p,H:s.en.H}}return o})()`);
  assert.ok(r.WV.coal > .6, "West Virginia runs on coal: " + r.WV.coal);
  assert.ok(r.WA.hyd > .5, "Washington runs on rivers: " + r.WA.hyd);
  assert.ok(r.FL.gas > .6 && r.WY.coal > .6 && r.OH.coal > .2 && r.OH.coal < .5, JSON.stringify([r.FL.gas, r.WY.coal, r.OH.coal]));
  assert.ok(r.CA.p > r.WV.p + 5, "prices differ by state like the real ones: CA " + r.CA.p + " WV " + r.WV.p);
  for (const id of ids) { const m = rms[id].reduce((a, b) => a + b, 0) / rms[id].length; assert.ok(m > .1 && m < .35, id + " starts with normal spare capacity on average: " + m); assert.ok(Math.min(...rms[id]) > -.05, id + " is never in shortage at the start"); assert.ok(r[id].H > 1 && r[id].H < 60, id + " outage minutes " + r[id].H); }
});

test("M14b thirty idle years stay finite and bounded: price, reserve, debt, jobs", () => {
  for (const [st, sd] of [["OH", 3], ["TX", 4], ["WV", 5]]) {
    const g = newGame(st, "D", sd); idle(g, 120);
    const r = J(g, `(()=>{const o={};for(const id in G.S){const s=G.S[id],E=s.en;o[id]=[E.p,E.rm,E.co2,E.H,E.aq,s.u,s.res,E.rb,E.bill,s.inv,E.p0]}return o})()`);
    for (const id in r) { assert.ok(r[id].every(Number.isFinite), id + " finite: " + r[id]); const [p, rm, , H, , u, , , , , p0] = r[id]; assert.ok(p / p0 > .75 && p / p0 < 1.45, id + " price drifts but stays near its start: " + p + " vs " + p0); assert.ok(rm > -.25 && rm < .6, id + " reserve " + rm); assert.ok(H < 400 && u < 25, id + " outages/unemployment " + H + "/" + u); }
    const debt = g.run("G.F.debt"), inf = g.run("G.macro?G.macro.inf:0"); assert.ok(Number.isFinite(debt) && debt < 4e5 && Math.abs(inf) < 12, "no runaway debt or inflation: " + debt + " " + inf);
  }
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

test("M14b a nuclear plant cannot lower prices at once: permit, build, overrun, then ratepayers pay", () => {
  const prov = `[{t:"eplant",src:"nuc",gw:1.2,own:"util"}]`;
  const base = erun(null, 36, [7, 8, 9]), nuke = erun(prov, 36, [7, 8, 9]);
  for (let i = 0; i < nuke.R.length; i++) assert.ok(nuke.R[i].cn <= 2.4 * 1.0001 + 1e-9 || nuke.R[i].cn <= base.R[i].cn + .01, "no nuclear capacity added within nine years of authorizing: " + nuke.R[i].cn + " vs " + base.R[i].cn);
  assert.ok(nuke.p >= base.p - .4, `price is not meaningfully lower (the worlds diverge by chance once the law passes, so a 3% band is allowed): ${nuke.p} vs ${base.p}`);
  const g = newGame("OH", "D", 7); idle(g, 4); g.run(`enact(G.S.OH,{p:${prov},dl:0},"Nuclear Authorization Act",G.n.q)`); idle(g, 1);
  const j = J(g, "G.S.OH.en.pj.find(x=>x.law)"); assert.ok(j && j.src == "nuc" && j.st == "permit" && j.tp >= 12 && j.tb >= 20, "the law creates a project that must be permitted for years then built for years: " + JSON.stringify(j));
  const far = erun(prov, 100, [7, 8, 9]), bs = erun(null, 100, [7, 8, 9]);
  assert.ok(far.R.some((r, i) => r.cn > bs.R[i].cn + .8), "it does eventually come online in at least one world: " + JSON.stringify(far.R.map(r => r.cn)));
  assert.ok(far.p > bs.p - .05, "its capital cost is paid by ratepayers afterwards: " + far.p + " vs " + bs.p);
});

test("M14b contrasting policies on identical seeded worlds do different, understandable things", () => {
  const base = erun(null, 60), carbon = erun(`[{t:"ctax",d:50}]`, 60), rps = erun(`[{t:"erps",pct:60,yr:2040,clean:false}]`, 60), coal = erun(`[{t:"estd",kind:"coal",yr:2034}]`, 60);
  assert.ok(carbon.coal < base.coal - .08, `a carbon price squeezes coal out: ${carbon.coal} vs ${base.coal}`);
  assert.ok(carbon.p > base.p + .4, `and raises prices: ${carbon.p} vs ${base.p}`);
  assert.ok(carbon.co2 < base.co2 * .85, `and cuts emissions: ${carbon.co2} vs ${base.co2}`);
  assert.ok(rps.ren > base.ren + .1, `a renewable standard builds wind and solar: ${rps.ren} vs ${base.ren}`);
  assert.ok(coal.coal < .01 && base.coal > .05, `a coal deadline ends coal burning: ${coal.coal} vs ${base.coal}`);
  assert.ok(coal.minrm < base.minrm - .02, `and the transition squeezes reliability on the way: min reserve ${coal.minrm} vs ${base.minrm}`);
  assert.ok(Math.abs(base.cap - carbon.cap) / base.cap < .5, "capacity numbers stay physical");
});

test("M14b rate caps starve the utility: approvals fall, credit weakens, building slows", () => {
  const frz = erun(`[{t:"erate",cap:0}]`, 100, [7, 8, 9]), base = erun(null, 100, [7, 8, 9]);
  assert.ok(frz.cr < base.cr - .05, `a frozen rate weakens the utility's credit: ${frz.cr} vs ${base.cr}`);
  // prices are compared early, before the two worlds drift apart through unrelated chance events; over a century the frozen rate can end higher because the starved utility builds too little
  const f24 = erun(`[{t:"erate",cap:0}]`, 24, [7, 8, 9, 10]), b24 = erun(null, 24, [7, 8, 9, 10]);
  assert.ok(f24.p < b24.p, `customers pay less meanwhile: ${f24.p} vs ${b24.p}`);
});

test("M14b jurisdiction: Congress can tax and subsidize, only states authorize plants, set rates and permit", () => {
  const g = newGame("OH", "D", 6); idle(g, 4);
  const bad = (t, fed) => J(g, `(()=>{const r=parse(${JSON.stringify("Title: T\n" + t)},G.S.OH,${fed ? 1 : 0});return{p:r.P.length,why:r.bad.map(b=>b.why).join("|")}})()`);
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
  const P = t => J(g, `(()=>{const r=parse(${JSON.stringify("Title: T\n" + t)},G.S.OH,0);return{p:r.P.map(p=>p.t),bad:r.bad.map(b=>b.why)}})()`);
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

test("M14b stories spawn from real conditions over a long game, and every option runs", () => {
  let kinds = {}; for (const sd of [3, 9, 12, 15, 18]) { const g = newGame("OH", "D", sd); asGov(g);
    for (let i = 0; i < 130; i++) { g.run("G.off=1;tick(1);G.off=1;G.cap=4;G.inbox=[]");
      const o = J(g, `(()=>{const o=[];for(const s of G.sx.st){if(!["rate","grid","plant","ind"].includes(s.k)||!s.open||!s.pend)continue;const a=sxAskOf(s);if(a)o.push([s.id,s.k,a.opts.filter(x=>!x.lock).map(x=>x.id)])}return o})()`);
      for (const [id, k, opts] of o) { kinds[k] = (kinds[k] || 0) + 1; g.run(`G.cap=4;sxDo(${id},"${opts[(id + i) % opts.length]}")`); } }
    assert.ok(g.run("JSON.stringify(G.S.OH.en)").indexOf("NaN") < 0 && !/null/.test(g.run("JSON.stringify([G.S.OH.en.p,G.S.OH.en.rm,G.S.OH.en.H])")), "no NaN after playing them"); }
  for (const k of ["rate", "grid", "plant"]) assert.ok(kinds[k] >= 1, k + " stories occur: " + JSON.stringify(kinds));
});

test("M14b other states pass real energy laws and the lawbook says so; unmodeled areas stay resolutions", () => {
  const g = newGame("OH", "D", 11); idle(g, 120);
  const r = J(g, `(()=>{const o={laws:0,real:0,stmtEnv:0,names:{}};for(const st in G.al.lb)for(const e of G.al.lb[st]){if(e.a!="env")continue;if(e.r=="statement")o.stmtEnv++;if((e.r=="signed"||e.r=="override")&&e.st=="active"){o.laws++;o.names[e.t]=(o.names[e.t]||0)+1;if(e.lid&&G.S[st].laws.some(l=>l.id==e.lid))o.real++}}return o})()`);
  assert.ok(r.laws >= 3, "legislatures enact environment and energy laws: " + JSON.stringify(r));
  assert.equal(r.real, r.laws, "each is a real law in that state's law list");
  assert.equal(r.stmtEnv, 0, "energy is a real lever now, never a non-binding resolution");
});

test("M14b state-owned plants are paid by the state; utility plants by ratepayers", () => {
  const run = own => { const g = newGame("OH", "D", 7); idle(g, 4); g.run(`(()=>{const s=G.S.OH;enact(s,{p:[{t:"eplant",src:"gas",gw:1,own:"${own}"}],dl:0},"Plant law",G.n.q)})()`);
    let dc = 0, rb0 = g.run("G.S.OH.en.rb"); for (let i = 0; i < 36; i++) { idle(g, 1); dc = Math.max(dc, g.run("G.S.OH.en.dc||0")); } return { dc, rb: g.run("G.S.OH.en.rb") - rb0, built: g.run("G.S.OH.en.cm||0") }; };
  const pub = run("pub"), ut = run("util");
  assert.ok(pub.dc > 0 && ut.dc == 0, "construction is on the state's books only for a public plant: " + pub.dc + " " + ut.dc);
  assert.ok(ut.built > 0 && ut.rb > 0, "a utility plant joins the rate base when finished: " + JSON.stringify(ut));
  assert.ok(pub.built > 0 && pub.rb < ut.rb, "a public plant does not enter the rate base: " + JSON.stringify([pub.rb, ut.rb]));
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

test("M14b other states' laws are challenged in court: some are struck down, some upheld, each really changes the lawbook", () => {
  const g = newGame("OH", "D", 11); idle(g, 160);
  const r = J(g, `(()=>{const o={up:0,st:0,badSt:0,live:0,ev:0};for(const st in G.al.lb)for(const e of G.al.lb[st]){if(!e.ch)continue;if(e.ch.r=="upheld"){o.up++;if(e.st!="active"&&e.st!="repealed")o.badSt++}else{o.st++;if(e.st!="struck"||G.S[st].laws.some(l=>l.id==e.lid&&l.st!="repealed"))o.badSt++}}
    o.ev=[...(G.al.ev||[]),...(G.al.arc||[])].filter(x=>/sue over/.test(x.t||"")).length;return o})()`);
  assert.ok(r.st >= 1 && r.up >= 1, "both outcomes occur over fifteen years: " + JSON.stringify(r));
  assert.equal(r.badSt, 0, "a struck-down law is really repealed in that state; an upheld one stays");
  assert.ok(r.ev >= r.st, "every landmark ruling is in the almanac: " + JSON.stringify(r));
});
