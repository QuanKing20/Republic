"use strict";
const {runtime,ROOT}=require("./lib/desktop-runtime.js");
const test=require("node:test"),assert=require("node:assert/strict");
function game(){
 const run=runtime(ROOT);
 run('render=()=>{};startFresh();newGame(__qaData);MN.on=0;G.intro=0',{st:"OH",pt:"D",sd:861271,nm:"Audit",age:40,start:"office",ix:-40,se:"comp"});
 return run;
}
test("The road and filing rules both stop a fifth Ohio House term",()=>{
 const r=game();
 r('G.me.hy={0:0}');
 assert.deepEqual(Array.from(r('cpElectionPlan().rows.find(x=>x.k==="seat").capped.slice(0,7)')),[false,false,false,false,false,false,true]);
 for(const q of [24,26,28,29,30]){
  r('G.n.q=__qaData;G.me.hy[0]=G.n.q/4',q);
  assert.equal(r('eligPerm("seat")&&legal("seat").perm&&cpElectionPlan().rows.find(x=>x.k==="seat").lim'),true);
  assert.match(r('eligP("seat")'),/8 years/);
 }
 r('G.off=-1;G.me.hy[0]=7.75');
 assert.equal(r('eligPerm("seat")'),true);
 assert.equal(r('eligPerm("ss")'),false);
});
test("A former House member can defend a different chamber without inheriting its cap",()=>{
 for(const off of [3,4]){
  const r=game();
  r('G.off=__qaData;G.me.hy={0:7.75,[G.off]:1};syncSeat();G.run="seat";G.camp=null;G.cash=1000',off);
  assert.equal(r('setRun("seat")'),"");
  assert.equal(r('G.camp?.k'),"seat");
  if(off===3){r("G.me.hy[3]=7.75");assert.match(r('eligP("seat")'),/senators/)}
 }
});
test("A legacy active campaign cannot silently win past the cap on election eve",()=>{
 const r=game();
 r('G.run="seat";ensureCamp();G.n.q=30;G.me.hy={0:7.5};G.yrs=7.5;G.camp.yr=2034;G.camp.fl=1;G.run="seat";tick(true)');
 assert.equal(r("G.off"),-1);
 assert.equal(r('G.news.some(x=>x.h==="Your term limit was reached")'),true);
});
test("Rounded demand ties, zero change and equal state ranks describe what players see",()=>{
 const r=game(),before=r('saveText()');
 assert.match(r('hiringRange([[1.004,"A"],[.999,"B"]])'),/level at 1.00/);
 assert.match(r('hiringRange([[1.2,"A"],[1.2,"B"],[.91,"C"]])'),/2 sectors tied/);
 assert.match(r('cpNationH()'),/All states tied/);
 assert.match(r('cpJusticeH()'),/Unchanged/);
 assert.doesNotMatch(r('ecState()'),/Hiring fastest/);
 assert.equal(r('saveText()'),before);
});
test("Justice compares the full opening map before the first advance without initializing live states",()=>{
 const r=game();
 r("jxInit(G.S[G.home])");
 const before=r("saveText()"),rng=r("R"),html=r("j109Cmp()");
 assert.equal(r("justiceStates().length"),50);
 assert.match(html,/Alabama vs. Ohio/);
 assert.match(html,/value="TX"/);
 assert.match(r("jStandH(G.S[G.home],G.S[G.home].jx)"),/All states tied/);
 assert.equal(r("saveText()"),before);
 assert.equal(r("R"),rng);
});
test("A stored barred race refuses outreach before the first tick, leaving slots, RNG and saves untouched",()=>{
 for(const q of [26,30]){
  const r=game();
  r('G.run="seat";ensureCamp();G.n.q=__qaData;G.me.hy={0:G.n.q/4};G.yrs=G.n.q/4;G.camp.yr=2034;G.camp.fl=G.n.q===30?1:0',q);
  const before=r("saveText()"),rng=r("R"),slots=r("G.cap");
  assert.equal(r('!!inRace(G.camp)'),false);
  assert.equal(r('cpElectionPlan().rows.find(x=>x.k==="seat").active'),false);
  assert.doesNotMatch(r('cpRoadH(true)'),/2034: In the race/);
  r("outreach()");
  assert.equal(r("G.cap"),slots);assert.equal(r("R"),rng);assert.equal(r("saveText()"),before);
 }
});
