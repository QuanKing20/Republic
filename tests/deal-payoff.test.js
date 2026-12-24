"use strict";
// Deals that can pay off: a member's trade request, a group's pledge request and the player's own trade offer must not
// be built on a bill whose committee chair will never hear it, because the promise could then never be tested.
const test = require("node:test"), assert = require("node:assert/strict");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
function game() {
  const g = load();
  g.run('newGame({st:"OH",pt:"D",sd:21,nm:"Deal QA",start:"office",age:40});G.intro=0;MN.on=0');
  for (let i = 0; i < 6; i++) g.run("tick()");
  return g;
}
const J = (g, code) => JSON.parse(g.run(`JSON.stringify(${code})`));
// one sponsored bill of another member in the player's chamber, alone on the docket
const SETUP = `(()=>{const c=pch();const sp=members(c).find(m=>!m.P&&m.id);
 const b=G.bills.find(x=>x.ch==c&&x.sp.id>0&&x.st=="committee")||null;
 if(!b)return null;b.sp={...b.sp,id:sp.id};G.bills=[b];G.inbox=[];G.dl=[];return {id:b.id,sp:sp.id,c}})()`;

test("a bill the chair has refused to hear is bottled; one already heard or on the calendar is not", () => {
  const g = game(); const s = J(g, SETUP); assert.ok(s, "the seeded game has a committee bill");
  const r = J(g, `(()=>{const b=G.bills[0];b.hs=2;const a=bottled(b);b.hn=1;const h=bottled(b);b.hn=0;b.hs=2;b.st="calendar";return {a,h,cal:bottled(b)}})()`);
  assert.deepEqual(r, { a: true, h: false, cal: false });
});

test("members do not ask the player to back a bottled bill, but do ask about a bill that can move", () => {
  const g = game(); assert.ok(J(g, SETUP));
  const run = `(()=>{let n=0;for(let i=0;i<60;i++){G.inbox=[];G.off=0;genAsk();n+=G.inbox.filter(x=>x.k=="ask"&&x.sub=="trade").length}return n})()`;
  g.run("G.bills[0].hs=3");
  assert.equal(J(g, run), 0, "a bill stuck in committee produces no vote request");
  g.run("G.bills[0].hs=0;G.bills[0].hn=1");
  assert.ok(J(g, run) > 0, "the same bill, once heard, does produce requests (control)");
});

test("tradeFor offers only a partner bill that can reach a vote, preferring the calendar", () => {
  const g = game(); const s = J(g, SETUP); assert.ok(s);
  const r = J(g, `(()=>{const m=who(${s.sp});const b=G.bills[0];b.hs=3;const stuck=tradeFor(m);const msg=tradeStuck(m);
   b.hs=0;b.hn=1;const open=tradeFor(m)&&tradeFor(m).id;
   const c=JSON.parse(JSON.stringify(b));c.id=b.id+500;c.st="calendar";c.sched=0;G.bills.push(c);const best=tradeFor(m).id;
   return {stuck,msg,open,best,cid:c.id,bid:b.id}})()`);
  assert.equal(r.stuck, undefined, "a bottled bill is not tradeable");
  assert.equal(r.msg, true, "the conversation can say why");
  assert.equal(r.open, r.bid);
  assert.equal(r.best, r.cid, "the bill on the calendar is chosen over one still in committee");
});

test("groups do not ask for a pledge on a bottled bill", () => {
  const g = game(); assert.ok(J(g, SETUP));
  const run = `(()=>{let n=0;for(let i=0;i<80;i++){G.inbox=[];genGrp();n+=G.inbox.filter(x=>x.k=="grp").length}return n})()`;
  const open = J(g, run.replace("genGrp()", "G.bills[0].hn=1;genGrp()"));
  assert.ok(open > 0, "control: the same bill, once heard, draws pledge requests");
  g.run("G.bills[0].hn=0;G.bills[0].hs=3");
  assert.equal(J(g, run), 0);
});
