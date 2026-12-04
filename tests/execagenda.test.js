// A governor's platform is judged by what the administration actually did: requests sent to the legislature and executive orders, not only bills the governor sponsors.
const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");
const gov = (seed = 41) => { const g = newGame("OH", "D", seed); g.run("render=function(){};lbills=function(){};scandal=function(){};G.bills=[];G.off=1;syncSeat();setExec('gov',G.me);G.cap=9;G.plat=['edu']"); return g; };
test("an executive order on a platform issue shows as 'By order', not 'Not started', and counts as an attempt", () => {
  const g = gov(); assert.equal(g.run("agendaOf('edu').t"), "Not started");
  g.run("xOrder('surge','edu')");
  assert.equal(g.run("agendaOf('edu').t"), "By order");
  assert.match(g.run("agendaOf('edu').d"), /lasts only until a court or a successor ends it/);
  assert.equal(g.run("promises()[0].st"), "tried");
});
test("a request sent to the legislature moves the platform item to 'In progress'", () => {
  const g = gov(42); g.run("TXT='Increase education spending by 10%';ICH='';an();G.fl=0;intro()");
  assert.ok(g.run("G.bills.some(b=>b.req)"), "the request was filed");
  assert.equal(g.run("agendaOf('edu').t"), "In progress");
});
test("a legislator's own bill on the issue is not credited to the governor's agenda", () => {
  const g = gov(43);
  g.run("(function(){const m=members('SH').find(x=>!x.P);const b=mkB('Schools',[{t:'sp',k:'edu',d:1}],{id:m.id,p:m.p},h0(),G.bid++);fileBill(b,'SH',false)})()");
  assert.equal(g.run("agendaOf('edu').t"), "Not started");
});
