// The executive desk: promises to sign someone's bill are kept or broken by the player's decision, and the sponsor remembers it.
const test = require("node:test"), assert = require("node:assert");
const { newGame } = require("./harness.js");
const setup = (seed = 31) => {
  const g = newGame("OH", "D", seed); g.run("render=function(){};lbills=function(){};scandal=function(){};G.bills=[];G.off=1;syncSeat();G.cap=9;G.dl=[]");
  const spId = g.run("(members('SH').find(m=>!m.P&&m.p!=G.me.p)||members('SH').find(m=>!m.P)).id");
  // a legislator's own bill that has passed both chambers and awaits the governor
  g.run(`(function(){const m=who(${spId});const b=mkB('Rural Road Act',[{t:'sp',k:'inf',d:1}],{id:m.id,p:m.p},h0(),G.bid++);fileBill(b,'SH',false);b.st='exec';b.fin=b.p;b.ver.SH=b.p;b.rc.push({q:0,ch:'SH',kind:'passage',y:70,n:20,p:0,nv:10});b.rc.push({q:0,ch:'SS',kind:'passage',y:20,n:10,p:0,nv:0});G.bills.push(b)})()`);
  return { g, spId, bid: g.run("G.bills[0].id") };
};
test("signing a bill you promised to sign keeps your word and the sponsor remembers", () => {
  const { g, spId, bid } = setup();
  g.run(`mkDeal({k:'sign',by:'me',mid:${spId},bill:${bid},t:'sign Rural Road Act'})`);
  const before = g.run(`who(${spId}).rel`);
  g.run(`G.act['x${bid}']=1;execStep(G.bills.find(b=>b.id==${bid}))`);
  assert.equal(g.run(`G.dl.find(d=>d.k=='sign').st`), "kept");
  assert.ok(g.run(`who(${spId}).rel`) > before, "the sponsor thinks better of you");
  assert.ok(g.run(`(who(${spId}).mem||[]).some(x=>/you signed their Rural Road Act/.test(x.t))`));
});
test("vetoing it breaks the promise, and the sponsor remembers the betrayal", () => {
  const { g, spId, bid } = setup(32);
  g.run(`mkDeal({k:'sign',by:'me',mid:${spId},bill:${bid},t:'sign Rural Road Act'})`);
  const before = g.run(`who(${spId}).rel`);
  g.run(`G.act['x${bid}']=0;execStep(G.bills.find(b=>b.id==${bid}))`);
  assert.equal(g.run(`G.dl.find(d=>d.k=='sign').st`), "broken");
  assert.ok(g.run(`who(${spId}).rel`) < before - 8, "a broken promise costs far more than an ordinary veto");
  assert.equal(g.run("G.rep.b"), 1);
});
test("a plain veto with no promise still costs the sponsor's goodwill, less", () => {
  const { g, spId, bid } = setup(33);
  const before = g.run(`who(${spId}).rel`);
  g.run(`G.act['x${bid}']=0;execStep(G.bills.find(b=>b.id==${bid}))`);
  const d = before - g.run(`who(${spId}).rel`); assert.ok(d > 1 && d < 9, "lost " + d);
});
test("the desk panel shows the sponsor, the override margin and the promise", () => {
  const { g, spId, bid } = setup(34);
  g.run(`mkDeal({k:'sign',by:'me',mid:${spId},bill:${bid},t:'sign Rural Road Act'})`);
  const h = g.run(`deskH(G.bills.find(b=>b.id==${bid}))`);
  assert.match(h, /On your desk/); assert.match(h, /Carried by /); assert.match(h, /you would sign it/);
  assert.match(h, /House: 70 Yea, 20 Nay/); assert.match(h, /override/);
});
test("in a conversation about the executive's own request, trading means promising to sign", () => {
  const { g, spId, bid } = setup(35);
  const rb = g.run(`(function(){const lead=who(${spId});const b=mkB('Budget Fix',[{t:'sp',k:'inf',d:1}],{id:lead.id,p:lead.p},h0(),G.bid++);fileBill(b,'SH',true);G.bills.push(b);return b.id})()`);
  g.run(`G.cv={mid:${spId},bid:${rb},lines:[],opts:[{id:'trade',l:'x'}],v:0,q:0}`);
  g.run("cvAct('trade')");
  const d = JSON.parse(g.run("JSON.stringify(G.dl.filter(d=>d.by=='me'))"));
  assert.equal(d.length, 1); assert.equal(d[0].k, "sign"); assert.equal(d[0].bill, bid); assert.match(d[0].t, /^sign /);
});
test("the Executive tab lists the legislative program: control, leaders, requests and bills awaiting a signature", () => {
  const { g, spId } = setup(36);
  g.run(`(function(){const lead=who(${spId});const b=mkB('Budget Fix',[{t:'sp',k:'inf',d:1}],{id:lead.id,p:lead.p},h0(),G.bid++);fileBill(b,'SH',true);G.bills.push(b)})()`);
  const h = g.run("progH('S')");
  assert.match(h, /Your legislative program/); assert.match(h, /Budget Fix/); assert.match(h, /Rural Road Act/); assert.match(h, /awaiting your signature/);
  assert.match(h, /controls it/); assert.match(h, /relationship (close|friendly|neutral|cool|hostile)/);
  assert.match(g.run("vX()"), /Your legislative program/);
  assert.equal(g.run("(()=>{G.off=-1;return progH('S')&&1})()"), 1); // renders without office too
});
test("player text in a bill title is escaped in the program", () => {
  const { g, spId } = setup(37);
  g.run(`(function(){const lead=who(${spId});const b=mkB('<img src=x>',[{t:'sp',k:'inf',d:1}],{id:lead.id,p:lead.p},h0(),G.bid++);fileBill(b,'SH',true);G.bills.push(b)})()`);
  const html = g.run("progH('S')");
  assert.ok(!/<img src=x>/.test(html), "the raw tag never reaches the page");
  assert.match(html, /&lt;img src=x&gt;/, "the title is shown, escaped (a page that drops the bill would pass the check above for the wrong reason)");
});
test("the desk panel reports the implementing department's capacity", () => {
  const { g, bid } = setup(38);
  g.run("agOf('S','inf').perf=40;agOf('S','inf').stf=70");
  const h = g.run(`deskH(G.bills.find(b=>b.id==${bid}))`);
  assert.match(h, /performance 40\/100, staffing 70%\. Expect slow, uneven implementation/);
  g.run("agOf('S','inf').perf=80");
  assert.match(g.run(`deskH(G.bills.find(b=>b.id==${bid}))`), /can carry it out/);
});
test("the President's legislative program lists both chambers of Congress and renders", () => {
  const g = newGame("OH", "D", 39); g.run("render=function(){};lbills=function(){};scandal=function(){};G.bills=[];G.off=2;syncSeat();setExec('pres',G.me)");
  const h = g.run("progH('F')");
  assert.match(h, /U\.S\. House/); assert.match(h, /U\.S\. Senate/); assert.match(h, /The President cannot introduce a bill/);
  assert.ok(g.run("vX()").length > 1000);
});
