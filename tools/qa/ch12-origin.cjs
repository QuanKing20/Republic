"use strict";
// Trace executed initialization powers and causal single-site substitutions.
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const {createHash}=require("node:crypto"),evaluate=vm.runInContext;
const [out,other,index]=process.argv.slice(2),powers=[];
const ref=other?JSON.parse(fs.readFileSync(other)).powers:null;
vm.runInContext=function(code,ctx,opts){
 if(opts?.filename?.endsWith(".js")){
  ctx.measured=(site,x,y)=>{
   let value=Math.pow(x,y);
   if(ref&&powers.length===Number(index)){
    const row=ref[index];
    assert.deepEqual(row.slice(0,3),[site,x,y]);value=row[3];
   }
   powers.push([site,x,y,value]);return value;
  };
  code=code.split("\n").map((s,i)=>{
   const p='measured("'+opts.filename+':'+(i+1)+'",';
   return s.replaceAll("Math.pow(",p)
    .replace("(z.f/100)**.35",p+"z.f/100,.35)").replace("z.d**.6",p+"z.d,.6)")
    .replace("Math.max(0,r-x)**1.25",p+"Math.max(0,r-x),1.25)");
  }).join("\n");
 }
 return evaluate(code,ctx,opts);
};
const {Bot}=require("./play/bot");
let result;
const {STRATEGIES}=require("./play/strategies");
const S=STRATEGIES.cautious;
const bot=new Bot({st:"OH",pt:"D",sd:301,start:S.start,se:S.se||"comp",...(S.age?{age:S.age}:{})},{controlled:S.controlled});
assert.deepEqual(bot.errors,[]);
const save=bot.g.run("saveText()");
result={node:process.version,sha:createHash("sha256").update(save).digest("hex"),VT:JSON.parse(save).G.S.VT.ec.led,powers};
fs.writeFileSync(out,JSON.stringify(result),{flag:"wx"});
