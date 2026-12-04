// Executive levers in the vote model: trust in the Governor shapes votes on the administration's requests, and a veto threat moves the executive's own party.
const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");
const gov = (seed = 71) => { const g = newGame("OH", "D", seed); g.run("render=function(){};lbills=function(){};scandal=function(){};G.bills=[];G.off=1;syncSeat();G.cap=9;G.dl=[]"); return g; };
const mkb = (g, req) => g.run(`(()=>{const lead=members('SH').find(m=>!m.P&&m.p==G.me.p);const b=mkB('Test Act',[{t:'sp',k:'inf',d:1}],{id:lead.id,p:lead.p},h0(),G.bid++);fileBill(b,'SH',${req});return b.id})()`);
test("on an administration request, trust in the Governor changes a member's vote", () => {
  const g = gov(); const id = mkb(g, true);
  const r = JSON.parse(g.run(`(()=>{const b=G.bills.find(x=>x.id==${id}),m=members('SH').find(x=>!x.P&&x.p==G.me.p&&x.id!=b.sp.id);const bb=bv(b,b.p);m.rel=-50;const lo=V(m,bb);m.rel=50;const hi=V(m,bb);const parts=[];m.rel=-50;V(m,bb,parts);return JSON.stringify({lo,hi,t:parts.filter(p=>p[0]=='executive').map(p=>p[2])})})()`));
  assert.ok(r.hi - r.lo > .3, "difference " + (r.hi - r.lo)); assert.match(r.t.join(), /poor standing with the Governor/);
});
test("an ordinary bill gets no executive term", () => {
  const g = gov(72); const id = mkb(g, false);
  assert.equal(g.run(`(()=>{const b=G.bills.find(x=>x.id==${id}),m=members('SH').find(x=>!x.P);const parts=[];V(m,bv(b,b.p),parts);return parts.some(p=>p[0]=='executive')})()`), false);
});
test("a veto threat lowers the support of the Governor's own party, not the opposition's, and costs a slot", () => {
  const g = gov(73); const id = mkb(g, false); const cap = g.run("G.cap");
  const before = JSON.parse(g.run(`(()=>{const b=G.bills.find(x=>x.id==${id}),bb=bv(b,b.p);return JSON.stringify(members('SH').filter(m=>!m.P).map(m=>[m.id,m.p,V(m,bb)]))})()`));
  g.run(`vetoWarn(${id})`); assert.equal(g.run("G.cap"), cap - 1);
  const after = JSON.parse(g.run(`(()=>{const b=G.bills.find(x=>x.id==${id}),bb=bv(b,b.p);return JSON.stringify(members('SH').filter(m=>!m.P).map(m=>[m.id,m.p,V(m,bb)]))})()`));
  const me = g.run("G.me.p"); let down = 0;
  after.forEach((a, i) => { if (a[1] == me) { if (a[2] < before[i][2] - .1) down++; assert.ok(a[2] <= before[i][2]); } else assert.ok(Math.abs(a[2] - before[i][2]) < 1e-9, "the other party is unmoved"); });
  assert.ok(down > 3, "own-party members moved: " + down);
  g.run(`vetoWarn(${id})`); assert.equal(g.run("G.cap"), cap - 1, "a second threat costs nothing and does nothing");
});
test("signing after a threat is remembered as backing down", () => {
  const g = gov(74); const id = mkb(g, false);
  g.run(`vetoWarn(${id})`); g.run(`(()=>{const b=G.bills.find(x=>x.id==${id});b.st='exec';b.fin=b.p;G.act['x'+b.id]=1;execStep(b)})()`);
  assert.ok(g.run("G.pub.some(p=>/after threatening a veto/.test(p.t))"));
});
test("only the right office can threaten, and only on another member's live bill", () => {
  const g = gov(75); const own = mkb(g, true), other = mkb(g, false);
  g.run(`vetoWarn(${own})`); assert.equal(g.run(`G.bills.find(b=>b.id==${own}).vt||0`), 0, "not on your own request");
  g.run("G.off=0;syncSeat()"); g.run(`vetoWarn(${other})`); assert.equal(g.run(`G.bills.find(b=>b.id==${other}).vt||0`), 0, "a legislator cannot veto");
});
