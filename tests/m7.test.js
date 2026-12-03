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
  g.run("setRun('ush')"); const a = g.run("(()=>{const C=G.camp;return{id:C.id,hid:JSON.stringify(C.hid),d:C.hop.D.map(c=>c.id),r:C.hop.R.map(c=>c.id),hist:C.hist.length}})()");
  g.run("G.cash=500;G.cap=4;adBuy('rec',1)"); const ad1 = g.run("cs(G.camp,G.me).ad"); assert.ok(ad1 > 0);
  g.run("setRun('ush')"); assert.equal(g.run("G.camp.id"), a.id); assert.equal(g.run("cs(G.camp,G.me).ad"), ad1, "ad stock survives re-selecting the same race");
  g.run("setRun('seat')"); assert.notEqual(g.run("G.camp.id"), a.id); g.run("setRun('ush')");
  const b = g.run("(()=>{const C=G.camp;return{id:C.id,hid:JSON.stringify(C.hid),d:C.hop.D.map(c=>c.id),r:C.hop.R.map(c=>c.id)}})()");
  assert.equal(b.id, a.id); assert.equal(b.hid, a.hid); assert.deepEqual(b.d, a.d); assert.deepEqual(b.r, a.r);
  assert.equal(g.run("cs(G.camp,G.me).ad"), ad1, "the campaign's progress is restored, not rerolled");
});
test("once you hold a party's nomination you cannot switch races to reroll rivals", () => {
  const g = fresh(7); earn(g); tickN(g, 1); g.run("setRun('ush')");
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
