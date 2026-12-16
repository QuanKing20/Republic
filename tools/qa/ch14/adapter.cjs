"use strict";
const assert=require("node:assert/strict"),vm=require("node:vm");
const {choice,power,rules}=require("./rules.cjs");
const operators={
 "economy.js":[["Math.max(0,r-x)**1.25","labPower(Math.max(0,r-x),1.25)"]],
 "econ.js":[["(z.f/100)**.35","labPower(z.f/100,.35)"],["z.d**.6","labPower(z.d,.6)"]],
 "sim.js":[["s.risk**3","labPower(s.risk,3)"]],
 "policy.js":[".5",".4",".6"].map(x=>[x+"**(qa+1)","labPower("+x+",qa+1)"])
};
function replace(code,a,b){
 assert.equal(code.split(a).length,2,"unrecognized site "+a);
 return code.replace(a,b);
}
// Intercept only synchronous source loading by tests/harness. Restore even on failures.
function create(rule,seed,load){
 assert(rules.includes(rule));
 if(rule==="native")return load();
 const selectors=choice(rule,seed),original=vm.runInContext;
 const sites=new Set(),portable=rule!=="weighted";
 try{
  vm.runInContext=function(code,ctx,opt){
   const f=opt?.filename;
   if(f){
    ctx.labChoices=selectors;
    if(f==="story.js"){
     code=replace(code,"X.jr.slice().sort((a,b)=>(b.skep*rnd())-(a.skep*rnd()))[0]","labChoices.press(X.jr,q,rnd)");
     sites.add(f);
    }
    if(f==="exec.js"){
     code=replace(code,"ags(l).filter(x=>x!==a).sort(()=>rnd()-.5).slice(0,2)","labChoices.shift(ags(l).filter(x=>x!==a),q,l,it.id,a.id,rnd)");
     sites.add(f);
    }
    if(portable){
     ctx.labPower=power;
     code=code.replaceAll("Math.pow(","labPower(");
     for(const [a,b] of operators[f]||[]){code=replace(code,a,b);sites.add(f)}
    }
   }
   return original(code,ctx,opt);
  };
  const g=load();
  assert.equal(sites.size,portable?6:2);
  return g;
 }finally{vm.runInContext=original}
}
module.exports={create};
