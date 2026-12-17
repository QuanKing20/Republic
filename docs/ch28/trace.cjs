"use strict";
// AZ only. Lookup tables are diagnostic counterfactuals, never portable implementations.
const {prepare,verify,tmp,web,node,jobs}=require("./run.cjs"),vm=require("node:vm");
const fs=require("node:fs"),assert=require("node:assert/strict"),{chromium}=require("playwright");
const {hash,diffSaveText}=require("../../tools/qa/ch20-lib.cjs");
const expected=require("./careers.json").rows[1].direct,job=jobs[1];
const sample=new Map();
function collect(){
 window.seen28={};
 for(const f of ["exp","log","log10","sin","cos","sqrt","tanh"]){
  const seen=window.seen28[f]=new Map(),original=Math[f];
  Math[f]=x=>{const y=original(x);seen.set(x,y);return y};
 }
}
function play(maps,use,portraits=false){
 const original=vm.runInContext,misses={},rows=[],residuals=[];
 try{
  vm.runInContext=function(code,ctx,opt){
   if(portraits&&opt?.filename==="pface.js"){
    original(fs.readFileSync(require.resolve("../../assets/portraits/index.js"),"utf8"),ctx,{filename:"assets/portraits/index.js"});
   }
   if(code==="newGame(__qaData)"){
    ctx.Math=Object.create(Math);
    for(const f of use){
     misses[f]=0;
     ctx.Math[f]=x=>{
      if(maps[f].has(x))return maps[f].get(x);
      misses[f]++;return Math[f](x);
     };
    }
   }
   return original(code,ctx,opt);
  };
  const step=node(job,null);
  for(let q=0;q<=job.q;q++){
   const r=step(q,q>0),sha=hash(r.text);
   if(!use.length&&(!portraits||q===0))assert.equal(sha,expected[q].node.sha256);
   if(portraits&&q===1)assert(Object.keys(JSON.parse(r.text).G.pf).length>0);
   if(sample.has(q)&&sha!==expected[q].browser.sha256)residuals.push({q,fields:diffSaveText(r.text,sample.get(q)).first.slice(0,2)});
   rows.push({q,sha,rng:r.rng,exact:sha===expected[q].browser.sha256,
    streams:r.rng.every((x,i)=>x===expected[q].browser.rng[i])});
  }
 }finally{vm.runInContext=original}
 return {use,portraits,misses,residuals,hashMatches:rows.filter(x=>x.exact).length,firstByteMismatch:rows.find(x=>!x.exact)?.q??null,
  firstRngMismatch:rows.find(x=>!x.streams)?.q??null,q25:rows[25],q32:rows[32]};
}
(async()=>{
 verify();prepare();
 const b=await chromium.launch({executablePath:process.env.CHROME,args:["--disable-gpu"]});
 let tables;
 try{
  await web(b,job,null,async(step,p)=>{
   for(let q=0;q<=job.q;q++){
    const r=await step(q,q>0);
    if([1,25].includes(q))sample.set(q,r.text);
    assert.equal(hash(r.text),expected[q].browser.sha256,"instrumented Chromium Q"+q);
   }
   tables=await p.evaluate(()=>Object.fromEntries(Object.entries(window.seen28).map(([f,m])=>[f,[...m]])));
  },collect);
 }finally{await b.close()}
 const maps={},inventory={};
 for(const [f,values] of Object.entries(tables)){
  assert(values.every(([x,y])=>Number.isFinite(x)&&Number.isFinite(y)));
  maps[f]=new Map(values);
  inventory[f]={unique:values.length,different:values.filter(([x,y])=>Math[f](x)!==y).length};
 }
 const arms=process.argv.includes("--assets")?[play(maps,[],true),play(maps,["exp","log","log10","sin"],true),play(maps,Object.keys(tables),true)]:[[],["sin"],["exp"],["exp","log","log10"],["exp","log","log10","sin"],Object.keys(tables)].map(use=>play(maps,use));
 console.log(JSON.stringify({sd:job.sd,inventory,arms},null,2));
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>fs.rmSync(tmp,{recursive:true,force:true}));
