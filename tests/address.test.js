// The annual address: a priority raises attention to the issue, and a year later the press checks whether the administration acted.
const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");
const gov = (seed = 81) => { const g = newGame("OH", "D", seed); g.run("render=function(){};lbills=function(){};scandal=function(){};G.bills=[];G.off=1;syncSeat();setExec('gov',G.me);G.cap=9;G.dl=[];G.plat=['edu']"); return g; };
const adr = (g) => { g.run("G.n.q=4;exAddress()"); return JSON.parse(g.run("JSON.stringify(G.inbox.filter(i=>i.sub=='adr'&&i.st=='open').map(i=>({id:i.id,opts:i.opts.map(o=>o.id)})))")); };
test("the address is offered once each January to an executive, with platform issues first", () => {
  const g = gov(); const a = adr(g); assert.equal(a.length, 1); assert.equal(a[0].opts[0], "k:edu"); assert.ok(a[0].opts.includes("none"));
  g.run("exAddress()"); assert.equal(g.run("G.inbox.filter(i=>i.sub=='adr').length"), 1, "not twice in the same quarter");
});
test("a legislator is never offered it", () => {
  const g = newGame("OH", "D", 82); g.run("render=function(){};G.n.q=4;exAddress()"); assert.equal(g.run("G.inbox.filter(i=>i.sub=='adr').length"), 0);
});
test("naming a priority raises public attention, costs a slot and is recorded", () => {
  const g = gov(83); const a = adr(g), s0 = g.run("G.sal.edu||0"), cap = g.run("G.cap");
  g.run(`inboxAct(${a[0].id},'k:edu')`);
  assert.ok(g.run("G.sal.edu") > s0 + 1, "attention rises"); assert.equal(g.run("G.cap"), cap - 1);
  assert.equal(g.run("G.ex.adr.k"), "edu"); assert.ok(g.run("G.news.some(n=>/priority of the year/.test(n.h||n.t||JSON.stringify(n)))"));
});
test("a year later, acting on the priority is credited and ignoring it is reported", () => {
  const g = gov(84); let a = adr(g); g.run(`inboxAct(${a[0].id},'k:edu')`);
  g.run("xOrder('surge','edu');G.n.q=8;exAddress()");
  assert.ok(g.run("G.pub.some(p=>p.k=='promise'&&p.w>0&&/acted on it/.test(p.t))"));
  const h = gov(85); a = adr(h); h.run(`inboxAct(${a[0].id},'k:edu')`); h.run("G.n.q=8;exAddress()");
  assert.ok(h.run("G.pub.some(p=>p.k=='promise'&&p.w<0&&/did nothing/.test(p.t))"));
  assert.equal(h.run("G.ex.adr"), null, "the pledge is cleared after the check");
});
