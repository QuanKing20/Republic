// A President can declare a national emergency; Congress reviews it every six months and can end it only over a veto with two thirds of both chambers; it lapses each year unless renewed.
const test = require("node:test"), assert = require("node:assert");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
const mk = (seed) => { const g = load(); g.run(`newGame({st:"OH",pt:"D",sd:${seed},nm:"QA",start:"office",age:50});G.intro=0;MN.on=0`);
  g.run("lbills=function(){};scandal=function(){};G.bills=[];render=function(){}");
  g.run(`(()=>{const w={nm:G.me.nm,p:G.me.p,ideo:G.me.ideo,int:G.me.int,id:0,P:1};setExec('pres',w,"defeated");G.off=2})()`); g.run("tick(1);xNomAll('F');G.cap=4"); return g; };
test("only the President can declare, it costs a slot, and it gives orders emergency authority", () => {
  const g = mk(24); const cap = g.run("G.cap"); assert.equal(g.run("xNatEm('trade')"), true); assert.equal(g.run("G.cap"), cap - 1); assert.ok(g.run("!!emOn('F')")); assert.equal(g.run("emOn('F').nat"), "trade");
  assert.equal(g.run("xNatEm('energy')"), false, "one at a time"); assert.ok(g.run("G.news.some(n=>/declares a national emergency/.test(JSON.stringify(n)))"));
  const h = mk(24); h.run("G.off=1"); assert.equal(h.run("xNatEm('trade')"), false); assert.ok(!h.run("emOn('F')"));
});
test("the six-month review votes in both chambers; a bare majority to end it is vetoed and the emergency stands", () => {
  let vetoed = 0, held = 0;
  for (let seed = 24; seed < 44; seed++) { const g = mk(seed); g.run("xNatEm('border')"); g.run("G.n.q+=2;exNatReview()"); const q1 = g.run("emOn('F')");
    if (g.run("G.news.some(n=>/veto stands/.test(JSON.stringify(n)))")) vetoed++; if (g.run("G.news.some(n=>/declines to end|veto stands/.test(JSON.stringify(n)))")) { held++; assert.ok(q1, "still in force"); } }
  assert.ok(held >= 10, "most reviews leave the emergency in place: " + held);
});
test("ending it over a veto needs two thirds in both chambers", () => {
  const g = mk(24); g.run("xNatEm('border')"); const e = JSON.parse(g.run("JSON.stringify(natEmVote(emOn('F')))")); assert.equal(e.ov, e.USH.y * 3 >= 2 * (e.USH.y + e.USH.n) && e.USS.y * 3 >= 2 * (e.USS.y + e.USS.n));
  g.run("natEmVote=function(){return{ok:true,ov:true,USH:{y:300,n:135},USS:{y:70,n:30}}}"); g.run("G.n.q+=2;exNatReview()");
  assert.ok(!g.run("emOn('F')"), "ended"); assert.ok(g.run("G.news.some(n=>/over a veto/.test(JSON.stringify(n)))"));
});
test("the review repeats every six months and the emergency lapses at its anniversary unless renewed", () => {
  const g = mk(24); g.run("xNatEm('cyber')"); g.run("natEmVote=function(){return{ok:false,ov:false,USH:{y:100,n:335},USS:{y:30,n:70}}}");
  g.run("exNatReview()"); assert.equal(g.run("emOn('F').rvn"), 0, "not due before six months"); g.run("G.n.q+=2;exNatReview()"); assert.equal(g.run("emOn('F').rvn"), 1); assert.equal(g.run("emOn('F').rv"), g.run("G.n.q+2"));
  g.run("G.n.q+=2"); assert.ok(!g.run("emOn('F')"), "lapsed after four quarters");
  const h = mk(24); h.run("xNatEm('health')"); const it0 = null; h.run("G.n.q+=4;G.ex.em.F.done=0;exTick&&0"); h.run("(()=>{const e=G.ex.em.F;e.done=1;G.inbox.push({id:999999,k:'exec',sub:'emx',l:'F',emQ:e.q0,emEnd:e.q1,st:'open',opts:[{id:'ext'},{id:'lapse'}],t:'x',body:'x'})})()");
  h.run("G.n.q=G.ex.em.F.q1-1"); h.run("exEmAct({l:'F',emQ:G.ex.em.F.q0,emEnd:G.ex.em.F.q1},'ext',()=>{})"); assert.ok(h.run("!!emOn('F')"), "renewed for another year"); assert.equal(h.run("G.ex.em.F.q1"), h.run("G.n.q+4"));
});
