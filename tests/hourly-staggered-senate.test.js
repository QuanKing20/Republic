"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {runtime,ROOT}=require("./lib/desktop-runtime.js");
function start(st,pt,sd){
 const run=runtime(ROOT);
 run("render=()=>{};startFresh();newGame(__qaData);MN.on=0;G.intro=0;G.run='seat';G.camp=null",{st,pt,sd,nm:"Senate ballot QA",start:"citizen",age:45});
 assert.equal(run("G.off"),-1);return run;
}
function stagger(run){
 return run(`(()=>{
  const M=G.sen.filter(m=>!m.P).sort((a,b)=>Math.abs(a.dl-G.me.dl)-Math.abs(b.dl-G.me.dl));
  if(M.length<2)throw Error("Need two Senate districts");
  M.forEach(m=>m.calClass=0);M[0].calClass=1;
  return {nearest:M[0].id,eligible:M[1].id};
 })()`);
}
function observe(run,yr){
 return JSON.parse(run(`JSON.stringify((()=>{
  const y=__qaData,before=saveText(),m=raceSeat("ss",y);
  const result={id:m.id,inc:incOf("ss",y).id,on:seatUpC(G.home,"SS",y,m),available:!!avail("ss",y).ok,rng:R};
  result.pure=saveText()===before;return result;
 })())`,yr));
}
for(const [st,pt,sd] of [["OH","D",42],["ND","R",43]]){
 test(st+" "+pt+" State Senate declaration selects the advertised eligible class, including reload",()=>{
  const run=start(st,pt,sd),ids=stagger(run);
  const first=observe(run,2028);
  assert.equal(first.id,ids.eligible);
  assert.equal(first.inc,first.id);
  assert.equal(first.on,true);
  assert.equal(first.available,true);
  assert.equal(first.pure,true);
  const later=observe(run,2030);
  assert.equal(later.id,ids.nearest);
  assert.equal(later.available,true);
  const odd=observe(run,2027);
  assert.equal(odd.id,ids.nearest);
  assert.equal(odd.available,false);
  assert.equal(odd.pure,true);
  assert.equal(run("loadText(saveText())"),true);
  assert.deepEqual(observe(run,2028),first);
  const result=run('(()=>{const C=buildContest("ss",2028);return {id:C.seat.id,dl:C.dl,expected:C.seat.dl}})()');
  assert.equal(result.id,first.id);
  assert.equal(result.dl,result.expected);
 });
}
test("nonstaggered and legacy calendars keep nearest-district behavior",()=>{
 const nh=start("NH","D",44),n=stagger(nh);
 assert.equal(observe(nh,2028).id,n.nearest);
 assert.equal(observe(nh,2028).available,true);
 const al=start("AL","R",45),a=stagger(al);
 assert.equal(observe(al,2028).id,a.nearest);
 assert.equal(observe(al,2028).available,false);
 assert.equal(observe(al,2030).available,true);
 const oh=start("OH","D",46),o=stagger(oh);
 oh("delete G.cal");
 assert.equal(observe(oh,2028).id,o.nearest);
 assert.equal(observe(oh,2028).available,true);
});
