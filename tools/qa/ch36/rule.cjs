"use strict";
// Runs only in a disposable harness realm. No extra random draw or saved field.
module.exports=function install(enabled){
 const original=termsOf;
 function record(g){
  const q=g.n.q,letters=new Set(),broken=new Set(),repair=new Set(),laws=new Set();
  const recent=t=>Number.isInteger(t)&&t>=0&&t<=q&&q-t<8;
  for(const i of g.inbox||[]){
   if(i.k!=="con"||!recent(i.end))continue;
   // Legacy completed cases have no action id. Recognize only this pinned response.
   if(i.st==="expired"||(i.st==="done"&&i.res==="No reply sent."))letters.add(i.end);
  }
  for(const e of g.pub||[]){
   if(!recent(e.q))continue;
   if(e.k==="betray")broken.add(e.q);
   if(e.w>0&&(e.k==="kept"||e.k==="service"))repair.add(e.q);
  }
  for(const a of g.me.acc||[])if(recent(a.q))laws.add(a.q);
  const units=letters.size+2*broken.size-repair.size-laws.size;
  return {letters:letters.size,broken:broken.size,repair:repair.size,laws:laws.size,
   points:Math.min(4,Math.max(0,units-1))*.625};
 }
 function eligible(C,t){
  return !!(C.player&&["seat","ss","ush","uss"].includes(C.k)&&
   ["SH","SS","USH","USS"].includes(C.ch)&&C.seat===G.me&&G.me.aff!=="I"&&
   (t.D===G.me||t.R===G.me));
 }
 function adjusted(C,o){
  const t=original(C,o);
  if(!eligible(C,t))return t;
  const cost=record(G).points;
  if(cost){
   const shift=t.D===G.me?-cost:cost;
   t.x.P.push(["Unanswered letters and broken promises",shift]);
   t.x.sh+=shift;
  }
  return t;
 }
 if(enabled)termsOf=adjusted;
 return {record,eligible,original,adjusted};
};
