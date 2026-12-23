"use strict";
// Play actual public handlers, never forge bill/office/election outcomes. Replay the
// same decisions from serialized checkpoints and compare the whole save.
const {runtime}=require("./long-career-continuity.cjs"),assert=require("node:assert/strict");
const root=process.argv[2]||"desktop-preview",N=Number(process.argv[3]||40);
const configs=[["OH","D",97,"office"],["TX","R",43,"office"],["NV","D",721,"citizen"],["AL","R",95,"organizer"]];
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
function diff(a,b,p="$"){if(a===b)return null;if(!a||!b||typeof a!=="object"||typeof b!=="object")return [p,a,b];for(const k of new Set([...Object.keys(a),...Object.keys(b)])){const d=diff(a[k],b[k],p+"."+k);if(d)return d}return null}
for(const [st,pt,sd,start] of configs){
 try{
  const g=runtime(root);g("render=()=>{};startFresh();newGame("+JSON.stringify({st,pt,sd,start,age:35,nm:"Active Career QA"})+");G.intro=0;MN.on=0;pid75Sync('test')");
  const totals={};const run=n=>{const rows=[];for(let j=0;j<n;j++)rows.push(JSON.parse(g(action)));return {rows,save:g("saveText()")}};
  for(let i=0;i<N;i+=4){
   const from=g("saveText()"),count=Math.min(4,N-i),a=run(count);
   assert(g("loadText("+JSON.stringify(from)+")"));
   const b=run(count);assert.deepEqual(b.rows,a.rows,"action results diverged");
   if(a.save!==b.save)throw Error("save diverged at "+i+" "+JSON.stringify(diff(JSON.parse(a.save),JSON.parse(b.save))).slice(0,600));
   for(const row of a.rows)for(const [k,v] of Object.entries(row))totals[k]=(totals[k]||0)+v;
   assert.equal(g("G.n.q"),i+count);
   console.log("PASS",st,start,i+count,JSON.stringify(totals),"office",g("G.off"));
  }
  assert(totals.funded+totals.inbox>0,"no active decisions");
  if(start==="office")assert(totals.filed>0,"no actual legislation");
 }catch(e){console.error("FAIL",st,start,e.stack.slice(0,1200));process.exitCode=1}
}
