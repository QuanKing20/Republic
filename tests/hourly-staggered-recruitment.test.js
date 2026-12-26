"use strict";
const test = require("node:test"), assert = require("node:assert/strict");
const { runtime, ROOT } = require("./lib/desktop-runtime.js");

function start(st, pt, sd) {
  const run = runtime(ROOT);
  run("render=()=>{};startFresh();newGame(__qaData);MN.on=0;G.intro=0;G.run='seat';G.camp=null",
    {st, pt, sd, nm:"Ballot QA", start:"citizen", age:45});
  assert.equal(run("G.off"), -1);
  return run;
}
// Use the actual seeded career's members. Set the previously highest-ranked
// member's class to the other cycle so this regression is independent of
// future changes in the seeded starting chamber composition.
function stagger(run) {
  return run(`(()=>{
    const me=G.me, M=G.leg.filter(m=>!m.P);
    const rank=m=>{const open=!willRun(m,"seat",2028,G.home),own=m.p===me.p;return open?(own?0:1):(own?2:3)};
    const best=M.slice().sort((a,b)=>rank(a)-rank(b)||Math.abs(a.dl-me.dl)-Math.abs(b.dl-me.dl)||a.id-b.id)[0];
    if(M.length<2)throw Error("Need both classes");
    for(const m of M)m.calClass=0;
    best.calClass=1;
    return best.id;
  })()`);
}
function observe(run, year) {
  return JSON.parse(run(`JSON.stringify((()=>{
    const q=__qaData, before=saveText(), m=recruitSeat(G.me,q);
    const out={id:m.id, inc:incOf("seat",q).id, on:seatUpC(G.home,"SH",q,m), available:!!avail("seat",q).ok, kind:kindFor(q), rng:R};
    out.pure=saveText()===before;
    return out;
  })())`, year));
}
for (const [pt, seed] of [["D",42],["R",43]]) {
  test("ND "+pt+" "+seed+": recruit an eligible district and preserve the choice through reload",()=>{
    const run=start("ND",pt,seed), offCycle=stagger(run);
    const result=observe(run,2028);
    assert.notEqual(result.id,offCycle);
    assert.equal(result.id,result.inc);
    assert.equal(result.on,true);
    assert.equal(result.available,true);
    assert.equal(result.kind,"seat");
    assert.equal(result.pure,true);
    const next=observe(run,2030);
    assert.equal(next.id,offCycle);
    assert.equal(next.available,true);
    const off=observe(run,2027);
    assert.equal(off.available,false);
    assert.equal(off.kind,"none");
    assert.equal(off.pure,true);
    assert.equal(run("loadText(saveText())"),true);
    assert.deepEqual(observe(run,2028),result);
    const built=run('buildContest("seat",2028).seat.id');
    assert.equal(built,result.id,"the declared contest uses the eligible district advertised by candidacy");
  });
}
test("legacy ND calendars retain the original recruitment ranking",()=>{
  const run=start("ND","D",42), preferred=stagger(run);
  run("delete G.cal");
  const r=observe(run,2028);
  assert.equal(r.id,preferred);
  assert.equal(r.available,true);
  assert.equal(r.pure,true);
});
test("a nonstaggered state retains the ranking; an off-cycle state still refuses filing",()=>{
  const oh=start("OH","D",42), preferred=stagger(oh);
  assert.equal(observe(oh,2028).id,preferred);
  assert.equal(observe(oh,2028).available,true);
  const al=start("AL","R",43);
  assert.equal(observe(al,2028).available,false);
  assert.equal(observe(al,2030).available,true);
});
