"use strict";
const {runtime}=require("./long-career-continuity.cjs"),assert=require("node:assert/strict");
let pass=0,fail=0;
for(const [st,pt,sd] of [["OH","D",42],["TX","R",43]]){
 const g=runtime(process.argv[2]||"desktop-preview");g('render=()=>{};startFresh();newGame('+JSON.stringify({st,pt,sd,nm:"Contractor QA",start:"office"})+');G.intro=0;MN.on=0;let s=G.S[G.home];function fileCM(text){const r=parse(text,s,false);if(r.bad.length||r.P.length!==1)throw Error(JSON.stringify(r.bad));return enact(s,{t:text,p:r.P,dl:r.dl},text,G.n.q)}');
 const check=(n,f)=>{try{f();pass++;console.log("PASS",st,n)}catch(e){fail++;console.log("FAIL",st,n,e.message)}};
 const reset=()=>g("s.laws=[];s.cmw=0;G.n.q=0;");
 const file=(v,extra="")=>g('fileCM('+JSON.stringify("raise government contractor wages by $"+v+extra)+').id');
 const rate=n=>assert.equal(g("s.cmw"),n);
 const tick=q=>g("G.n.q="+q+";sched(s,G.n.q)");
 check("already-in-force floor included in parser validation",()=>{reset();file(6);assert.equal(g('parse("raise government contractor wages by $5",s,false).P.length'),0);assert.equal(g('parse("raise government contractor wages by $4",s,false).P[0].d'),4)});
 check("delayed overlap clips and reverses applied dollars",()=>{reset();const id=file(8," for 2 quarters starting in 1 quarter");file(7);tick(1);rate(10);assert.equal(g("s.laws.find(l=>l.id==="+id+").items[0].rt.boundedDelta"),3);tick(3);rate(7)});
 check("delayed overlap charges only actual floor",()=>{reset();const id=file(8," for 2 quarters starting in 1 quarter");file(7);tick(1);const r=JSON.parse(g("(()=>{const it=s.laws.find(l=>l.id==="+id+").items[0],X={cost:0};PROV.cmw.tk(s,it,X);return JSON.stringify({cw:X.cw,cost:X.cost,target:cmwCost(s,3),note:lawRecordBoundedNote(it)})})()"));assert.equal(r.cw,3);assert.equal(r.cost,r.target);assert.match(r.note,/\+3 dollars per hour/)});
 check("fully clipped law has zero cost; repeal is inert",()=>{reset();const id=file(8," for 2 quarters starting in 1 quarter");file(10);tick(1);rate(10);const r=JSON.parse(g("(()=>{const it=s.laws.find(l=>l.id==="+id+").items[0],X={cost:0};PROV.cmw.tk(s,it,X);return JSON.stringify(X)})()"));assert.deepEqual(r,{cost:0,cw:0});g("repealLaw(s,"+id+")");rate(10)});
 check("unclipped temporary law adds no receipt and expires normally",()=>{reset();const id=file(4," for 2 quarters");rate(4);assert.equal(g("s.laws.find(l=>l.id==="+id+").items[0].rt.boundedDelta"),undefined);tick(2);rate(0)});
 check("save-loaded clipped court restoration recalculates",()=>{reset();const id=file(8," for 4 quarters starting in 1 quarter"),other=file(7);tick(1);rate(10);assert.ok(g("loadText("+JSON.stringify(g("saveText()"))+")"));g("s=G.S[G.home];var c={id:826,refs:[[G.home,"+id+"]]};ctSet(c,[0],'enj')");rate(7);g("repealLaw(s,"+other+");ctSet(c,[0],'act')");rate(8);g("repealLaw(s,"+id+")");rate(0)});
}
console.log(pass+"/"+(pass+fail));if(fail)process.exitCode=1;
