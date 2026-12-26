"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {runtime,ROOT}=require("./lib/desktop-runtime");
function fresh(st,seed,start="office"){
 const run=runtime(ROOT);
 run("render=()=>{};startFresh();newGame(__qaData);MN.on=0;G.intro=0;G.camp=null",{st,pt:"D",sd:seed,nm:"Held Poll QA",start,age:45,se:"comp"});
 return run;
}
const snapshot=run=>JSON.parse(run('JSON.stringify({k:pwRace().k,yr:pwRace().yr,rk:pwRace().rk,opp:pwRace().opp?.id??null})'));
function verify(run,key){
 const before=run("saveText()"),rng=run("R"),x=snapshot(run);
 assert.equal(x.k,key);
 assert.equal(x.yr,run("seatYr()"));
 assert.equal(x.opp,null,"another district's incumbent is not the player's opponent");
 assert.equal(run("saveText()"),before);
 assert.equal(run("R"),rng);
 assert.equal(run("loadText("+JSON.stringify(before)+")"),true);
 const loaded=run("saveText()"),loadedRng=run("R");
 assert.deepEqual(snapshot(run),x);
 assert.equal(run("saveText()"),loaded);
 assert.equal(run("R"),loadedRng);
}
for(const [ch,off,k] of [["SS",3,"ss"],["USH",4,"ush"],["USS",5,"uss"]]){
 test("Held "+ch+" poll follows the actual seat calendar and survives reload",()=>{
  const run=fresh("VA",42+off);
  // Place the seeded officeholder in the actual target chamber through the
  // runtime seat-placement functions. Do not rely on a fabricated class.
  run('G.off='+off+';seatSH();seatPlayer("'+ch+'",members("'+ch+'").find(m=>!m.P&&(!m.st||m.st===G.home)));refreshDist();G.camp=null');
  assert.equal(run("pch()"),ch);
  assert.ok(run('members("'+ch+'").some(m=>m.P)'));
  run('for(let q=0;q<40;q++){G.n.q=q;if(seatYr()>NEXTY())break}');
  assert.ok(run("seatYr()>NEXTY()"),"fixture includes an intervening election");
  verify(run,k);
 });
}
test("Citizen and State House poll semantics are preserved",()=>{
 const citizen=fresh("OH",71,"citizen");
 assert.equal(citizen("G.off"),-1);
 const before=citizen("saveText()"),rng=citizen("R");
 assert.equal(citizen('pwYear("seat")'),citizen('(()=>{let y=NEXTY();for(;y<NEXTY()+12;y++)if(avail("seat",y).ok)return y;return NEXTY()})()'));
 assert.equal(citizen('pwRace().opp?.id??null'),citizen('incOf("seat",pwYear("seat"))?.id??null'));
 assert.equal(citizen("saveText()"),before);
 assert.equal(citizen("R"),rng);
 verify(fresh("OH",72),"seat");
});
