"use strict";
// When the Supreme Court reverses an appeals ruling, the reversed ruling is no longer binding precedent.
// The precedent list kept both entries, and the reversed one still counted at half weight in later cases.
const test = require("node:test"), assert = require("node:assert/strict");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
const mk = (st, pt, sd) => {
  const g = load();
  g.run(`newGame(${JSON.stringify({ st, pt, sd, nm: "QA", start: "office", age: 50 })});G.intro=0;MN.on=0;`);
  g.run(`lbills=function(){};scandal=function(){};G.bills=[];render=function(){};G.off=0;`);
  return g;
};
for (const [st, pt, sd] of [["OH", "D", 24], ["TX", "R", 31]]) {
  test(`${st}: a legacy in-progress appeal without a case ID is replaced on reversal`, () => {
    const g = mk(st, pt, sd);
    g.run(`const c=ctOpen({lv:'S',src:'law',t:'Test Act',refs:[],P:[{t:'mw',d:1,o:1}],pl:'state',claim:'commerce'},null);G.__cid=c.id;`);
    const claim = g.run("G.ct.cs.find(c=>c.id===G.__cid).claim");
    // Force a clean reversal: the appeals panel strikes the measure, the full bench upholds it.
    g.run(`ctRule=function(c,tier,bar){const pv=c.provs[0],J=tier===2?sitting('S'):tier===1?[0,1,2]:[c.judge],hit=tier===1,y=hit?J.length:0,n=J.length-y;
      return {J,vt:[{pv,v:J.map(j=>({j,s:hit?1:-1,T:[]})),y,n,inv:hit}]};};
      (()=>{const c=G.ct.cs.find(c=>c.id===G.__cid);c.st='appeal';c.sal=1;c.due=G.n.q;ctAdv(c);})()`);
    assert.match(g.run("G.pub.map(e=>e.k).join(',')+G.news.length"), /.*/);
    const mid = JSON.parse(g.run(`JSON.stringify(G.ct.pr.filter(p=>p.claim===${JSON.stringify(claim)}&&p.lv==='S').map(p=>({dir:p.dir,tier:p.tier})))`));
    assert.deepEqual(mid, [{ dir: "struck", tier: 1 }], st + ": the appeals ruling is recorded before the Supreme Court rules");
    const midN = g.run(`ctPrecN(${JSON.stringify(claim)},'S')`);
    assert.ok(midN > 0, st + ": the appeals ruling starts as a struck precedent: " + midN);
    // Simulate a save made before the case-ID field was introduced; preserve a separate older ruling with the same title.
    g.run(`(()=>{const c=G.ct.cs.find(c=>c.id===G.__cid),p=G.ct.pr.find(p=>p.cid===c.id);delete p.cid;G.ct.pr.push({...p,q:p.q-8});G.n.q=c.due;ctAdv(c);})()`);
    assert.equal(g.run("G.ct.cs.find(c=>c.id===G.__cid).st"), "closed", st + ": the Supreme Court ruling closed the case");
    const after = JSON.parse(g.run(`JSON.stringify(G.ct.pr.filter(p=>p.claim===${JSON.stringify(claim)}&&p.lv==='S').map(p=>({dir:p.dir,tier:p.tier})))`));
    assert.deepEqual(after, [{ dir: "struck", tier: 1 }, { dir: "upheld", tier: 2 }], st + ": only the Supreme Court's ruling remains precedent");
    const afterN = g.run(`ctPrecN(${JSON.stringify(claim)},'S')`);
    assert.ok(afterN < -.5 && afterN > -.7, st + ": a reversed appeals ruling no longer counts at half weight: " + afterN);
    const card = g.run(`precH('S')`);
    assert.ok(/1 struck/.test(card) && /1 upheld/.test(card), st + ": the Precedent card counts only standing rulings");
  });
}
