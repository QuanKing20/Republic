"use strict";
// Optional preload for trace. Record the first contest at the identified RNG state.
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const evaluate=vm.runInContext,events=[];
vm.runInContext=function(code,ctx,opt){
 if(opt?.filename==="campaign.js"){
  const at="const cb=comebacks(p,ch,m.st);if(cb.length";
  assert.equal(code.split(at).length,2);
  ctx.inspectPool=(q,R,ch,id,state,party,ids)=>{
   if(q===31)events.push({R,ch,id,state,party,ids});
  };
  code=code.replace(at,"const cb=comebacks(p,ch,m.st);inspectPool(G.n.q,R,ch,m.id,m.st,p,cb.map(c=>c.id));if(cb.length");
 }
 return evaluate(code,ctx,opt);
};
module.exports=events;
if(process.argv[2]==="trace")process.once("exit",code=>{
 if(!code)fs.writeFileSync(require("node:path").join(process.argv[3],"race.json"),JSON.stringify(events),{flag:"wx"});
});
