// Federal disaster aid is paid from a dollar fund at a 75 percent federal share, and the federal ledger feels it.
const test = require("node:test"), assert = require("node:assert");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
const mk = seed => { const g = load(); g.run(`newGame({st:"OH",pt:"D",sd:${seed},nm:"QA",start:"office",age:50});G.intro=0;MN.on=0`);
  g.run("lbills=function(){};scandal=function(){};G.bills=[];render=function(){}");
  g.run(`(()=>{const w={nm:G.me.nm,p:G.me.p,ideo:G.me.ideo,int:G.me.int,id:0,P:1};setExec('pres',w,"defeated");G.off=2})()`); g.run("tick(1);xNomAll('F')"); return g; };
const request = g => { g.run("G.S.MA.sh=4;exDisaster('MA','Flood',4)"); return g.run("openI().find(i=>i.sub=='fda')"); };
test("the request states the fund, the cost and the federal share in dollars", () => {
  const g = mk(24); const it = request(g); assert.ok(it);
  assert.match(it.body, /Disaster Relief Fund has \$20\.3 billion left of its \$20\.3 billion annual appropriation/);
  assert.match(it.body, /75 percent federal share of roughly \$[\d.,]+ (million|billion) in eligible damage/);
  assert.doesNotMatch(it.body, /declarations? remain/, "no more count of declarations");
});
test("full aid costs 75 percent of the damage, partial half of that, and both charge the fund and the federal ledger", () => {
  const g = mk(24); const it = request(g); const loss = g.run(`drfLoss(G.ex.dis.find(d=>d.id==${it.did}))`), full = g.run(`drfCost(G.ex.dis.find(d=>d.id==${it.did}),1)`);
  assert.equal(full, Math.round(loss * .75)); assert.equal(g.run(`drfCost(G.ex.dis.find(d=>d.id==${it.did}),.5)`), Math.round(loss * .75 * .5));
  const bp0 = g.run("G.F.bp||0"); g.run(`inboxAct(${it.id},'full')`);
  assert.equal(g.run("G.ex.aid.sp"), full); assert.ok(g.run("G.F.bp||0") > bp0, "the cost reaches the federal ledger");
});
test("when the fund is exhausted Congress adds a supplemental and no department loses capacity", () => {
  const g = mk(24); const it = request(g); g.run("G.ex.aid.sp=20000"); const hx = g.run("ags('F').map(a=>a.hx).join()"); g.run(`inboxAct(${it.id},'full')`);
  assert.ok(g.run("G.news.some(n=>/disaster relief supplemental/.test(JSON.stringify(n)))")); assert.equal(g.run("ags('F').map(a=>a.hx).join()"), hx);
  assert.equal(g.run("G.ex.aid.sup"), 1);
});
test("the fund refills at the start of each fiscal year", () => {
  const g = mk(24); const it = request(g); g.run(`inboxAct(${it.id},'full')`); assert.ok(g.run("G.ex.aid.sp") > 0);
  for (let i = 0; i < 5 && g.run("G.ex.aid.sp") > 0; i++) g.run("tick(1)"); assert.equal(g.run("G.ex.aid.sp"), 0);
});
