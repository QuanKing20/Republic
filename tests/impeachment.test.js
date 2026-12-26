// A player President or governor with a record of ethics failures can be impeached by the lower chamber and tried by the upper; conviction needs two thirds and removes them.
const test = require("node:test"), assert = require("node:assert");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
const mk = (role, seed) => { const g = load(); g.run(`newGame({st:"OH",pt:"D",sd:${seed},nm:"QA",start:"office",age:50});G.intro=0;MN.on=0`);
  g.run("lbills=function(){};scandal=function(){};G.bills=[];render=function(){}");
  g.run(`(()=>{const w={nm:G.me.nm,p:G.me.p,ideo:G.me.ideo,int:G.me.int,id:0,P:1};setExec('${role}',w,"defeated");G.off=${role == "gov" ? 1 : 2}})()`); g.run(`tick(1);xNomAll('${role == "gov" ? "S" : "F"}');ltEnsure();G.cap=4`); return g; };
const taint = (g, w) => g.run(`G.pub=G.pub||[];for(let i=0;i<4;i++)G.pub.unshift({q:G.n.q,k:'ethics',w:${w},t:'test'})`);
const run = (g, n) => { for (let i = 0; i < n && !g.run("G.ex.imp"); i++) g.run("G.n.q++;exImpeachTick()"); return g.run("G.ex.imp"); };
test("a clean record is never impeached", () => {
  const g = mk("pres", 24); for (let i = 0; i < 40; i++) g.run("G.n.q++;exImpeachTick()"); assert.ok(!g.run("G.ex.imp")); assert.equal(g.run("ethicsStanding()"), 0);
});
test("a record of ethics failures leads to an impeachment vote in some worlds, and the lower chamber can decline", () => {
  let trial = 0, declined = 0;
  for (let seed = 24; seed < 40; seed++) { const g = mk("pres", seed); taint(g, -3); const I = run(g, 12); if (!I) continue; if (I.st == "trial") { trial++; assert.ok(g.run("openI().some(i=>i.sub=='imp')")); assert.ok(g.run("G.news.some(n=>/impeaches/.test(JSON.stringify(n)))")); } else declined++; }
  assert.ok(trial >= 1, "impeached somewhere: " + trial); assert.ok(trial + declined >= 4, "the vote happens often with a bad record: " + (trial + declined));
});
test("conviction needs two thirds: a bare majority acquits", () => {
  const g = mk("pres", 24); taint(g, -3); g.run("impVote=function(l,ch,s,d,conv){return conv?{y:60,n:40,ok:false}:{y:230,n:200,ok:true}}"); const I = run(g, 40); assert.ok(I && I.st == "trial");
  g.run("G.n.q+=1;exImpeachTick()"); assert.equal(g.run("G.off"), 2); assert.ok(g.run("G.prs.P")); assert.ok(g.run("G.news.some(n=>/acquitted/.test(JSON.stringify(n)))"));
});
test("a conviction removes the President and the Vice President takes over", () => {
  const g = mk("pres", 24); taint(g, -3); const vp = g.run("vpOf().id"); g.run("impVote=function(l,ch,s,d,conv){return conv?{y:70,n:30,ok:true}:{y:230,n:200,ok:true}}"); const I = run(g, 40); assert.ok(I);
  g.run("G.n.q+=1;exImpeachTick()"); assert.equal(g.run("G.off"), -1); assert.ok(!g.run("G.prs.P")); assert.equal(g.run("G.prs.id"), vp);
  assert.ok(g.run("openI().some(i=>i.sub=='imx')")); assert.ok(g.run("G.news.some(n=>/convicted and removed/.test(JSON.stringify(n)))"));
});
test("a governor is tried by the state chambers and succeeded by the lieutenant governor", () => {
  const g = mk("gov", 24); taint(g, -3); const lt = g.run("G.lt"); assert.deepEqual(JSON.parse(g.run("JSON.stringify(impCh('S'))")), ["SH", "SS"]);
  g.run("impVote=function(l,ch,s,d,conv){return conv?{y:30,n:10,ok:true}:{y:60,n:40,ok:true}}"); const I = run(g, 40); assert.ok(I);
  g.run("G.n.q+=1;exImpeachTick()"); assert.equal(g.run("G.off"), -1); assert.ok(!g.run("G.gov.P")); assert.equal(g.run("G.gov.id"), lt);
});
test("a public defense costs a slot and lowers the case against you", () => {
  const g = mk("pres", 24); taint(g, -3); g.run("impVote=function(l,ch,s,d,conv){return{y:60,n:40,ok:true,d}}"); const I = run(g, 40); assert.ok(I && I.d === 0);
  const it = g.run("openI().find(i=>i.sub=='imp')"), cap = g.run("G.cap"); g.run(`inboxAct(${it.id},'defend')`); assert.equal(g.run("G.cap"), cap - 1); assert.equal(g.run("G.ex.imp.d"), 1);
});
test("real votes: a defense lowers the conviction count for the same trial", () => {
  const g = mk("pres", 24); const a = JSON.parse(g.run("JSON.stringify(impVote('F','USS',12,0,true))")), b = JSON.parse(g.run("JSON.stringify(impVote('F','USS',12,1,true))")); assert.ok(b.y <= a.y); assert.ok(a.y + a.n === b.y + b.n);
});
test("Nebraska's single chamber impeaches and tries the case itself", () => {
  const g = load(); g.run(`newGame({st:"NE",pt:"D",sd:24,nm:"QA",start:"office",age:50});G.intro=0;MN.on=0;lbills=function(){};scandal=function(){};G.bills=[];render=function(){}`);
  assert.deepEqual(JSON.parse(g.run("JSON.stringify(impCh('S'))")), ["SH", "SH"]);
  g.run(`setExec('gov',{nm:'QA',p:'D',ideo:0,int:50,id:0,P:1},"defeated");G.off=1;tick(1);xNomAll('S');ltEnsure();G.cap=4`);
  taint(g, -3); g.run("impVote=function(l,ch,s,d,conv){return conv?{y:30,n:10,ok:true}:{y:30,n:10,ok:true}}"); const I = run(g, 40); assert.ok(I && I.st == "trial");
  g.run("G.n.q+=1;exImpeachTick()"); assert.equal(g.run("G.off"), -1);
});
test("after removal the old office's pending decisions are closed and the removal notice is open", () => {
  const g = mk("pres", 24); taint(g, -3); g.run("impVote=function(l,ch,s,d,conv){return conv?{y:70,n:30,ok:true}:{y:230,n:200,ok:true}}"); run(g, 40);
  g.run("G.n.q+=1;exImpeachTick()"); const open = JSON.parse(g.run("JSON.stringify(openI().filter(i=>i.k=='exec').map(i=>i.sub))"));
  assert.deepEqual(open, ["imx"]);
});
test("removal shows a big-moment card with the real vote and successor", () => {
  const g = mk("pres", 24); taint(g, -3); g.run("impVote=function(l,ch,s,d,conv){return conv?{y:70,n:30,ok:true}:{y:230,n:200,ok:true}}"); run(g, 40);
  g.run("G.n.q+=1;exImpeachTick()"); const m = JSON.parse(g.run("JSON.stringify(G.mm[0])")); assert.ok(/^removed\d/.test(m.k)); const t = JSON.stringify(m.lines);
  assert.ok(t.includes("70 to convict, 30 to acquit")); assert.ok(t.includes(g.run("G.prs.nm"))); assert.ok(g.run("momentH()").includes('You were removed from office'));
});
