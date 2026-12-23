"use strict";
const {runtime}=require("./long-career-continuity.cjs");
const assert=require("node:assert/strict");
const g=runtime(process.argv[2]||"desktop-preview");
g(`render=()=>{};startFresh();newGame({st:"OH",pt:"D",sd:42,nm:"Hearing QA",start:"office",age:40,se:"safe"});MN.on=0;G.intro=0;G.sx||sxInit&&sxInit();G.cap=3`);
const trial=(res,rel)=>JSON.parse(g(`(()=>{const S=G.S[G.home];let funded=0,spent=0,n=20;
 for(let i=0;i<n;i++){G.cap=3;const s=STY.inf.mk(G.home);s.stg=0;S.res=${res}*s.d.cost/S.pop;const gv=G.gov;gv.mem=[];if(${rel})remember(gv,"help",${rel},"test",0);
  const a=sxAskOf(s),o=a.opts.find(x=>x.id=="hear");if(o.lock)return JSON.stringify({lock:o.lock});
  const r0=S.res;STY.inf.act(s,"hear");if(s.d.fix){funded++;spent+=(r0-S.res)*S.pop}}
 return JSON.stringify({funded,spent:Math.round(spent),n})})()`));
const open=g(`(()=>{const s=STY.inf.mk(G.home);const o=sxAskOf(s).opts.find(x=>x.id=="hear");return o.lock||"open"})()`);
assert.equal(open,"open","a legislator can call the hearing");
const poor=trial(1,0);assert.equal(poor.funded,0,"a thin reserve never funds repairs");
const friend=trial(8,60),cold=trial(8,-60);
assert.ok(friend.funded>cold.funded,`a governor who trusts you funds more often: ${friend.funded} vs ${cold.funded}`);
assert.ok(friend.funded>=8&&friend.funded<=20&&cold.funded<=10,"limited, not guaranteed: "+JSON.stringify([friend,cold]));
assert.ok(friend.spent>0,"funding comes out of the reserve");
console.log("Inspection hearing checks passed:",JSON.stringify({poor,friend,cold}));
