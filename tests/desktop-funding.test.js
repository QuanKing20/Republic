"use strict";
const test=require("node:test"), assert=require("node:assert/strict");
const {runtime,ROOT}=require("./lib/desktop-runtime.js");
function fresh(){
 const run=runtime(ROOT);
 run('render=()=>{};startFresh();newGame({st:"OH",pt:"D",sd:5,nm:"QA",start:"office",age:45,se:"comp"});G.intro=0;MN.on=0;G.inbox=[];G.n.q=5;G.cash=1;G.cap=1');
 return run;
}
test("only unspent slots count, and fractional cash cannot hide a shortfall",()=>{
 const g=fresh();
 assert.equal(g("electionPrep().available"),g("1+slotMax()"));
 assert.match(g("dkFunding()"),/below target/);
 assert.equal(g("G.n.q=6;electionPrep().available"),1);
 assert.equal(g("G.cap=0;electionPrep().available"),0);
 assert.match(g("dkFunding()"),/disabled/);
 assert.equal(g("G.cash=143.8;electionPrep().slots"),1);
 assert.equal(g("G.cash=144;dkFunding()"),"");
});
test("fundraising preview matches the action before and during a campaign",()=>{
 const g=fresh();
 g('G.off=2;G.run="seat";G.n.q=3;G.camp=null');
 assert.equal(g("electionPrep().per"),g('fundAmt("seat",.5)'));
 g("ensureCamp()");
 assert.equal(g("contestOffice(G.camp)"),"pres");
 assert.equal(g("electionPrep().per"),g('fundAmt("pres",.5)'));
});
test("each desk layout has one forecast, repeated forecasts preserve saves and random state",()=>{
 const g=fresh(), saved=g("saveText()"), seed=g("R");
 for(const v of [1,2,3])assert.equal(g('dkRoot('+v+').split(\'class="dk-funding"\').length'),2);
 assert.equal(g("R"),seed);
 assert.equal(g("saveText()===__qaData",saved),true);
 assert.equal(g('G.me.nr={yr:2028};dkFunding()'),"");
 assert.equal(g('delete G.me.nr;G.camp={dead:1};dkFunding()'),"");
});
test("desk ranks urgent messages first and preserves the original order on ties",()=>{
 const g=fresh();
 const order=g(`(()=>{
  for(const [t,pri] of [["First",1],["Second",1],["Urgent",5]])post("con",{t,pri,dl:1});
  const w=officeWork(), byId=new Map(w.inbox.map(i=>["i"+i.id,i.t]));
  return dkQueue(w).filter(x=>byId.has(x.k)).map(x=>byId.get(x.k)).join("|");
 })()`);
 assert.equal(order,"Urgent|First|Second");
});
