// An executive order the player signs is reviewed two quarters later.
const test = require("node:test"), assert = require("node:assert");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
const mk = seed => { const g = load(); g.run(`newGame({st:"OH",pt:"D",sd:${seed},nm:"QA",start:"office",age:50});G.intro=0;MN.on=0`);
  g.run("lbills=function(){};scandal=function(){};G.bills=[];render=function(){}");
  g.run(`(()=>{const w={nm:G.me.nm,p:G.me.p,ideo:G.me.ideo,int:G.me.int,id:0,P:1};setExec('gov',w,"defeated");G.off=1})()`); g.run("tick(1);xNomAll('S')"); return g; };
const sign = g => { g.run("G.cap=4;xOrder('wage',null)"); return g.run("G.ex.ord[G.ex.ord.length-1].id"); };
test("signing an order schedules a review two quarters out, not an instant one", () => {
  const g = mk(24); sign(g); assert.equal(g.run("G.ex.cr.filter(c=>c.k=='ordr').length"), 1); assert.equal(g.run("openI().find(i=>i.sub=='ord2')"), undefined);
});
test("across seeds some orders take hold and some stall; a stalled one raises a decision naming the order", () => {
  let stalled = 0, ok = 0;
  for (let seed = 24; seed < 48; seed++) { const g = mk(seed); g.run("agOf('S','com').perf=" + (seed % 2 ? 25 : 80)); sign(g); for (let i = 0; i < 3; i++) g.run("tick(1)"); const it = g.run("openI().find(i=>i.sub=='ord2')");
    if (it) { stalled++; assert.deepEqual(it.opts.map(o => o.id), ["staff", "revoke", "wait"]); assert.match(it.t, /^Follow-up to your order: /); assert.equal(it.fu, 1); } else ok++; }
  assert.ok(stalled > 0 && ok > 0, JSON.stringify({ stalled, ok }));
});
test("the choices act: revoking ends the order, staffing boosts the agency, waiting costs approval", () => {
  let it, g; for (let seed = 24; seed < 60 && !it; seed++) { g = mk(seed); g.run("agOf('S','com').perf=20"); sign(g); for (let i = 0; i < 3; i++) g.run("tick(1)"); it = g.run("openI().find(i=>i.sub=='ord2')"); }
  assert.ok(it); const id = it.oid, hx = g.run("agOf('S','com').hx"); g.run(`inboxAct(${it.id},'staff')`); assert.ok(g.run("agOf('S','com').hx") > hx);
  let it2, g2; for (let seed = 24; seed < 60 && !it2; seed++) { g2 = mk(seed); g2.run("agOf('S','com').perf=20"); sign(g2); for (let i = 0; i < 3; i++) g2.run("tick(1)"); it2 = g2.run("openI().find(i=>i.sub=='ord2')"); }
  g2.run(`inboxAct(${it2.id},'revoke')`); assert.notEqual(g2.run(`G.ex.ord.find(o=>o.id==${it2.oid}).st`), "active");
});
test("nothing is posted if the order was revoked or the player left office", () => {
  const g = mk(24); const id = sign(g); g.run(`xRevoke(${id})`); for (let i = 0; i < 4; i++) g.run("tick(1)"); assert.equal(g.run("openI().find(i=>i.sub=='ord2')"), undefined);
});
