"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {runtime,ROOT}=require("./lib/desktop-runtime");
function game(st,start="office"){
 const run=runtime(ROOT);
 run("render=()=>{};startFresh();newGame(__qaData);MN.on=0;G.intro=0;G.camp=null;G.cash=1e6",{st,pt:"D",sd:42,nm:"Road QA",start,age:45,se:"comp"});
 return run;
}
test("Office follows the incumbent Senate seat, even with staggered elections",()=>{
 const run=game("OH");
 run('G.off=5;G.USS.find(m=>m.st===G.home).P=1');
 const year=run('Array.from({length:10},(_,i)=>NEXTY()+i).find(y=>avail("seat",y).ok)');
 const before=run("saveText()"),rng=run("R");
 assert.ok(year);
 assert.ok(run("cpCareerH()").includes("Election Day · Q4 "+year));
 assert.equal(run("saveText()"),before);assert.equal(run("R"),rng);
});
test("Term limits and quarter boundaries are visible on the career route",()=>{
 const run=game("VA");
 run("G.n.q=8;G.off=1;G.me.tm=G.me.gn=1");
 assert.match(run("cpCareerH()"),/Term limit/);
 assert.equal(run("cpWait(2029)"),"3 quarters away");
 assert.equal(run("G.n.q=10;cpWait(2029)"),"Next quarter");
 assert.equal(run("G.n.q=11;cpWait(2029)"),"This quarter");
});
test("Projected payroll follows the reserve cap and actual staff departures",()=>{
 const run=game("OH");
 for(const cash of [0,2,100]){
  run("G.off=0;G.stf=1;G.bud="+cash);
  const projection=run("dkPayroll(2)");
  assert.equal(run("dkHireForecast().includes('would leave')"),projection<0);
  run("G.stf=2;budgetTick()");
  assert.equal(run("G.stf"),projection<0?1:2);
  if(projection>=0)assert.equal(run("G.bud"),projection);
 }
});
