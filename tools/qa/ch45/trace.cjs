"use strict";
// Read-only observations around the unmodified player methods. Invoke from a
// clean source root (including a git archive) with this script's absolute path.
const {Bot}=require(process.cwd()+"/tools/qa/play/bot");
const {STRATEGIES}=require(process.cwd()+"/tools/qa/play/strategies");
const {createHash}=require("node:crypto"),assert=require("node:assert/strict");
const cases=[
 ["ascender","OH","D",9001,60],
 ["networker","TX","R",122,64],
 ["networker","FL","R",174,64]
];
function trace([strategy,st,pt,sd,n]){
 const S=STRATEGIES[strategy],b=new Bot({st,pt,sd,start:S.start,se:S.se||"comp",...(S.age?{age:S.age}:{})});
 const file=b.file,attempts=[],changes=[];
 b.file=function(text,title){
  const pre=this.g.run("({q:G.n.q,off:G.off,eligible:introOpts(),ICH,cap:G.cap,r:R})");
  const ok=file.call(this,text,title);
  attempts.push({...pre,title,ok,...this.g.run('({after:ICH,capAfter:G.cap,analyzed:DR?.ch,reason:msg})')});
  return ok;
 };
 for(let i=0;i<n;i++){
  S.quarter(b,i);b.tick();
  if(strategy==="ascender")b.call("en","(()=>{try{if(G.en&&!G.en.seen){enSkip();enClose()}}catch(e){}})()");
  const row=b.g.run("({q:G.n.q,off:G.off,run:G.run,mem:Object.values(G.pool).reduce((a,m)=>a+(m.mem||[]).length,0),r:R})");
  const last=changes.at(-1);
  if(!last||last.off!==row.off||last.run!==row.run||row.q%8===0)changes.push(row);
 }
 assert.deepEqual(b.errors,[]);
 const memories=b.g.run(`(()=>{
  const rows=Object.values(G.pool).flatMap(m=>(m.mem||[]).map(e=>[m.id,e]));
  const kinds={};for(const [,e] of rows)kinds[e.k]=(kinds[e.k]||0)+1;
  return {total:rows.length,exactDuplicates:rows.length-new Set(rows.map(x=>JSON.stringify(x))).size,kinds};
 })()`);
 return {strategy,st,pt,sd,n,changes,attempts,memories,sha256:createHash("sha256").update(b.g.run("saveText()")).digest("hex")};
}
console.log(JSON.stringify({node:process.version,rows:cases.map(trace)},null,1));
