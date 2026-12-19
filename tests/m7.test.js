const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");
const fresh = (seed = 21, st = "OH", pt = "D") => { const g = newGame(st, pt, seed); g.run("lbills=function(){};scandal=function(){};G.bills=[]"); return g; };
const earn = (g, hi = 2) => g.run(`(()=>{const me=G.me;me.acc=[1,2,3,4,5].map(i=>({q:0,t:"Law "+i,iss:["edu"],ch:"SH"}));G.yrs=12;me.hi=${hi};me.nid=60;CHALL.flatMap(members).filter(m=>!m.P&&m.p==me.p).slice(0,20).forEach(m=>remember(m,"help",90,"t",0));CHALL.forEach(c=>{const l=G.ld[c];[l.lead,l.min].forEach(id=>{const m=who(id);if(m&&!m.P)remember(m,"help",90,"t",0)})})})()`);
const tickN = (g, n) => { for (let i = 0; i < n; i++) g.run("tick(1)"); };

// ---------------- Part A: audit fixes
test("NPC-only races never contain the player, even when the player holds the seat", () => {
  const g = fresh(3);
  for (const k of ["gov", "pres"]) {
    const r = g.run(`(()=>{const C=buildContest('${k}',2030,{npc:1});return[...C.hop.D,...C.hop.R].filter(c=>c.P||c===G.me).length+(C.ind&&C.ind.P?1:0)+(C.seat&&C.seat.P?1:0)})()`);
    assert.equal(r, 0, k + " field excludes the undeclared player");
  }
  // the player is the sitting governor but term-limited out: their seat is open and they are not on the ballot
  g.run("G.off=1;G.gov=Object.assign({},G.me,{P:1});");
  assert.equal(g.run("(()=>{const C=npcRun('gov',2030);return[C.hop.D,C.hop.R].flat().some(c=>c.P)||[C.nom.D,C.nom.R].some(c=>c&&c.P)})()"), false);
});
test("targeted advertising stock fades once per quarter regardless of how many candidates there are", () => {
  const g = fresh(4); earn(g); g.run("G.run='pres';G.camp=null;ensureCamp()");
  g.run("(()=>{const C=G.camp;for(let i=0;i<4;i++)cs(C,freshFor('USS',0,'D'));C.sa={OH:{D:10,R:6,I:0}}})()");
  assert.ok(g.run("Object.keys(G.camp.cs).length") >= 6, "six or more candidates in the field");
  g.run("decayStock(G.camp)"); assert.deepEqual(g.run("G.camp.sa.OH"), { D: 5, R: 3, I: 0 });
  const g2 = fresh(4); earn(g2); g2.run("G.run='pres';G.camp=null;ensureCamp();G.camp.sa={OH:{D:100,R:100,I:0}};G.cash=0");
  const n = g2.run("Object.keys(G.camp.cs).length"); g2.run("decayStock(G.camp)"); assert.equal(g2.run("G.camp.sa.OH.D"), 50, "halved exactly once with " + n + " candidates");
});
test("vote shares are always valid: no negatives, sum to 100%, in every state and for lopsided races", () => {
  const g = fresh(5); earn(g); g.run("G.run='pres';G.camp=null;ensureCamp();G.camp.ph='gen'");
  const bad = g.run(`(()=>{const C=G.camp,bad=[];C.nom.D=C.hop.D[0];C.nom.R=C.hop.R[0];const i=freshFor('USS',0,'D');i.p='I';i.ideo=-.2;C.ind=regCand(C,i);const s=cs(C,i);s.nid=100;s.gnd=100;s.ad=500;
   for(const dl of [-60,-20,0,20,78,100]){for(const bump of [-9,0,9]){C.hid.nz=bump;for(const id of Object.keys(G.S).concat("DC")){const x=shareOf(C,{st:id,dl});const V=x.V,t=V.D+V.R+V.I;if(V.D<0||V.R<0||V.I<0||Math.abs(t-1)>1e-9)bad.push([id,dl,V])}}}return bad})()`);
  assert.deepEqual(bad, []);
  const dc = g.run("(()=>{const C=G.camp;const V=shareOf(C,{st:'DC',dl:78}).V;return V})()"); assert.ok(dc.D > 0 && dc.R > 0 && Math.abs(dc.D + dc.R + dc.I - 1) < 1e-9);
  // without an independent nothing changes
  const h = fresh(5); earn(h); h.run("G.run='ush';G.camp=null;ensureCamp();G.camp.ph='gen';G.camp.nom.D=G.camp.hop.D[0];G.camp.nom.R=G.camp.hop.R[0];G.camp.ind=null");
  const V = h.run("shareOf(G.camp,{}).V"); assert.equal(V.I, 0); assert.ok(Math.abs(V.D + V.R - 1) < 1e-12);
});
test("choosing the campaign you already have changes nothing; switching away and back restores the same nominees", () => {
  const g = fresh(6); earn(g); tickN(g, 1);
  g.run("G.cash=80;setRun('ush')"); const a = g.run("(()=>{const C=G.camp;return{id:C.id,hid:JSON.stringify(C.hid),d:C.hop.D.map(c=>c.id),r:C.hop.R.map(c=>c.id),hist:C.hist.length}})()");
  g.run("G.cash=500;G.cap=4;adBuy('rec',1)"); const ad1 = g.run("cs(G.camp,G.me).ad"); assert.ok(ad1 > 0);
  g.run("setRun('ush')"); assert.equal(g.run("G.camp.id"), a.id); assert.equal(g.run("cs(G.camp,G.me).ad"), ad1, "ad stock survives re-selecting the same race");
  g.run("setRun('seat')"); assert.notEqual(g.run("G.camp.id"), a.id); g.run("setRun('ush')");
  const b = g.run("(()=>{const C=G.camp;return{id:C.id,hid:JSON.stringify(C.hid),d:C.hop.D.map(c=>c.id),r:C.hop.R.map(c=>c.id)}})()");
  assert.equal(b.id, a.id); assert.equal(b.hid, a.hid); assert.deepEqual(b.d, a.d); assert.deepEqual(b.r, a.r);
  assert.equal(g.run("cs(G.camp,G.me).ad"), ad1, "the campaign's progress is restored, not rerolled");
});
test("once you hold a party's nomination you cannot switch races to reroll rivals", () => {
  const g = fresh(7); earn(g); tickN(g, 1); g.run("G.cash=80;setRun('ush')");
  g.run("(()=>{const C=G.camp;C.hop[G.me.p]=[G.me];C.ph='prim';primResolve(C)})()"); assert.equal(g.run("G.camp.ph"), "gen");
  g.run("render=function(){}"); const id = g.run("G.camp.id"); g.run("setRun('seat')"); assert.equal(g.run("G.camp.id"), id); assert.equal(g.run("G.camp.k"), "ush"); assert.ok(/nomination/.test(g.run("msg")));
});
test("independents keep their own identity and caucus with a party; they run again as independents", () => {
  const g = fresh(8); const r = g.run(`(()=>{const C=buildContest('gov',2030,{npc:1});const i=freshFor('USS',0,'D');i.p='I';i.ideo=-.5;i.pl='Reform';regCand(C,i);C.ind=i;C.indN='Reform';
   const x=Object.assign(i,{});caucus(x,C);return{aff:i.aff,p:i.p,cau:i.cau,pl:i.pl,ind:i.ind,car:(i.car||[]).map(c=>c.t).join('|')}})()`);
  assert.equal(r.aff, "I"); assert.equal(r.cau, "D"); assert.equal(r.p, "D"); assert.equal(r.pl, "Reform"); assert.ok(/independent/.test(r.car));
  // as sitting governor, next time they are on the ballot as the independent, not as a party nominee
  const q = g.run(`(()=>{const i=Object.values(G.pool).find(m=>m.aff=='I');if(!i)return null;i.tm=1;i.now='Governor';G.gov=i;i.amb=1;i.sc=0;let ok=0;for(const yr of [2030,2034,2038]){const C=buildContest('gov',yr,{npc:1});if(C.ind===i)ok++;if([...C.hop.D,...C.hop.R].includes(i))return'listed as party member'}return ok})()`);
  assert.ok(q === null || q !== "listed as party member");
  // the identity survives save and load
  const txt = g.run("saveText()"); const h = fresh(8); assert.equal(h.run(`loadText(${JSON.stringify(txt)})`), true);
  assert.equal(h.run("Object.values(G.pool).filter(m=>m.aff=='I').length"), g.run("Object.values(G.pool).filter(m=>m.aff=='I').length"));
});
test("an Electoral College majority is required (270 of 538); otherwise the House decides by state delegation", () => {
  const g = fresh(9);
  assert.equal(g.run("ecMaj(538)"), 270); assert.equal(g.run("ecWin({D:269,R:269,I:0},270)"), null); assert.equal(g.run("ecWin({D:270,R:268,I:0},270)"), "D"); assert.equal(g.run("ecWin({D:200,R:200,I:138},270)"), null);
  g.run("G.run='pres';G.camp=null;(()=>{earn=0})");
  const run = (hz) => g.run(`(()=>{const C=buildContest('pres',2028,{npc:1});C.nom.D=C.hop.D[0];C.nom.R=C.hop.R[0];C.ph='gen';
    for(const m of G.USH){if(m.st){m.p=${JSON.stringify(hz)}}}const st={};for(const id in G.S)st[id]={w:'D'};
    const i=freshFor('USS',0,'D');i.p='I';C.ind=regCand(C,i);const ct=contingent(C,{D:200,R:199,I:139},st);return{w:ct.w,dv:ct.dv,need:ct.need,top:ct.top,stale:ct.stalemate}})()`);
  const d = run("D"), r = run("R");
  assert.equal(d.w, "D"); assert.equal(d.dv.D, 50); assert.equal(d.need, 26); assert.equal(r.w, "R"); assert.equal(r.dv.R, 50);
  assert.deepEqual(d.top, ["D", "R", "I"]);
  // end-to-end: force a no-majority general election and confirm a contingent result is recorded
  const e = g.run(`(()=>{const C=buildContest('pres',2028,{npc:1});C.ph='prim';primStage(C);C.ind=null;const i=freshFor('USS',0,'D');i.p='I';i.ideo=0;C.ind=regCand(C,i);cs(C,i).nid=100;cs(C,i).gnd=100;cs(C,i).ad=800;
    for(const id of Object.keys(G.S))C.sa[id]={D:0,R:0,I:0};const x=resolve(C);const tot=x.ev.D+x.ev.R+x.ev.I;return{tot,maj:x.maj,cont:!!x.cont,w:x.w,mx:Math.max(x.ev.D,x.ev.R,x.ev.I)}})()`);
  assert.equal(e.maj, Math.floor(e.tot / 2) + 1); assert.equal(e.cont, e.mx < e.maj, "a contingent election happens exactly when nobody has a majority");
});
test("eligibility: age, term limits, one executive office at a time, and appointed senators", () => {
  const g = fresh(10);
  g.run("G.prs.tm=2;G.prs.amb=1"); assert.equal(g.run("eligible(G.prs,'pres')"), false, "a twice-elected president cannot run again");
  g.run("G.prs.tm=1;G.prs.pt=2"); assert.equal(g.run("eligible(G.prs,'pres')"), false, "two presidential terms for life");
  g.run("G.prs.pt=1"); assert.equal(g.run("eligible(G.prs,'pres')"), true);
  assert.equal(g.run("eligible(G.prs,'gov')"), false, "a sitting president is not a governor");
  g.run("G.gov.tm=2"); assert.equal(g.run("eligible(G.gov,'gov')"), false); assert.equal(g.run("hopefuls('gov',G.gov.p,5).includes(G.gov)"), false);
  g.run("G.gov.tm=1"); assert.equal(g.run("eligible(G.gov,'gov')"), true);
  const yid = g.run("(()=>{for(let i=1;i<500;i++)if(ageOf({id:i,yrs:0})<35)return i})()"); assert.ok(yid, "a 34-year-old exists");
  assert.equal(g.run(`eligible({id:${yid},yrs:0,nm:'Young',p:'D'},'pres')`), false, "a 34-year-old cannot be president"); assert.equal(g.run(`eligible({id:${yid},yrs:0,nm:'Young',p:'D'},'gov')`), true);
  g.run("(()=>{const o=G.USS.find(m=>m.st==G.home);G.gov.p=o.p=='D'?'R':'D'})()");
  const o = g.run("(()=>{const o=G.USS.find(m=>m.st==G.home),was=o.p,h=heir(o,'USS');return{was,got:h.p,gov:G.gov.p,appt:h.appt||0}})()"); assert.equal(o.got, o.gov, "the governor appoints a senator of their own party"); assert.equal(o.appt, 1);
  // the player: term limits and the Twenty-Second Amendment
  g.run("G.off=2;G.me.tm=2"); assert.ok(/two terms/.test(g.run("eligP('pres')"))); assert.equal(g.run("ready('pres').ok"), false);
  g.run("G.me.tm=1;G.me.pt=2"); assert.ok(/Twenty-Second/.test(g.run("eligP('pres')")));
  g.run("G.off=1;G.me.tm=2;G.me.pt=0"); assert.ok(/two consecutive/.test(g.run("eligP('gov')")));
  g.run("G.off=0"); assert.equal(g.run("eligP('gov')"), "");
});

// ---------------- Part B: executive government and courts
const fresh2 = (seed = 21, st = "OH", pt = "D") => { const g = fresh(seed, st, pt); g.run(`function align(P,party){party=party||'D';const i=bi(P);for(const c of CHALL)members(c).forEach(m=>{if(!m.P){m.p=party;m.ideo=i;m.loy=1;m.rel=50}});G.gov.p=party;G.gov.ideo=i;G.prs.p=party;G.prs.ideo=i;G.n.pp=party;IX=null;CHALL.forEach(organize)}`); return g; };
const asExec = (g, k) => g.run(`(()=>{const w={nm:G.me.nm,p:G.me.p,ideo:G.me.ideo,int:G.me.int,id:0,P:1};setExec('${k}',w,"defeated");G.off=${k == "gov" ? 1 : 2}})()`);
const quiet = g => g.run("render=function(){};lbills=function(){};scandal=function(){}");

test("every level has seven agencies with persistent, named heads who live in the pool", () => {
  const g = fresh2(11);
  for (const l of ["F", "S"]) {
    assert.equal(g.run(`ags('${l}').length`), 7);
    const heads = g.run(`ags('${l}').map(a=>{const h=headOf(a);return{id:h.id,now:h.now,cmp:h.cmp,p:h.p,pool:!!G.pool[h.id]}})`);
    assert.ok(heads.every(h => h.pool && h.now && h.cmp > 0), "heads are real persistent people");
    assert.equal(new Set(heads.map(h => h.id)).size, 7);
    assert.ok(heads.every(h => h.p == g.run(`chief('${l}').p`)), "an administration starts with its own party's appointees");
  }
});
test("agency performance changes how well program money works, through staffing, morale and the head's competence", () => {
  const g = fresh2(12); quiet(g); const a = "agOf('S','edu')";
  const base = g.run(`${a}.perf`);
  g.run(`(()=>{const a=${a};a.stf=95;a.mor=90;headOf(a).cmp=.95;for(let i=0;i<10;i++)agStep('S',a)})()`); const hi = g.run(`${a}.perf`);
  g.run(`(()=>{const a=${a};a.stf=15;a.mor=10;headOf(a).cmp=.1;a.bk=30;for(let i=0;i<10;i++)agStep('S',a)})()`); const lo = g.run(`${a}.perf`);
  assert.ok(hi > base + 8 && lo < base - 15, `performance responds to staffing, morale, competence (${lo} < ${base} < ${hi})`);
  // the effect reaches the economy: identical states, strong versus failing education department
  const out = f => g.run(`(()=>{const s=JSON.parse(JSON.stringify(G.S.OH));s.agf={edu:${f}};const n=JSON.parse(JSON.stringify(G.n));for(let i=0;i<8;i++)stepS(s,n);return[s.u,s.w,s.pov]})()`);
  const good = out(.1), bad = out(-.1); assert.ok(good.some((v, i) => Math.abs(v - bad[i]) > 1e-9), "agency performance changes economic results");
  g.run("exFx()"); const f = g.run("G.S.OH.agf.edu"); assert.ok(Math.abs(f) <= .1 && f < 0 && g.run("G.S.OH.agf.edu") == f, "agf follows departmental performance (" + f + ")");
});
test("a new governor of the other party inherits resignations and fills vacancies through Senate confirmation", () => {
  const g = fresh2(15, "OH", "D"); quiet(g); g.run("G.gov.p='R';G.gov.ideo=.5;const E=G.ex;ags('S').forEach(a=>{const h=headOf(a);h.p='R'})");
  const before = g.run("ags('S').map(a=>a.head)"); asExec(g, "gov"); g.run("tick(1)");
  const vac = g.run("ags('S').filter(a=>!headOf(a)).length"); assert.equal(vac, 7, "all seven Republican heads left with the old administration");
  assert.ok(before.every(id => g.run(`who(${id}).out.how`) == "resigned"), "they are persistent former officials");
  assert.equal(g.run("openI().filter(i=>i.k=='exec'&&i.sub=='cab').length"), 1, "one summary item, not seven");
  // an opposition state senate: loyalist nominees are rejected, a bipartisan name passes
  g.run("G.sen.forEach(m=>{if(!m.P){m.p='R';m.ideo=.45;m.rel=0}})"); const n = g.run("G.ex.nom.find(n=>n.st=='pick')"); const pr = n.proj; assert.ok(!pr[0].ok && !pr[1].ok, "loyalists fail an opposition Senate"); assert.ok(pr[2].ok, "the bipartisan nominee is confirmable");
  const rej = g.run(`appoint(${n.id},0)`); assert.match(rej, /rejected/); assert.equal(g.run(`!!agOf('S','${n.ag}').head`), false);
  const n2 = g.run("G.ex.nom.find(n=>n.st=='pick'&&n.id!=" + n.id + ")"); const ok = g.run(`appoint(${n2.id},2)`); assert.match(ok, /confirmed/); assert.ok(g.run(`!!agOf('S','${n2.ag}').head`));
  const hid = g.run(`agOf('S','${n2.ag}').head`); assert.equal(g.run(`who(${hid}).now`), g.run(`AGT.S['${n2.ag}']`));
});
test("nominee votes are explainable and a dismissed official is remembered", () => {
  const g = fresh2(14); quiet(g); asExec(g, "gov"); g.run("tick(1)"); g.run("xNomAll('S')");
  const t = g.run("(()=>{const m=G.sen.find(x=>!x.P);return nomV(m,xcand('S','edu','D'),'S').P.map(p=>p[0])})()"); assert.ok(["Ideology fit", "Competence", "Ethics record"].every(x => t.includes(x)), t.join());
  g.run("G.ex.nom=[];if(!headOf(agOf('S','edu')))seat('S',agOf('S','edu'),xcand('S','edu','D'))");const h = g.run("headOf(agOf('S','edu')).id"); g.run("render=function(){};vacate('S',agOf('S','edu'),'dismissed','test')");
  assert.equal(g.run(`who(${h}).out.how`), "dismissed"); assert.ok(g.run(`who(${h}).mem.some(e=>e.w<0&&/dismissed/.test(e.t))`), "they remember it");
  assert.ok(g.run("G.ex.nom.some(n=>n.ag=='edu'&&n.st=='pick')"), "the vacancy opens a nomination");
});
test("an executive order's legal authority comes from real statutes, emergencies and process, and orders are enacted laws", () => {
  const g = fresh2(15); quiet(g); asExec(g, "gov"); g.run("tick(1)"); g.run("xNomAll('S')");
  const au = () => g.run("ordAuth('S','edu',0,'approp')"); const a0 = au(); assert.equal(a0.n, 0); assert.match(a0.t, /no statute/);
  // pass an education statute through the real legislative process
  const b = g.run("(()=>{G.cap=9;TXT='Spend $200 million on education.';ICH='';an();intro();return G.bills[G.bills.length-1].id})()"); g.run("align(G.bills[0].p,'D')");
  for (let i = 0; i < 14 && g.run(`(G.bills.concat(G.done)).find(b=>b.id==${b}).st`) != "law"; i++) g.run("G.bills.forEach(b=>{if(b.sp.id==0)b.att=1});tick(1)");
  assert.equal(g.run(`(G.bills.concat(G.done)).find(b=>b.id==${b}).st`), "law", "a statute funding education was enacted");
  const a1 = au(); assert.ok(a1.n >= 1 && a1.v > a0.v + .3, `a statute raises legal authority (${a0.v} -> ${a1.v})`); assert.match(a1.t, /delegated/);
  g.run("G.ex.em.S={q0:G.n.q,q1:G.n.q+4,k:'Flood'}"); const a2 = au(); assert.ok(a2.v > a1.v && a2.em, "an emergency adds authority");
  const laws0 = g.run("G.S.OH.laws.length"), sp0 = g.run("G.S.OH.sp.hou"); g.run("G.cap=3;xOrder('surge','hou')");
  assert.equal(g.run("G.S.OH.laws.length"), laws0 + 1); const L = g.run("G.S.OH.laws[G.S.OH.laws.length-1]"); assert.equal(L.ord, 1); assert.ok(L.items.every(i => i.st == "active"));
  assert.ok(g.run("G.S.OH.sp.hou") > sp0, "the order actually moves money"); assert.equal(g.run("G.cap"), 2, "an order costs a schedule slot");
  const id = g.run("G.ex.ord[G.ex.ord.length-1].id"); g.run(`xRevoke(${id})`); assert.equal(g.run("G.S.OH.sp.hou"), sp0, "revoking undoes it"); assert.equal(g.run(`G.ex.ord.find(o=>o.id==${id}).st`), "revoked");
});
test("the bench: nine federal and seven state justices with philosophies, ages and appointment histories", () => {
  const g = fresh2(16);
  const F = g.run("sitting('F')"), S = g.run("sitting('S')"); assert.equal(F.length, 9); assert.equal(S.length, 7);
  for (const j of F.concat(S)) { assert.ok(j.id > 0 && j.me in { text: 1, purp: 1, prec: 1, def: 1 } && j.ph >= -1 && j.ph <= 1 && j.apt.by && j.apt.q <= 0 + 1 && j.age0 >= 48); }
  assert.ok(new Set(F.map(j => j.me)).size >= 2, "different judicial philosophies"); assert.ok(F.some(j => j.ph < -.3) && F.some(j => j.ph > .3), "both wings are represented");
  assert.ok(F.every(j => g.run(`!!G.pool[${j.id}]`) && g.run(`who(${j.id}).nm`) == j.nm), "justices are persistent identities");
});
test("a court can strike one provision of a law and uphold the rest, and a struck provision stops having effect", () => {
  const g = fresh2(17); quiet(g); const s0 = g.run("G.S.OH.mw");
  g.run("(()=>{const s=G.S.OH;const L=enact(s,{p:[{t:'mw',d:1,o:1},{t:'reg',d:1,o:1}],t:'Test Act'},'Test Act',G.n.q);L.ord=0;G.__L=L.id})()");
  g.run(`(()=>{const L=G.S.OH.laws.find(l=>l.id==G.__L);const c=ctFile({lv:'S',src:'law',t:'Test Act',refs:[['OH',G.__L]],P:L.items.map(i=>i.p),pl:'state',claim:'taking'});G.__cid=c.id;c.provs[0].m=.02;c.provs[1].m=.97;c.provs[0].ln=0;c.provs[1].ln=0;c.sal=.3})()`);
  assert.ok(g.run("G.S.OH.mw") > s0 + .9, "the wage floor took effect");
  const cc = "G.ct.cs.find(c=>c.id==G.__cid)"; for (let i = 0; i < 12 && g.run(cc + ".st") != "closed"; i++) g.run("tick(1)");
  const c = g.run(cc); assert.equal(c.st, "closed"); assert.equal(c.res, "partial", "one provision struck, one upheld"); assert.deepEqual(c.inv, [1]);
  const L = g.run("G.S.OH.laws.find(l=>l.id==G.__L)"); assert.equal(L.items[0].st, "active"); assert.equal(L.items[1].st, "void"); assert.equal(L.st, "active");
  assert.ok(Math.abs(g.run("G.S.OH.mw") - s0 - 1) < 1e-6, "the upheld provision still applies"); assert.ok(g.run("G.ct.pr.length") >= 1, "a precedent was recorded");
});
test("injunctions suspend a measure and lifting them restores it exactly", () => {
  const g = fresh2(18); quiet(g); const sp0 = g.run("G.S.OH.sp.hou"), eq = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-6, m);
  g.run("(()=>{const L=enact(G.S.OH,{p:[{t:'sp',k:'hou',d:50,o:1}],t:'Housing Act'},'Housing Act',G.n.q);G.__L=L.id;G.__c={id:77,refs:[['OH',L.id]]}})()"); const on = g.run("G.S.OH.sp.hou"); eq(on, sp0 + 50);
  g.run("ctSet(G.__c,[0],'enj')"); eq(g.run("G.S.OH.sp.hou"), sp0, "enjoined: no effect"); assert.equal(g.run("G.S.OH.laws.find(l=>l.id==G.__L).items[0].st"), "enj");
  g.run("ctSet(G.__c,[0],'act')"); eq(g.run("G.S.OH.sp.hou"), on, "restored"); assert.equal(g.run("G.S.OH.laws.find(l=>l.id==G.__L).items[0].st"), "active");
  g.run("ctSet(G.__c,[0],'void')"); eq(g.run("G.S.OH.sp.hou"), sp0); g.run("ctSet({id:78,refs:G.__c.refs},[0],'act')"); eq(g.run("G.S.OH.sp.hou"), sp0, "a struck item is not restored by an unrelated case"); g.run("ctSet(G.__c,[0],'act')"); eq(g.run("G.S.OH.sp.hou"), on, "a reversal by the same case restores it");
});
test("legal arguments matter: the same case scores differently when the argument matches the bench, and precedent shifts later cases", () => {
  const g = fresh2(19); quiet(g);
  g.run("(()=>{ctOpen({lv:'S',src:'order',ord:null,t:'Test Order',P:[{t:'reg',d:1,len:4}],doc:'ultra',au:.5,par:'D',own:1,pl:'state',pk:'OH'},null)})()");
  const d = g.run(`(()=>{const c=G.ct.cs[G.ct.cs.length-1];c.side=null;const js=sitting('S'),tot=a=>{c.arg=a;return js.reduce((s,j)=>s+score(j,c,c.provs[0]).s,0)};return{text:tot('text'),purp:tot('purp'),prec:tot('prec'),def:tot('def')}})()`);
  assert.ok(new Set(Object.values(d).map(v => v.toFixed(3))).size >= 3, "different arguments move the court differently: " + JSON.stringify(d));
  const p0 = g.run("ctPrecN('ultra','S')"); g.run("G.ct.pr.push({claim:'ultra',lv:'S',dir:'struck',t:'x',q:G.n.q,tier:2,v:'5-2'})"); assert.ok(g.run("ctPrecN('ultra','S')") > p0 + .5, "a Supreme Court precedent counts");
  const a = g.run("ordAuth('S','reg',0,'ultra').v"); g.run("G.ct.pr.pop()"); assert.ok(g.run("ordAuth('S','reg',0,'ultra').v") > a, "an adverse precedent lowers an order's legal authority");
});
test("an order struck down as exceeding authority has consequences for the agency, the official and the record", () => {
  const g = fresh2(20); quiet(g); asExec(g, "gov"); g.run("tick(1);xNomAll('S');G.cap=4;xOrder('permit',null)");
  const o = g.run("G.ex.ord[G.ex.ord.length-1]"), a0 = g.run("agOf('S','com').ov"), er0 = g.run("agOf('S','com').err"), ap0 = g.run("appr()");
  g.run(`(()=>{const k=ctOpen({lv:'S',src:'order',ord:${o.id},t:__qaData.v0,P:[{t:'reg',d:-1,len:12}],doc:'ultra',au:.1,par:'D',pl:'state'},G.ex.ord.find(x=>x.id==${o.id}));k.provs.forEach(p=>{p.m=.99;p.ln=0});k.sal=.2;k.arg='text';k.jus=0})()`, { v0: o.nm });
  for (let i = 0; i < 14 && g.run("G.ct.cs.some(c=>c.st!='closed')"); i++) g.run("tick(1)");
  assert.ok(["struck", "limited"].includes(g.run(`G.ex.ord.find(x=>x.id==${o.id}).st`)), "the order was struck"); assert.ok(g.run("agOf('S','com').ov") > a0, "the agency carries the legal setback");
  assert.ok(g.run("agOf('S','com').err") >= er0, "oversight risk rises"); assert.ok(g.run("G.pub.some(e=>e.k=='court'&&e.w<0)"), "the public notices an overreaching executive");
  assert.ok(g.run("G.ct.ov.S") >= 1);
});
test("justices retire or die; the President nominates; the Senate can reject; seats stay empty until filled", () => {
  const g = fresh2(23); quiet(g); asExec(g, "pres"); g.run("tick(1);xNomAll('F')");
  const id = g.run("G.ct.sc.F[3]"), before = g.run(`who(${id}).nm`);
  g.run(`(()=>{const j=who(${id});j.age0=88;G.ct.sc.F.forEach((x,i)=>{if(i!=3&&x)who(x).age0=40});for(let i=0;i<40&&G.ct.sc.F[3];i++)ctBench()})()`);
  assert.equal(g.run("G.ct.sc.F[3]"), null, "the elderly justice left the bench"); assert.ok(g.run(`G.pool[${id}].out.how`) in { retired: 1, died: 1 }); assert.equal(g.run(`who(${id}).nm`), before, "still a persistent person");
  assert.equal(g.run("sitting('F').length"), 8);
  g.run("G.ct.vac.forEach(v=>v.q=-9);ctBench()"); const n = g.run("G.ex.nom.find(n=>n.jud&&n.st=='pick')"); assert.ok(n, "a vacancy opens a nomination for the player President"); assert.equal(n.cands.length, 3);
  assert.equal(g.run("openI().some(i=>i.k=='exec'&&i.sub=='nom'&&i.nid==" + n.id + ")"), true);
  // hostile Senate rejects a nominee from the other wing
  g.run("G.USS.forEach(m=>{if(!m.P){m.p='R';m.ideo=.6}})"); const r = g.run(`appoint(${n.id},0)`);
  const pj = n.proj; assert.equal(pj[0].ok, false, "a hostile Senate would reject the first pick"); assert.match(r, /rejected/); assert.equal(g.run("G.ct.sc.F[3]"), null); assert.equal(g.run("sitting('F').length"), 8, "seat stays vacant");
  g.run("G.USS.forEach(m=>{if(!m.P){m.p='D';m.ideo=-.6;m.rel=40}})"); g.run("G.ex.nom.push({id:999,l:'F',jud:1,seat:3,cands:G.ex.nom.find(n=>n.jud).cands,st:'pick',q:G.n.q});projOf(G.ex.nom[G.ex.nom.length-1])");
  const ok = g.run("appoint(999,0)"); assert.match(ok, /confirmed/); assert.equal(g.run("sitting('F').length"), 9); const j = g.run("who(G.ct.sc.F[3])"); assert.equal(j.apt.p, "D"); assert.match(j.apt.by, /President/);
});
test("budgets are proposed, negotiated and enacted as real spending; a failed budget freezes programs", () => {
  const g = fresh2(23); quiet(g); asExec(g, "gov"); g.run("tick(1);xNomAll('S');G.ex.bud={};bOpen()");
  const B = () => g.run("G.ex.bud"); assert.equal(B().st, "draft");
  g.run("G.sen.forEach(m=>{if(!m.P){m.p='D';m.rel=30}});G.leg.forEach(m=>{if(!m.P){m.p='D';m.rel=30}})"); g.run("bSet('edu',2);bSet('hlt',1)"); const T = g.run("bTally()"); assert.ok(T.ok, "a friendly legislature passes a modest budget");
  const t = g.run("bsup(G.sen.find(m=>!m.P),G.ex.bud.req,'S').P.map(p=>p[0])"); assert.ok(["Party", "Priorities", "Their pet issue", "Deficit worries"].every(x => t.includes(x)), "explainable support: " + t);
  const edu0 = g.run("G.S.OH.sp.edu"), b = g.run("G.S.OH.b.edu"); g.run("bEnact(0)"); assert.ok(Math.abs(g.run("G.S.OH.sp.edu") - edu0 - Math.round(2 * .04 * b)) < 1e-6, "two steps raise education by about 8% of baseline");
  assert.equal(g.run("G.ex.bud.st"), "done"); assert.ok(g.run("G.S.OH.laws.some(l=>/Budget/.test(l.title))"));
  // hostile legislature: negotiation with named demands
  g.run("for(let i=0;i<10&&(G.ex.bud.st=='done'||!G.ex.bud.req);i++)tick(1)"); g.run("[G.sen,G.leg].forEach(c=>c.forEach((m,i)=>{if(!m.P){m.p='R';m.ideo=i%2?.6:.15;m.rel=i%2?-30:-5}}))");
  g.run("bSet('wel',1);bSet('hou',1);bSet('edu',1)"); assert.equal(g.run("bTally().ok"), false); g.run("bSubmit()"); assert.equal(g.run("G.ex.bud.st"), "talks");
  assert.ok(g.run("G.ex.bud.dem.length") > 0, "the opposition names its demands");
  const sp0 = g.run("G.S.OH.sp.wel"); g.run("G.ex.bud.fy=2027+Math.floor(G.n.q/4);bAuto()"); assert.equal(g.run("G.ex.bud.st"), "done"); assert.equal(g.run("G.S.OH.sp.wel"), sp0, "no deal: programs continue at last year's levels");
});
test("disasters put real decisions on the governor's desk; emergency powers expire and take emergency orders with them", () => {
  const g = fresh2(24); quiet(g); asExec(g, "gov"); g.run("tick(1);xNomAll('S')");
  g.run("G.S.OH.sh=4;exDisaster('OH','Flood',4)"); const it = g.run("openI().find(i=>i.sub=='dis')"); assert.ok(it, "a decision is waiting"); const res0 = g.run("G.S.OH.res");
  g.run(`inboxAct(${it.id},'decl')`); assert.ok(g.run("G.S.OH.sh") < 2.5, "relief reduces the shock"); assert.ok(g.run("G.S.OH.res") < res0, "the reserve fund pays for it"); assert.ok(g.run("!!emOn('S')"));
  g.run("G.cap=3;xOrder('wage',null)"); assert.equal(g.run("G.ex.ord[G.ex.ord.length-1].em"), 1, "issued under emergency powers"); const id = g.run("G.ex.ord[G.ex.ord.length-1].id");
  g.run("G.ex.em.S.q1=G.n.q;G.ex.em.S.done=0;lapse('S')"); assert.equal(g.run(`G.ex.ord.find(o=>o.id==${id}).st`), "lapsed", "emergency orders lapse with the emergency");
  // doing nothing has a cost
  const g2 = fresh2(24); quiet(g2); asExec(g2, "gov"); g2.run("tick(1);xNomAll('S');G.S.OH.sh=4;exDisaster('OH','Flood',4)"); const i2 = g2.run("openI().find(i=>i.sub=='dis')"), sh = g2.run("G.S.OH.sh"); g2.run(`inboxAct(${i2.id},'norm')`); assert.equal(g2.run("G.S.OH.sh"), sh); assert.ok(g2.run("G.pub.some(e=>e.k=='crisis'&&e.w<0)"));
});
test("oversight: an opposition-controlled chamber investigates a failing agency and the executive's response matters", () => {
  const g = fresh2(25); quiet(g); asExec(g, "gov"); g.run("tick(1);xNomAll('S');G.ld.SH.maj='R';const a=agOf('S','wel');a.perf=30;a.err=.9");
  let opened = null; for (let i = 0; i < 40 && !opened; i++) { g.run("G.ex.pr=[];exProbes()"); opened = g.run("G.ex.pr.find(p=>p.st!='done')"); }
  assert.ok(opened, "the investigation opens"); assert.ok(g.run("G.sto.some(s=>s.k=='probe')"), "a developing story appears"); const it = g.run("openI().find(i=>i.sub=='probe')"); assert.ok(it);
  const ap0 = g.run("appr()"); g.run(`inboxAct(${it.id},'stone')`); assert.equal(g.run(`G.ex.pr.find(p=>p.id==${opened.id}).stone`), 1); assert.ok(g.run("agOf('S','wel').ov") > 0, "stonewalling adds legal exposure");
  g.run(`exProbeStep({pid:${opened.id}})`); assert.equal(g.run(`G.ex.pr.find(p=>p.id==${opened.id}).st`), "done"); assert.ok(g.run("G.pub.some(e=>e.k=='probe')"), "the report affects approval");
});
test("state-federal disputes arise from real federal orders; a governor can sue and the case enters the courts", () => {
  const g = fresh2(26, "OH", "D"); quiet(g); asExec(g, "gov"); g.run("tick(1);xNomAll('S');G.prs.p='R';G.prs.ideo=.6;G.prs.nm='Pat Reed'");
  g.run("mkOrder('F',{nm:'Federal housing order',doc:'ultra',key:'reg',P:()=>[{t:'reg',d:-1,len:8,o:1}],proc:0,ag:'com',dir:.5,g:[]});G.ex.ord[G.ex.ord.length-1].by=G.prs.id");
  g.run("G.ex.ord.forEach(o=>{if(o.l=='F')o.by=G.prs.id});briefItem('S','disp',null)"); const it = g.run("openI().find(i=>i.sub=='disp')"); assert.ok(it, "a dispute is on the governor's desk");
  g.run("G.ct.cs=[]"); g.run(`inboxAct(${it.id},'sue')`); const c = g.run("G.ct.cs[G.ct.cs.length-1]"); assert.ok(c && c.own == 1 && c.claim == "fed" && c.pl == "State of OH");
});
test("laws that pass through the legislature are queued for constitutional challenge", () => {
  const g = fresh2(21); quiet(g); g.run("G.ct.pend=[]");
  g.run("G.cap=9;TXT='Raise sales tax by 0.2 points';ICH='';an();align(DR.P)"); const b = g.run("(()=>{intro();return G.bills[G.bills.length-1].id})()");
  for (let i = 0; i < 14 && g.run(`(G.bills.concat(G.done)).find(b=>b.id==${b}).st`) != "law"; i++) g.run("G.bills.forEach(b=>{if(b.sp.id==0)b.att=1});tick(1)");
  assert.equal(g.run(`(G.bills.concat(G.done)).find(b=>b.id==${b}).st`), "law");
  const x = g.run("G.ct.pend.find(p=>p.src=='law')||G.ct.cs.find(c=>c.src=='law')"); assert.ok(x, "the enacted law is open to challenge"); assert.ok((x.refs || []).length >= 1 && x.refs[0][0] == "OH", "tied to the enacted law, not a hypothetical");
});
test("saves carry the executive branch and the courts; v7 saves migrate", () => {
  const g = fresh2(28); quiet(g); tickN(g, 6); const txt = g.run("saveText()"); assert.equal(JSON.parse(txt).v, 11);
  const h = fresh2(28); assert.equal(h.run(`loadText(${JSON.stringify(txt)})`), true);
  assert.deepEqual(h.run("ags('S').map(a=>a.head)"), g.run("ags('S').map(a=>a.head)")); assert.deepEqual(h.run("G.ct.sc.F"), g.run("G.ct.sc.F")); assert.equal(h.run("G.ex.ord.length"), g.run("G.ex.ord.length"));
  tickN(g, 6); tickN(h, 6); assert.equal(h.run("G.ex.ord.length"), g.run("G.ex.ord.length"), "the loaded game continues identically"); assert.equal(h.run("G.ct.cs.length"), g.run("G.ct.cs.length"));
  const o = JSON.parse(txt); o.v = 7; delete o.G.ex; delete o.G.ct; const k = fresh2(29); assert.equal(k.run(`loadText(${JSON.stringify(JSON.stringify(o))})`), true);
  assert.equal(k.run("ags('F').length"), 7); assert.equal(k.run("sitting('F').length"), 9);
});
test("player-facing screens render for governors, presidents and legislators without broken text", () => {
  const g = fresh2(30); g.run("lbills=function(){};scandal=function(){}"); tickN(g, 8);
  const view = t => { g.run(`tab='${t}';render()`); return g.els.app.innerHTML; };
  for (const t of ["Office", "Executive", "Courts"]) assert.ok(!/undefined|NaN|\[object/.test(view(t)), t);
  asExec(g, "pres"); tickN(g, 6);
  for (const t of ["Office", "Executive", "Courts"]) { const h = view(t); assert.ok(!/undefined|NaN|\[object/.test(h), t); }
  assert.match(view("Office"), /Oval Office/); assert.match(view("Executive"), /Your cabinet/); assert.match(view("Courts"), /Supreme Court/);
  g.run("G.off=1;setExec('gov',{nm:G.me.nm,p:G.me.p,ideo:0,int:.5,id:0,P:1},'x')"); assert.match(view("Office"), /Governor’s Mansion/);
});

// ---------------- Playtest follow-up: a normal career must be able to build real allies
test("enacting your own bill makes friends of the members who carried it (real lawOf path)", () => {
  const g = fresh(21, "PA", "D");
  g.run("G.cap=9;DR=null");
  g.run(`TXT="Title: Test Act\\nSpend $100 million on education. Raise sales tax by 0.2 points.";ICH="SH";an();intro()`);
  const ok = g.run("G.bills.filter(x=>x.sp.id==0).length");
  const r = g.run(`(()=>{const b=G.bills.find(x=>x.sp.id==0);if(!b)return null;const M=members('SH').filter(m=>!m.P&&m.p==G.me.p).slice(0,5);
   b.rcl={ch:"SH",y:M.map(m=>m.id),n:[]};b.fin=b.fin||b.p;const before=M.map(m=>relOf(m));lawOf(b,0);return{before,after:M.map(m=>relOf(m))}})()`);
  assert.ok(r, "player bill exists (fileBill ok=" + ok + ")");
  r.after.forEach((x, i) => assert.ok(x >= r.before[i] + 2.5, "supporter " + i + " warmed from " + r.before[i] + " to " + x));
  assert.equal(g.run("G.me.acc.length"), 1, "the law is recorded as an accomplishment");
});

test("Capitol buzz stays varied: at most two vote-trading lines, the rest collapse into a count", () => {
  const g = fresh(21, "PA", "D");
  const r = g.run(`(()=>{G.buzz=[];for(let i=0;i<8;i++)G.buzz.push({q:G.n.q,k:'deal',t:'deal '+i,ids:[]});G.buzz.push({q:G.n.q,k:'feud',t:'feud',ids:[]});const m=buzzMix();return{deals:m.shown.filter(b=>b.k=='deal').length,feud:m.shown.filter(b=>b.k=='feud').length,more:m.more}})()`);
  assert.deepEqual(r, { deals: 2, feud: 1, more: 6 });
});

test("you cannot run downward: a member of Congress is not offered the State Senate or House ballot", () => {
  const g = fresh(21, "PA", "D");
  const opts = () => g.run("runOpts(2028).map(o=>o[0])");
  assert.ok(opts().includes("ss") && opts().includes("ush"), "a state representative may aim at either: " + opts());
  g.run("G.off=4;G.me.ch='USH'");
  assert.ok(!opts().includes("ss") && !opts().includes("ush"), "a U.S. representative: " + opts());
  assert.ok(g.run("runOpts(2028).map(o=>o[0])").includes("pres"), "but may still aim at the presidency");
});
