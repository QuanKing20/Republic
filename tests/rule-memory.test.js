// Shelving or approving a department's proposed rule leaves a lasting mark: the author remembers it and the lobbying groups move.
const test = require("node:test"), assert = require("node:assert");
const { previewLoader } = require("../tools/qa/play/preview-load");
function ruleGame(seed, st, pt) {
  const g = previewLoader()(); g.run(`newGame({st:"${st}",pt:"${pt}",sd:${seed},nm:"QA",start:"office",age:50});G.intro=0;MN.on=0;scandal=function(){};render=function(){}`);
  g.run(`setExec('gov',{nm:G.me.nm,p:'${pt}',ideo:0,int:50,id:0,P:1},"defeated");G.off=1;tick(1);xNomAll('S')`);
  for (let i = 0; i < 30; i++) { if (g.run("!!openI().find(i=>i.sub=='rule')")) return g; g.run(`(()=>{for(const it of openI()){const x=it.opts||[];if(x.length&&it.sub!='rule')try{inboxAct(it.id,x[0].id)}catch(e){}}G.mm=[];G.cap=4})()`); g.run("tick(1)"); }
  throw new Error("no rule item");
}
const probe = (g, o) => JSON.parse(g.run(`(()=>{const it=openI().find(i=>i.sub=='rule'),h=who(it.mid),m0=(h.mem||[]).length,r0=relOf(h),g0=Object.values(G.grp).reduce((a,x)=>a+x.rel,0);inboxAct(it.id,'${o}');return JSON.stringify({dm:(h.mem||[]).length-m0,dr:relOf(h)-r0,dg:Object.values(G.grp).reduce((a,x)=>a+x.rel,0)-g0,res:openI().some(i=>i.id==it.id)})})()`));
test("shelving a rule is remembered by its author and by the groups that wanted it", () => {
  const g = ruleGame(811, "OH", "D"), r = probe(g, "shelve"); assert.equal(r.dm, 1); assert.ok(r.dr < 0, "author's regard falls: " + r.dr); assert.ok(r.dg < 0, "groups that gained lose standing: " + r.dg);
});
test("approving a rule is remembered kindly", () => {
  const g = ruleGame(811, "OH", "D"), r = probe(g, "fin"); assert.equal(r.dm, 1); assert.ok(r.dr > 0);
});
test("a softer rule earns less than the full rule", () => {
  const a = probe(ruleGame(813, "NY", "D"), "fin"), b = probe(ruleGame(813, "NY", "D"), "soft"); assert.ok(b.dr > 0 && b.dr <= a.dr);
});
test("an unanswered rule costs the author less than a shelved one", () => {
  const a = probe(ruleGame(814, "CA", "D"), "shelve"), b = probe(ruleGame(814, "CA", "D"), "auto"); assert.ok(b.dr < 0 && b.dr > a.dr);
});
const leave = (grudge) => { const g = ruleGame(811, "OH", "D"); return g.run(`(()=>{const it=openI().find(i=>i.sub=='rule'),h=who(it.mid),a=agOf(exLv(),it.ag);${grudge ? "for(let i=0;i<6;i++)remember(h,'slight',-4,'test slight',0);" : ""}a.mor=40;agStep=function(){};for(let q=0;q<40;q++){G.n.q++;exStale();exTick()}return JSON.stringify(G.news.map(n=>n.h+' '+n.b))})()`); };
test("a department head who feels ignored may resign, saying so", () => { assert.ok(/no longer feels heard/.test(leave(true))); });
test("without a grievance, middling morale gives no such resignation", () => { assert.ok(!/no longer feels heard/.test(leave(false))); });
