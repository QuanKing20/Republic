"use strict";
// Over a long career the constituent letters must spread across writers instead of one person writing most of them.
const {runtime}=require("./long-career-continuity.cjs");
const assert=require("node:assert/strict");
const root=process.argv[2]||"desktop-preview";
// The same public actions an active player takes (file bills, answer the inbox, fund the campaign).
const action=`(()=>{
 const q=G.n.q,result={filed:0,funded:0,inbox:0,hired:0,field:0,ran:0,rally:0,staff:0};
 if(G.en&&!G.en.seen)enClose();
 if(!G.camp||G.camp.dead||!inRace(G.camp)){const a=setRun("seat");if(!a&&G.camp&&inRace(G.camp))result.ran++}
 if(G.off>=0&&q%8===0&&OFFB[G.off]&&G.stf<STAFFMAX){const n=G.stf;hire();result.staff+=G.stf-n}
 if(q%2===0&&introOpts().length&&canFile()){
  const total=G.fl||0;
  TTL="Public services "+q;TXT="Raise the minimum wage by $"+(0.25+q/100).toFixed(2)+". Spend $"+(20+q*3)+" million on education.";ICH="";
  an();if(DR.P.length&&!DR.bad.length&&dfFresh())intro();result.filed=(G.fl||0)-total;
 }
 // Respond only to offered options; stale or refused actions must be safe.
 for(const it of G.inbox.filter(i=>i.st==="open").slice(0,5)){
  const opts=(it.opts||[]).filter(o=>o.id!=null&&!o.disabled);
  if(!opts.length)continue;const choice=opts.find(o=>["help","yes","y","approve","fund","accept"].includes(o.id))||opts[0];
  inboxAct(it.id,choice.id);if(it.st!=="open")result.inbox++;
 }
 if(G.cap>0&&G.camp&&inRace(G.camp)){const c=G.cash;fund();if(G.cash>c)result.funded++}
 if(G.camp&&inRace(G.camp)&&!HQ().mgr&&q%4===0){hqHire("mgr",true);if(HQ().mgr)result.hired++}
 if(G.camp&&inRace(G.camp)&&G.cap>0&&q%2===1){const c=G.cash;fieldBuy(0);if(G.cash<c)result.field++}
 if(G.cap>0&&G.cash>=8&&q%3===0){const b=G.bills.find(b=>myBill(b.id));if(b){const c=G.cash;rally(b.id);if(G.cash<c)result.rally++}}
 tick(1);pid75Sync("test");
 if(G.cap<0||G.cash<-1e-7||!Number.isFinite(G.cash)||!Number.isFinite(G.bud))throw Error("invalid budget or capacity");
 if(G.camp&&!inRace(G.camp)&&Object.values(HQ()).some(Boolean))throw Error("payroll after race ended");
 return JSON.stringify(result);
})()`;
const run=(st,pt,sd)=>{const g=runtime(root);g(`render=()=>{};startFresh();newGame({st:"${st}",pt:"${pt}",sd:${sd},nm:"Letter QA",start:"office",age:38});MN.on=0;G.intro=0;pid75Sync("test")`);
 const c={};for(let q=0;q<110;q++){g(action);for(const id of JSON.parse(g("JSON.stringify(G.inbox.filter(i=>!i._m&&(i._m=1)&&i.k=='con'&&!i.sub).map(i=>i.cid))")))c[id]=(c[id]||0)+1}
 const v=Object.values(c).sort((a,b)=>b-a),n=v.reduce((a,b)=>a+b,0);return{n,top:v[0]||0,writers:v.length}};
for(const [st,pt,sd] of [["TX","R",43],["CA","D",44],["FL","R",45]]){
 const r=run(st,pt,sd);console.log(st,JSON.stringify(r));
 assert(r.n>=8,`${st}: too few letters (${r.n})`);
 assert(r.top/r.n<=.45&&r.writers>=4,`${st}: one constituent wrote ${r.top} of ${r.n} letters, or too few writers (${r.writers})`);
}
console.log("Letter rotation checks passed");
