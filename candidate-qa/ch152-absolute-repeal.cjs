"use strict";
const assert=require("node:assert/strict"),{runtime}=require("./long-career-continuity.cjs");
const g=runtime(process.argv[2]||"desktop-preview");let passed=0,failed=0;
function check(label,fn){try{fn();passed++;console.log("PASS "+label)}catch(e){failed++;console.log("FAIL "+label+" — "+e.message)}}
g('render=()=>{};startFresh();newGame({st:"OH",pt:"D",sd:43,nm:"Absolute QA",start:"office"});G.intro=0;MN.on=0;let ar=G.S[G.home];function applyAR(text){const r=parse(text,ar,false);if(r.bad.length||r.P.length!==1)throw Error(JSON.stringify(r.bad));return enact(ar,{t:text,p:r.P,dl:r.dl},text,G.n.q)}');
const cases=[
 ["wage","ar.mw",10,15,20,"raise minimum wage to $20","raise minimum wage by $5"],
 ["wage cut","ar.mw",20,15,10,"cut minimum wage to $10","cut minimum wage by $5"],
 ["income tax","ar.tx.inc",5,7,9,"raise income tax to 9 percent","raise income tax by 2 points"],
 ["income tax cut","ar.tx.inc",9,7,5,"cut income tax to 5 percent","cut income tax by 2 points"]
];
for(const [name,read,initial,interim,target,line,intervene] of cases){
 const setup=()=>g('ar.laws=[];G.n.q=0;'+read+'='+initial+';');
 const enact=()=>g('applyAR('+JSON.stringify(line+" starting in 1 quarter")+')');
 check(name+" delayed permanent absolute target reverses only actual change",()=>{
  setup();const id=enact().id;g('applyAR('+JSON.stringify(intervene)+')');assert.equal(g(read),interim);g('G.n.q=1;sched(ar,1)');assert.equal(g(read),target);g('repealLaw(ar,'+id+')');assert.equal(g(read),interim);
 });
 check(name+" actual save/load preserves actual absolute delta",()=>{
  setup();const id=enact().id;g('applyAR('+JSON.stringify(intervene)+');G.n.q=1;sched(ar,1)');
  const packed=g("saveText()");const before=g("R");
  assert.ok(g("loadText("+JSON.stringify(packed)+")"));g("ar=G.S[G.home];repealLaw(ar,"+id+")");
  assert.equal(g(read),interim);assert.equal(g("R"),before);
 });
 check(name+" suspend/restore recalculates absolute receipt",()=>{
  setup();const id=enact().id;g('applyAR('+JSON.stringify(intervene)+');G.n.q=1;sched(ar,1)');
  g('var restoreAR=ar.laws.find(l=>l.id==='+id+').items[0],caseAR={id:123,refs:[[G.home,'+id+']]};ctSet(caseAR,[0],"enj")');
  assert.equal(g(read),interim);
  g(read+'='+initial+';ctSet(caseAR,[0],"act");ctSet(caseAR,[0],"enj")');
  assert.equal(g(read),initial);assert.equal(g('Object.hasOwn(restoreAR.rt,"absoluteDelta")'),false);
 });
 check(name+" unchanged timing retains ordinary enact/repeal",()=>{setup();const id=enact().id;g('G.n.q=1;sched(ar,1)');assert.equal(g(read),target);g('repealLaw(ar,'+id+')');assert.equal(g(read),initial)});
}
console.log(passed+"/"+(passed+failed));if(failed)process.exitCode=1;
