"use strict";
// The player is told when a chair refuses a hearing on their own bill: who, why, how long the bill has, and how to act.
const test = require("node:test"), assert = require("node:assert/strict");
const { previewLoader } = require("../tools/qa/play/preview-load");
const load = previewLoader();
function setup() {
  const g = load();
  g.run('newGame({st:"OH",pt:"D",sd:21,nm:"Deal QA",start:"office",age:40});G.intro=0;MN.on=0');
  for (let i = 0; i < 6; i++) g.run("tick()");
  return g;
}
const J = (g, code) => JSON.parse(g.run(`JSON.stringify(${code})`));
const PREP = `const b=G.bills.find(x=>x.st=="committee"||x.st=="calendar");const c=b.ch;b.sp={id:0,p:G.me.p};b.req=0;b.st="committee";b.age=0;b.hs=0;b.hd=0;b.hn=0;b.pass={};b.org=c;b.fast=0;
  const C=cmte(c,b.cm),chair=who(C.chair);G.inbox=[];`;
test("a chair who refuses a hearing on the player's bill produces one inbox item that names the chair, the objection and a way to act", () => {
  const g = setup();
  const r = J(g, `(()=>{${PREP}chair.p=chair.p==G.me.p?(G.me.p=="D"?"R":"D"):chair.p;chair.ideo=b.i>0?-3:3;
    if(chairOK(chair,b,0))return {skip:1};
    stepCommittee(b);const it=G.inbox.filter(i=>i.k=="chair");stepCommittee(b);const again=G.inbox.filter(i=>i.k=="chair").length;
    return {n:it.length,mid:it[0]&&it[0].mid==chair.id,body:it[0]&&it[0].body,opts:it[0]&&it[0].opts.map(o=>o.id),hs:b.hs,again,nm:chair.nm}})()`);
  assert.ok(!r.skip, "the test scenario makes the chair refuse");
  assert.equal(r.n, 1);
  assert.equal(r.mid, true);
  assert.ok(r.body.includes(r.nm) && /declined to hold a hearing/.test(r.body) && /Their objection/.test(r.body) && /more quarters/.test(r.body));
  assert.deepEqual(r.opts, ["talk", "ok"]);
  assert.equal(r.again, 1, "a second refusal does not post a second item");
});
test("a chair who agrees to hear the bill posts no refusal notice", () => {
  const g = setup();
  const r = J(g, `(()=>{${PREP}chair.p=G.me.p;chair.ideo=b.i;if(!chairOK(chair,b,0))return -1;stepCommittee(b);return G.inbox.filter(i=>i.k=="chair").length})()`);
  assert.equal(r, 0, "a friendly chair gives no refusal notice (control)");
});
test("the inbox action 'Meet the chair' opens the conversation with that chair about the bill", () => {
  const g = setup();
  const r = J(g, `(()=>{${PREP}const it=chairNote(b,chair,C);G.met={};G.cap=9;inboxAct(it.id,"talk");return {cv:G.cv&&G.cv.mid==chair.id&&G.cv.bid==b.id,st:G.inbox.find(i=>i.id==it.id).st}})()`);
  assert.equal(r.cv, true);
  assert.equal(r.st, "done");
});
test("a chair who has not scheduled a bill for lack of momentum tells the player once, with a way to act", () => {
  const g = setup();
  const r = J(g, `(()=>{${PREP}chair.p=G.me.p;chair.ideo=b.i;chair.rel=0;b.att=0;b.pq=null;b.pressed=0;
    stepCommittee(b);const it=G.inbox.filter(i=>i.k=="chair");stepCommittee(b);
    return {n:it.length,ix:b.ix,body:it[0]&&it[0].body,opts:it[0]&&it[0].opts.map(o=>o.id),again:G.inbox.filter(i=>i.k=="chair").length}})()`);
  assert.equal(r.ix >= 1, true, "scenario reached the no-momentum branch");
  assert.equal(r.n, 1);
  assert.ok(/has not scheduled/.test(r.body) && /dies in \d+ quarters? when the (legislative session|Congress) ends/.test(r.body));
  assert.deepEqual(r.opts, ["talk", "ok"]);
  assert.equal(r.again, 1);
});
