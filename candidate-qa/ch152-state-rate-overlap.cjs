"use strict";
const {runtime}=require("./long-career-continuity.cjs"),assert=require("node:assert/strict");
const g=runtime(process.argv[2]||"desktop-preview");let passed=0,failed=0;
g('render=()=>{};startFresh();newGame({st:"OH",pt:"D",sd:43,nm:"Rate QA",start:"office"});G.intro=0;MN.on=0;let sr=G.S[G.home];function rateLaw(text){const r=parse(text,sr,false);if(r.bad.length||r.P.length!==1)throw Error(JSON.stringify(r.bad));return enact(sr,{t:text,p:r.P,dl:r.dl},text,G.n.q)}');
const check=(n,f)=>{try{f();passed++;console.log("PASS "+n)}catch(e){failed++;console.log("FAIL "+n+" — "+e.message)}};
const val=(read,v)=>assert.ok(Math.abs(g(read)-v)<1e-8,read+" expected "+v+", got "+g(read));
const schedule=(q)=>g('G.n.q='+q+';sched(sr,G.n.q)');
const law=text=>g('rateLaw('+JSON.stringify(text)+')');
const reset=(read,start)=>g('sr.laws=[];G.n.q=0;'+read+'='+start);
for(const [field,k,cap,nm] of [["sr.tx.inc","inc",20,"income"],["sr.tx.sal","sal",12,"sales"],["sr.tx.corp","corp",15,"corporate"],["sr.tx.prop","prop",4,"property"]]){
 const delta=cap/4,start=cap-delta,line="raise "+nm+" tax by "+delta+" points",cut="cut "+nm+" tax by "+delta+" points";
 check(nm+" delayed state tax increase cannot overshoot cap",()=>{reset(field,start);const id=law(line+" for 2 quarters starting in 1 quarter").id;law(line);schedule(1);val(field,cap);g("repealLaw(sr,"+id+")");val(field,cap)});
 check(nm+" expiring temporary tax cut cannot overshoot cap",()=>{reset(field,cap);law(cut+" for 2 quarters");val(field,start);law(line);val(field,cap);schedule(2);val(field,cap)});
 check(nm+" court restoration recomputes clipped state-tax receipt",()=>{
  reset(field,start);const id=law(line+" for 3 quarters starting in 1 quarter").id,other=law(line).id;schedule(1);val(field,cap);
  g("var rateCase={id:330,refs:[[G.home,"+id+"]]};ctSet(rateCase,[0],'enj')");val(field,cap);
  g("repealLaw(sr,"+other+")");val(field,start);g("ctSet(rateCase,[0],'act')");val(field,cap);g("repealLaw(sr,"+id+")");val(field,start);
 });
 check(nm+" ordinary temporary raise reverses exactly",()=>{reset(field,start);law(line+" for 2 quarters");val(field,cap);schedule(2);val(field,start)});
}
check("expiring wage boost cannot reduce wages below parser floor",()=>{reset("sr.mw",10);law("raise minimum wage by $10 for 2 quarters");val("sr.mw",20);law("cut minimum wage by $12.75");val("sr.mw",7.25);schedule(2);val("sr.mw",7.25)});
check("expiring wage cut cannot raise wages above parser ceiling",()=>{reset("sr.mw",25);law("cut minimum wage by $10 for 2 quarters");val("sr.mw",15);law("raise minimum wage by $15");val("sr.mw",30);schedule(2);val("sr.mw",30)});
check("ordinary wage expiry remains exact",()=>{reset("sr.mw",15);law("raise minimum wage by $5 for 2 quarters");schedule(2);val("sr.mw",15)});
check("legacy below-range wage can move toward range and return on expiry",()=>{reset("sr.mw",5);law("raise minimum wage by $5 for 2 quarters");val("sr.mw",10);schedule(2);val("sr.mw",5)});
check("overlap survives actual save/load without creating out-of-range tax",()=>{
 reset("sr.tx.inc",15);const id=law("raise income tax by 5 points for 2 quarters starting in 1 quarter").id;law("raise income tax by 5 points");schedule(1);const snap=g("saveText()"),rng=g("R");assert.ok(g("loadText("+JSON.stringify(snap)+")"));g("sr=G.S[G.home];repealLaw(sr,"+id+")");val("sr.tx.inc",20);assert.equal(g("R"),rng);
});
check("legacy above-range state tax can move into range and return on expiry",()=>{reset("sr.tx.inc",25);law("cut income tax by 5 points for 2 quarters");val("sr.tx.inc",20);schedule(2);val("sr.tx.inc",25)});
console.log(passed+"/"+(passed+failed));if(failed)process.exitCode=1;
