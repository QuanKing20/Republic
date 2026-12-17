"use strict";
// Counterfactual Q0 only. Query the real browser on actual Node arguments,
// then isolate one native function in a new Node VM. No saved state injected.
const assert=require("node:assert/strict"),fs=require("node:fs"),{chromium}=require("playwright");
const {hash,gateHashes}=require("../../tools/qa/ch20-lib.cjs");
const {create}=require("../../tools/qa/ch23/adapter.cjs");
const harness=require("../../tests/harness"),load=harness.load;
const direct=JSON.parse(fs.readFileSync(process.argv[2],"utf8"));
assert.equal(direct.base,"470e1b9d7a750372121e936b2ffa46a0167bdaea");
const methods=["exp","log","sqrt","sin","cos","log10"];
let setup;
harness.load=()=>{
 const g=create("portable",setup.sd,load);
 g.ctx.Math=Object.create(Math);
 for(const f of methods)g.ctx.Math[f]=x=>{
  const row=setup.maps[f];
  if(setup.capture)row.set(x,Math[f](x));
  if(setup.use.includes(f)){
   if(!row.has(x))setup.missing++;
   else if(setup.only===undefined||x===setup.only)return row.get(x);
  }
  return Math[f](x);
 };
 return g;
};
const {Bot}=require("../../tools/qa/play/bot"),{STRATEGIES}=require("../../tools/qa/play/strategies");
function fresh(job,maps,capture,use=[],only){
 setup={sd:job.sd,maps,capture,use,only,missing:0};
 const {st,pt,sd}=job;
 const b=new Bot({st,pt,sd,start:STRATEGIES[job.strategy].start,se:"comp"});
 assert.equal(b.errors.length,0);assert.equal(b.q,0);
 return b.g.run("saveText()");
}
async function trial(page,{job,direct:[initial]}){
 const maps=Object.fromEntries(methods.map(f=>[f,new Map()]));
 const original=fresh(job,maps,true);
 assert.equal(hash(original),initial.node.sha256);
 const stats={};
 for(const f of methods){
  const inputs=[...maps[f].keys()];
  assert(inputs.every(Number.isFinite));
  const outputs=await page.evaluate(([fn,xs])=>xs.map(x=>Math[fn](x)),[f,inputs]);
  stats[f]={unique:inputs.length,different:outputs.filter((v,i)=>v!==maps[f].get(inputs[i])).length};
  maps[f]=new Map(inputs.map((x,i)=>[x,outputs[i]]));
 }
 const match=/^G\.S\.([A-Z]+)\.ec\.hh\[(\d+)\]\.hd$/.exec(initial.first[0].path);
 assert(match);
 const household=text=>JSON.parse(text).G.S[match[1]].ec.hh[+match[2]];
 const {bo,dsr,hd}=household(original);
 const x=-((bo+dsr-.6)/.07),native=Math.exp(x),web=maps.exp.get(x);
 assert.equal(1/(1+native),hd);assert.equal(String(hd),initial.first[0].a);
 const runs=[];
 for(const [label,use,only] of [["one exp input",["exp"],x],["log",["log"]],["exp",["exp"]],["all",methods]]){
  const text=fresh(job,maps,false,use,only);
  runs.push({label,unseenCalls:setup.missing,hd:household(text).hd,sha256:hash(text),matchBrowser:hash(text)===initial.browser.sha256});
 }
 return {seed:job.sd,path:initial.first[0].path,bo,dsr,x,native,web,hd,observedBrowser:Number(initial.first[0].b),predictedBrowser:1/(1+web),stats,runs};
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:["--disable-gpu"]});
 try{
  assert.equal(b.version(),direct.browser);
  const page=await b.newPage({offline:true}),rows=[];
  for(const row of direct.rows)rows.push(await trial(page,row));
  const gate=gateHashes(),crlf=hash(fs.readFileSync(gate.path,"utf8").replace(/\r?\n/g,"\r\n"));
  const reported=require("../ch23/results.json").meta.gate;
  assert.equal(crlf,reported.raw);assert.equal(gate.lf,reported.lf);
  console.log(JSON.stringify({node:process.version,browser:b.version(),gate,crlf,reported,rows},null,2));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
