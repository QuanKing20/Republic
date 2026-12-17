"use strict";
const assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
const {hash,root,lf}=require("../ch20-lib.cjs");
const math=require("./math.cjs");
const catalog=lf(fs.readFileSync(path.join(root,"assets/portraits/index.js"),"utf8"));
const script=fs.readFileSync(path.join(__dirname,"math.cjs"),"utf8");
const expected={round:489,min:199,pow:30,max:396,abs:306,floor:143,sqrt:11,sign:8,sin:19,ceil:16,PI:10,cos:10,exp:21,log10:5,log:9,tanh:2,imul:5};
function inventory(read){
 const counts={};
 for(const name of fs.readdirSync(path.join(root,"src")).filter(n=>n.endsWith(".js"))){
  for(const [,key] of read("src/"+name).matchAll(/Math\.(\w+)/g))counts[key]=(counts[key]||0)+1;
 }
 assert.deepEqual(counts,expected,"unreviewed Math inventory");
 assert.equal(hash(lf(read("assets/portraits/index.js"))),"c723279d0314da7d3743e4a611382a5bc788c2844d160b34a317020074d33d72","portrait catalog mismatch");
 assert.equal(lf(read("assets/portraits/index.js")),catalog);
 return {rule:"ch32-experiment-1",counts,catalog:hash(catalog),math:hash(script),adapter:hash(fs.readFileSync(__filename))};
}
function loadVM(load){
 const old=vm.runInContext;
 let inserted=0;
 try{
  vm.runInContext=function(code,ctx,options){
   if(options?.filename==="util.js")ctx.Math=Object.assign(Object.create(Math),math);
   if(options?.filename==="pface.js"){
    old(catalog,ctx,{filename:"assets/portraits/index.js"});
    inserted++;
   }
   return old(code,ctx,options);
  };
  const g=load();
  assert.equal(inserted,1);
  assert(g.run("PFL===PLIB && PLIB.length>0"));
  for(const f of Object.keys(math))assert.equal(g.ctx.Math[f],math[f]);
  return g;
 }finally{vm.runInContext=old}
}
module.exports={inventory,script,loadVM};
