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
test("A closed ballot is still dated, but never recommended as a new filing",()=>{
 const run=game("OH","citizen");
 run("G.n.q=6");
 assert.equal(run("filingOpen()"),false);
 assert.equal(run("cpElectionPlan().first.y"),2030);
 assert.match(run("cpRoadH()"),/U.S. House, 2028: Filing closed/);
 assert.doesNotMatch(run('detailH("seat",NEXTY())'),/balDrive/);
 assert.match(run("cpCareerH()"),/Election Day · Q4 2030/);
 run('G.camp={yr:2028,k:"ush",ph:"gen",nom:{D:G.me}}');
 assert.equal(run("cpElectionPlan().first.y"),2028);
 run('G.camp.out="primary"');
 assert.match(run("cpRoadH()"),/U.S. House, 2028: Lost primary/);
 assert.equal(run("cpElectionPlan().first.y"),2030);
});
test("Replacing executive staff restores the team before adding slots",()=>{
 for(const office of [1,2]){
  const run=game("OH");
  run("G.off="+office+";officeStaffing();letGo()");
  const slots=run('slotMax()');
  assert.match(run('dkHireForecast()'),/unchanged/);
  assert.equal(run('hire();slotMax()'),slots);
 }
});
test("Addressing a breach costs the rest of a meeting and never rewrites the deal",()=>{
 for(const integrity of [.8,.3]){
  const run=game("OH");
  run(`globalThis.M=members('SH').find(x=>!x.P);
    M.int=${integrity};M.rv=false;M.mem=[];M.rel=0;
    globalThis.B=mkB("Test Act",parse("Raise the minimum wage by $2.",h0()).P,G.me,h0(),G.bid++);
    fileBill(B,"SH",false);
    mkDeal({k:"trade",by:"me",mid:M.id,bill:B.id,t:"support <school aid>"});
    globalThis.qaDeal=G.dl.at(-1);closeDeal(qaDeal,false,"voted against");
    talk(M.id,B.id)`);
  assert.match(run("convoH()"),/support &lt;school aid&gt;/);
  assert.ok(run('G.cv.opts.some(o=>o.id==="repair")'));
  const rep=run("JSON.stringify(G.rep)"),before=run("M.rel"),rng=run("R");
  run('cvAct("repair");cvAct("repair")');
  assert.equal(run("M.rel"),before+(integrity>.7?1:3));
  assert.equal(run("R"),rng);
  assert.equal(run("G.cv.opts.length"),0);
  assert.equal(run("qaDeal.st"),"broken");
  assert.equal(run("JSON.stringify(G.rep)"),rep);
  assert.match(run("proH(M)"),/Acknowledged/);
  const snapshot=run("saveText()");
  assert.ok(run("loadText(__qaData)",snapshot));
  assert.equal(run("G.dl.find(x=>x.id===qaDeal.id).ackQ"),run("G.n.q"));
  assert.equal(run("G.n.q+=8;recentBreach(who(M.id))==null"),true);
 }
});
test("Backing out of a counteroffer preserves every offer after saving mid-meeting",()=>{
 const run=game("OH");
 run(`(()=>{
  const b=mkB("Education Act",parse("Increase education spending by 10%.",h0()).P,G.me,h0(),G.bid++);
  fileBill(b,"SH",false);
  const d=mkDeal({k:"trade",by:"me",mid:25,bill:b.id,t:"support school aid"});
  closeDeal(d,false,"voted against");talk(25,b.id);
 })()`);
 const choices=run("JSON.stringify(G.cv.opts)");
 assert.match(choices,/counter/);assert.match(choices,/repair/);
 run('cvAct("counter")');
 assert.equal(run("G.cv.opts[0].id"),"back");
 assert.ok(run("loadText(__qaData)",run("saveText()")));
 run('cvAct("back")');
 assert.equal(run("JSON.stringify(G.cv.opts)"),choices);
 run('cvAct("repair")');
 assert.equal(run("G.cv.opts.length"),0);
});
