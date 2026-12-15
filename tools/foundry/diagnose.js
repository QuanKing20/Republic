"use strict";
const {root,check}=require("./core");
const {materialize,srcHash,runSequence}=require("../dev/replay");
const {minimize}=require("../dev/replay-minimize");
const {byId}=require("../dev/replay/scenarios");
const signatures={"lg-federal-overcount":"SIG:lg-context-counts-federal(","lg-conf-overstates":"SIG:lg-conf-weight(","twelve-quarter-missing":"SIG:twelve-quarter-check-missing("};
async function diagnose(plan){
 const scenario=byId(plan.variant);
 check(scenario&&Object.hasOwn(signatures,plan.variant),"Unregistered diagnostic");
 const trees=[];
 try{
  for(const rev of [plan.base,plan.head])trees.push(materialize(root,rev));
  function replay(i,stepIds){
   const r=runSequence(scenario,{root:trees[i].root,stepIds});
   check(!r.threw&&!r.missing.length,"Crash or missing source is not this defect");return r.signature;
  }
  const full=scenario.steps.map(x=>x.id);
  const base=[replay(0,full),replay(0,full)];
  check(base[0]?.startsWith(signatures[plan.variant])&&base[0]===base[1],"Expected stable defect");
  const reduced=await minimize(full,seq=>runSequence(scenario,{root:trees[0].root,stepIds:seq}).signature,{maxRuns:40});
  check(reduced.status==="reproduced","Unstable reduced case");
  return {sources:trees.map(t=>srcHash(t.root)),full,base,steps:reduced.actions,repeated:replay(0,reduced.actions),
   head:[replay(1,full),replay(1,reduced.actions)]};
 }finally{for(const t of trees)t.cleanup()}
}
module.exports={diagnose,signatures};
