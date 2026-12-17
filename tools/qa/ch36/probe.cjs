"use strict";
// Separate natural strategy diagnostic. The comparison group is the locked idle arm.
const {jobs,start}=require("./run.cjs"),{Bot}=require("../play/bot");
const assert=require("node:assert/strict");
function probe(job){
 const {st,pt,sd,se}=job;
 const b=new Bot({st,pt,sd,se,start:"office"});
 const g=b.g;
 const events=g.run(`(rule=>{
  const records=[],original=resolve;
  resolve=function(C){
   const res=original(C);
   if(C.player)records.push({q:G.n.q,won:res.winner===G.me,points:rule.eligible(C,res)?rule.record(G).points:null});
   return res;
  };
  return records;
 })(`+require("./rule.cjs")+`(true))`);
 let actions=0,capacity=0,cash=0;
 for(let i=0;i<16;i++){
  const before=g.run("[G.cap,G.cash]");
  b.answerInbox(it=>{
   if(it.k==="con"&&it.opts.includes("help")&&!it.lk.includes("help")){
    actions++;return "help";
   }
  });
  capacity+=before[0]-g.run("G.cap");cash+=before[1]-g.run("G.cash");
  b.tick();
  assert(!b.crashed&&!b.dead&&!b.errors.length&&b.q===i+1);
 }
 return {sd,actions,capacity,cash,events};
}
console.log(JSON.stringify(jobs.filter(x=>x.strategy==="idle").map(probe),null,1));
