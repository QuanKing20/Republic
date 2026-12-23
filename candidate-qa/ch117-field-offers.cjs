"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const source=fs.readFileSync(path.join(__dirname,"campaign-depth-desktop.cjs"),"utf8");
const runtime=new Function("require","process",source.slice(0,source.indexOf("const root=process.argv"))+"\nreturn runtime;")(require,process);
const run=runtime(process.argv[2]||"desktop-preview");
const results=[];function check(name,fn){try{fn();results.push([name,true]);console.log("PASS",name)}catch(e){results.push([name,false]);console.log("FAIL",name,e.message)}}
function setup(st,pt,sd,office){run("render=()=>{};startFresh();newGame("+JSON.stringify({st,pt,sd,nm:"Avery Reed",start:"office",age:42})+")");run(`(()=>{G.me.acc=[1,2,3,4,5].map(i=>({q:0,t:"Law "+i,iss:["edu"],ch:"SH"}));G.yrs=12;G.me.hi=2;G.me.nid=60;G.run=${JSON.stringify(office)};G.camp=null;const b=balOf(G.home,${JSON.stringify(office)});G.me.pet=G.me.pet||{};G.me.pet[${JSON.stringify(office)}]=b.sig||0;G.cash=Math.max(G.cash,b.fee||0);ensureCamp(1);G.cash=1e8;G.hq.fld=0;cs(G.camp,G.me).gnd=20})()`)}
for(const [st,pt,sd,office] of [["OH","D",1,"gov"],["TX","R",43,"ush"],["CA","D",7,"pres"]]){
 setup(st,pt,sd,office);
 check(office+" saturated buy preserves exact save and RNG",()=>{run("cs(G.camp,G.me).gnd=100");const before=run("saveText()"),r=run("R");run("fieldBuy(0)");assert.equal(run("saveText()")===before,true,"saturated purchase spent cash");assert.equal(run("R"),r)});
 setup(st,pt,sd,office);
 check(office+" invalid tier refusal preserves exact save and RNG",()=>{const before=run("saveText()"),r=run("R");run("fieldBuy(99)");assert.equal(run("saveText()")===before,true,"invalid purchase mutated state");assert.equal(run("R"),r)});
 setup(st,pt,sd,office);
 check(office+" preview pure and matches actual tier 0,1,2 with director and cap",()=>{for(const bonus of [0,1])for(const tier of [0,1,2]){
  run(`G.hq.fld=${bonus};cs(G.camp,G.me).gnd=97`);const before=run("saveText()"),r=run("R"),offer=JSON.parse(run(`JSON.stringify(fieldOffer(G.camp,cs(G.camp,G.me),${tier}))`));assert.equal(run("saveText()"),before);
  const cash=run("G.cash"),sp=run("cs(G.camp,G.me).sp"),old=run("cs(G.camp,G.me).gnd");assert.equal(offer.reason,"");run(`fieldBuy(${tier})`);assert.ok(Math.abs(run("G.cash")-(cash-offer.cost))<1e-6);assert.equal(run("cs(G.camp,G.me).sp"),sp+offer.cost);assert.equal(run("cs(G.camp,G.me).gnd"),offer.after);assert.equal(offer.gain,offer.after-old);assert.equal(run("R"),r);
 }});
 setup(st,pt,sd,office);
 check(office+" unaffordable offer and action agree, no state change",()=>{run("G.cash=0");const before=run("saveText()");assert.ok(run("fieldOffer(G.camp,cs(G.camp,G.me),0).reason"));run("fieldBuy(0)");assert.equal(run("saveText()"),before)});
}
console.log(results.filter(r=>r[1]).length+"/"+results.length,"passed");if(results.some(r=>!r[1]))process.exitCode=1;
