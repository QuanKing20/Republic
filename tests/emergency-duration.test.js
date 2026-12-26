// A governor's emergency lasts a state-specific span (at most half a year), not a year; extensions add one quarter.
const test = require("node:test"), assert = require("node:assert");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
const mk = (st, seed) => { const g = load(); g.run(`newGame({st:"${st}",pt:"D",sd:${seed},nm:"QA",start:"office",age:50});G.intro=0;MN.on=0`);
  g.run("lbills=function(){};scandal=function(){};G.bills=[];render=function(){}");
  g.run(`(()=>{const w={nm:G.me.nm,p:G.me.p,ideo:G.me.ideo,int:G.me.int,id:0,P:1};setExec('gov',w,"defeated");G.off=1})()`); g.run("tick(1);xNomAll('S')"); return g; };
const declare = g => { g.run(`G.S.${g.run("G.home")}.sh=4;exDisaster(G.home,'Flood',4)`); const it = g.run("openI().find(i=>i.sub=='dis')"); g.run(`inboxAct(${it.id},'decl')`); };
test("an emergency declaration lasts two quarters by default and one in Virginia, West Virginia and North Carolina", () => {
  for (const [st, n] of [["OH", 2], ["VA", 1], ["WV", 1], ["NC", 1]]) { const g = mk(st, 24); const q0 = g.run("G.n.q"); declare(g); assert.equal(g.run("G.ex.em.S.q1") - q0, n, st); }
});
test("every state whose statute ends an emergency within about two months gets one quarter; states with no sourced limit get the default", () => {
  const g = load(); g.run(`newGame({st:"OH",pt:"D",sd:1,nm:"QA",start:"office",age:50});G.intro=0;MN.on=0`);
  for (const st of ["AK", "KS", "KY", "MI", "MN", "MT", "NC", "SC", "UT", "WA", "WI"]) assert.equal(g.run(`emDur("${st}")`), 1, st);
  for (const st of ["TX", "CA", "NY", "FL", "ME", "GA"]) assert.equal(g.run(`emDur("${st}")`), 2, st);
});
test("the prompt and the news say how long it lasts", () => {
  const g = mk("VA", 24); g.run("G.S.VA.sh=4;exDisaster('VA','Flood',4)"); assert.match(g.run("openI().find(i=>i.sub=='dis').why"), /for one quarter; the legislature must act/);
  const h = mk("OH", 24); h.run("G.S.OH.sh=4;exDisaster('OH','Flood',4)"); assert.match(h.run("openI().find(i=>i.sub=='dis').why"), /for two quarters; the legislature must act/);
});
test("powers lapse when the span ends and a legislature extension adds one quarter", () => {
  const g = mk("OH", 24); declare(g); assert.ok(g.run("!!emOn('S')"));
  g.run("tick(1)"); assert.ok(g.run("!!emOn('S')"), "still in force after one quarter");
  g.run("tick(1)"); assert.ok(!g.run("emOn('S')"), "ended after two quarters (no year-long powers)");
});
test("a friendly legislature extends by exactly one more quarter", () => {
  const g = mk("OH", 24); declare(g); g.run("G.ld[lowerOf('S')].maj=chief('S').p");
  for (let i = 0; i < 3 && !g.run("openI().find(i=>i.sub=='emx')"); i++) g.run("tick(1)");
  const it = g.run("openI().find(i=>i.sub=='emx')"); assert.ok(it, "the expiry decision arrives"); const q = g.run("G.n.q"); g.run(`inboxAct(${it.id},'ext')`);
  assert.equal(g.run("G.ex.em.S.q1"), q + 1); assert.ok(g.run("!!emOn('S')"));
});
