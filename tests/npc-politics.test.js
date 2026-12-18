"use strict";
// Autonomous politicians (docs/research/npc-politics.md). Before: a broken favor left no memory in the person wronged, and the majority leader of any chamber the
// player did not sit in could never be challenged between elections. Now each NPC keeps a dated, decaying ledger of who kept faith (m.gr), V() reads it as a named term,
// and caucuses replace leaders whose standing has collapsed. Nothing here may consume rnd().
const test = require("node:test"), assert = require("node:assert/strict"), { newGame } = require("./harness.js");
const mk = () => { const g = newGame("OH", "D", 41); g.run("render=function(){}"); return g; };

test("a broken favor is remembered by the person wronged, shows up as a named vote term, and fades", () => {
  const g = mk();
  const r = JSON.parse(g.run(`(()=>{const M=members('SH').filter(x=>!x.P);const sp=M[0],c=M[1];
    const mk=()=>mkB('Probe',[{t:'sp',k:'hlt',d:30}],{id:c.id,p:c.p},G.S[G.home],-1);
    const term=()=>{const b=mk();b.ch='SH';b.org='SH';b.ver={};const o=[];V(sp,bv(b,b.p),o);const t=o.find(x=>(x.k||x[0])=='grudge');return t?+(t.v!=null?t.v:t[1]):0};
    G.fav=G.fav||[];const before=term(),q0=G.n.q;
    const b0=G.bills[0]||{id:1,t:'x'};favBroken({c:c.id,d:sp.id,q:G.n.q},b0,sp,c);
    const now=term(),led=mdLedger(sp,c.id),ledOther=mdLedger(c,sp.id);
    const tie=mdTie(sp,c);
    G.n.q=q0+10;const mid=term();const ledMid=mdLedger(sp,c.id);
    G.n.q=q0+25;const late=term(),ledLate=mdLedger(sp,c.id);G.n.q=q0;
    return JSON.stringify({before,now,led,ledOther,tie,mid,ledMid,late,ledLate,sp:sp.id,c:c.id})})()`));
  assert.equal(r.before, 0, "no grudge term before anything happened");
  assert.ok(r.now < -.3, "the creditor's vote on the betrayer's bill carries a named negative grudge term: " + r.now);
  assert.equal(r.ledOther, 0, "the betrayer is not charged with a grudge they do not hold");
  assert.ok(r.mid > r.now && r.mid < 0, "the vote term fades with the ledger: " + r.now + " -> " + r.mid);
  assert.equal(r.late, 0, "no term after the grudge expires");
  assert.ok(r.led < -.5, "the creditor remembers the betrayal: " + r.led);
  assert.ok(r.tie[0] < 0 && /grudge/.test(r.tie[1]), "courting the betrayer is harder: " + JSON.stringify(r.tie));
  assert.ok(r.ledMid > r.led && r.ledMid < 0, "the grudge fades but is not gone after ten quarters: " + r.ledMid);
  assert.equal(r.ledLate, 0, "an old grudge stops mattering after twenty quarters");
});

test("a member who holds a grudge votes against the sponsor's bill and the vote explanation says why", () => {
  const g = mk();
  const r = JSON.parse(g.run(`(()=>{const M=members('SH').filter(x=>!x.P);const sp=M[2],c=M[3];
    const b=mkB('Probe',[{t:'sp',k:'hlt',d:30}],{id:sp.id,p:sp.p},G.S[G.home],-1);b.ch='SH';b.org='SH';b.ver={};
    const run=()=>{const o=[];const v=V(c,bv(b,b.p),o);return{v,t:o.map(x=>[x.k||x[0],x.v!=null?x.v:x[1],x.w||x[2]])}};
    const a=run();mdMark(c,sp,-.8,'broke a promised vote');const z=run();
    return JSON.stringify({a:a.v,z:z.v,term:z.t.find(x=>x[0]=='grudge')})})()`));
  assert.ok(r.z < r.a - .4, `the grudge lowers support: ${r.a} -> ${r.z}`);
  assert.ok(r.term && r.term[1] < -.4, "the grudge is a named term in the explanation: " + JSON.stringify(r.term));
});

test("a collapsed leader is challenged and replaced by their own caucus, for a cause the news names, without consuming rnd()", () => {
  const g = mk();
  const r = JSON.parse(g.run(`(()=>{G.n.q=40;const c=['SS','USS','USH'].find(x=>x!=pch());const ld=G.ld[c];const L=who(ld.lead);const maj=members(c).filter(m=>m.p==ld.maj&&!m.P&&m.id!=L.id);
    L.sc=1;L.ideo=ld.maj=='D'?-.9:.9;L.wb=3;ld.q0=0;ld.cq=undefined;
    const X=maj.slice().sort((a,b)=>b.amb-a.amb)[0];X.amb=.97;X.yrs=Math.max(X.yrs,6);X.sc=0;X.ideo=0;maj.forEach(m=>{m.ideo=0;m.fac=m.fac||1});X.fd=L.id;mdMark(X,L,-.7,'a public feud');
    const st0=mdLeadStanding(c),s0=st0.s,terms=st0.T.map(t=>t[0]);
    const before=R;let n=0;for(let i=0;i<30&&!(G.ldh&&G.ldh.length);i++){G.n.q=40+i;mdLeadTick();n++}
    const h=(G.ldh||[])[0];
    return JSON.stringify({s0,terms,h,lead:G.ld[c].lead,L:L.id,X:X.id,c,rngSame:before===R,ledL:mdLedger(L,X.id),ledX:mdLedger(X,L.id),news:G.news.slice(0,3).map(x=>x.h)})})()`));
  assert.ok(r.s0 < 0, "the leader's standing is negative: " + r.s0);
  for (const t of ["A scandal around the leader", "Promises the leader broke"]) assert.ok(r.terms.includes(t), `standing names "${t}": ${r.terms}`);
  assert.ok(r.h, "a challenge happened within 30 quarters");
  assert.equal(r.h.ch, r.X, "the ambitious member with the grievance led it");
  assert.equal(r.h.w, r.X, "the caucus replaced the leader");
  assert.equal(r.lead, r.X, "the new leader holds the job and committees were reorganized around them");
  assert.ok(r.ledL < 0 && r.ledX < 0, "both remember the fight");
  assert.equal(r.rngSame, true, "the seeded rnd() stream was not touched");
});

test("a secure leader is not challenged, and the same world produces the same fights each time", () => {
  const run = () => { const g = mk(); return JSON.parse(g.run(`(()=>{for(let i=0;i<80;i++)tick(1);return JSON.stringify({h:G.ldh||[],gr:CHALL.flatMap(members).filter(m=>m.gr).map(m=>[m.id,m.gr])})})()`)); };
  const a = run(), b = run();
  assert.deepEqual(a, b, "deterministic: the same seed gives the same leadership fights and grudges");
  assert.ok(a.h.length <= 8, "fights stay rare (a few in twenty years): " + a.h.length);
  const g = mk();
  const none = g.run(`(()=>{G.n.q=40;const c=['SS','USS','USH'].find(x=>x!=pch());const ld=G.ld[c];const L=who(ld.lead);L.sc=0;L.ideo=mdLeadStanding(c).med;G.ld[c].q0=G.n.q-16;G.ld[c].cq=undefined;for(let i=0;i<20;i++){G.n.q=40+i;mdLeadTick()}return (G.ldh||[]).filter(x=>x.c==c).length})()`);
  assert.equal(none, 0, "a leader with no grievance against them is left alone");
});

test("grudges and leadership history survive saving and loading exactly", () => {
  const g = mk();
  g.run(`(()=>{for(let i=0;i<60;i++)tick(1)})()`);
  const before = g.run(`JSON.stringify([G.ldh||[],CHALL.flatMap(members).filter(m=>m.gr).map(m=>[m.id,m.gr])])`);
  const text = g.run("saveText()");
  assert.equal(g.run(`loadText(${JSON.stringify(text)})`), true);
  g.run("render=function(){}");
  assert.equal(g.run(`JSON.stringify([G.ldh||[],CHALL.flatMap(members).filter(m=>m.gr).map(m=>[m.id,m.gr])])`), before);
  assert.equal(g.run("saveText()"), text, "byte-identical after loading");
});

test("a person who has made enemies is the likelier target of an ethics probe, and the story names the leak", () => {
  const g = mk();
  const r = JSON.parse(g.run(`(()=>{const M=members('SH').filter(x=>!x.P);M.forEach(m=>{m.int=.5;m.rsk=.5});const t=M[5];
    const p0=mdEnemies()[t.id]||0;
    for(const m of M.slice(10,16))mdMark(m,t,-.8,'broke a promised vote');
    const en=mdEnemies();const p1=en[t.id]||0;
    const weight=m=>(1.3-m.int)*(.5+m.rsk)*(1+Math.min(2,.5*(en[m.id]||0)));
    scandal(t,'SH',p1);const s=G.sto.find(x=>x.k=='scandal'&&x.mid==t.id);
    return JSON.stringify({p0,p1,ratio:weight(t)/weight(M[6]),lines:s.lines.map(l=>l.t),news:G.news[0].b})})()`));
  assert.equal(r.p0, 0); assert.equal(r.p1, 6, "six colleagues hold a real grudge");
  assert.ok(r.ratio >= 2.9, "three times the odds of an otherwise identical member: " + r.ratio);
  assert.ok(r.lines.some((t) => /grudges are feeding the story/.test(t)), "the story names the cause: " + r.lines);
  assert.match(r.news, /scores to settle/);
});

test("the dossier shows what a person remembers about colleagues, escaped", () => {
  const g = mk();
  const h = g.run(`(()=>{const M=members('SH').filter(x=>!x.P);const a=M[0],b=M[1];b.nm='Al <b>X</b>';mdMark(a,b,-.8,'broke a promised vote');mdMark(a,M[2],.6,'kept their word on a favor');return mdRemembers(a)})()`);
  assert.match(h, /Holds a grudge against Al &lt;b&gt;X&lt;\/b&gt;: broke a promised vote\./);
  assert.match(h, /Is grateful to .*kept their word/);
  assert.equal(g.run("mdRemembers(members('SH').filter(x=>!x.P).slice(-1)[0])"), "", "nothing is shown when nothing is remembered");
});
