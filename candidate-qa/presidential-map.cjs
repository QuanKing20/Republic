"use strict";
const {runtime}=require("./long-career-continuity.cjs"),assert=require("node:assert/strict");
const g=runtime(process.argv[2]||"desktop-preview");
let failures=0,passed=0;
for(const [pt,ind] of [["D",false],["R",false],["D",true],["R",true]]){
 const tag=(ind?"I/":"")+pt;
 g(`render=()=>{};startFresh();newGame({st:"OH",pt:"${pt}",sd:731,nm:"Map QA",start:"office",age:42});
 MN.on=0;G.intro=0;G.run="pres";if(${ind})G.me.aff="I";G.camp=buildContest("pres",2028);
 G.camp.nom.D=G.camp.hop.D[0];G.camp.nom.R=G.camp.hop.R[0];G.camp.ph="gen";G.camp.fl=1;
 if(!${ind})G.camp.nom["${pt}"]=G.me;
 G.cash=0;globalThis.mapBefore=saveText();globalThis.mapCount=0;globalThis.rawShare=shareOf;
 shareOf=(...args)=>{if(args[1]?.st)mapCount++;return rawShare(...args)};
 globalThis.mapData=rkData();globalThis.mapRows=rkStates(mapData);
 globalThis.panelHTML=rkStatePanel(mapData);globalThis.battleHTML=rkBattle(mapData);
 shareOf=rawShare;`);
 const test=(label,s)=>{try{assert(g(s));passed++}catch(e){console.error("FAIL",tag,label,e.message.slice(0,80));failures++}};
 console.log(tag,"state projections",g("mapCount"));
 test("one forecast","mapCount===Object.keys(G.S).length+1");
 test("no simulation changes","saveText()===mapBefore");
 test("50 states","Object.keys(mapRows).length===Object.keys(G.S).length");
 test("margins",`Object.values(mapRows).every(r=>{
  if(!G.camp.ind)return Math.abs(r.mg-(2*r.sh-100))<1e-8;
  const v=shareOf(G.camp,{st:r.id,dl:G.S[r.id].lean,poll:1}).V;
  return Math.abs(r.mg-100*(v.I-Math.max(v.D,v.R)))<1e-8
 })`);
 test("projection agrees with map","mapData.gp.close.every(x=>Math.abs(mapRows[x[0]].sh-(G.camp.ind||G.me.p==='D'?x[1]:100-x[1]))<1e-8)");
 test("total votes","mapData.gp.total===Object.values(mapRows).reduce((a,r)=>a+r.ev,3)");
 test("cash lock","[battleHTML,panelHTML].every(h=>h.includes('adBuy(')&&h.split('<button').slice(1).every(b=>b.split('>')[0].includes('disabled')))");
 test("affordable buttons","G.cash=900000;rkBattle(mapData).split('<button').slice(1).every(b=>!b.split('>')[0].includes('disabled'))");
}
console.log(passed+"/"+(passed+failures)+" passed");if(failures)process.exitCode=1;
