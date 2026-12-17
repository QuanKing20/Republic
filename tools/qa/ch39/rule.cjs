"use strict";
// Install only in a disposable harness. Reuse CH36's eligibility boundary, never its scoring.
module.exports=function casework(base,enabled,proof){
 const {original,eligible}=base;
 const commitment=d=>d.by==="me"&&d.k==="pledge"&&d.cid>0;
 function record(g){
  const q=g.n.q,miss=new Set(),broken=new Set(),kept=new Set(),closed=new Set();
  const recent=x=>Number.isInteger(x)&&x>=0&&x<=q&&q-x<8;
  for(const i of g.inbox||[])if(i.k==="con"&&recent(i.end)&&
   (i.st==="expired"||(i.st==="done"&&i.res==="No reply sent.")))miss.add(i.end);
  for(const d of g.dl||[]){
   if(!commitment(d)||!recent(d.end)||!(d.end>d.q))continue;
   if(d.st==="broken")broken.add(d.end);
   if(d.st==="kept"&&(!proof||proof(g,d)))kept.add(d.end);
  }
  for(const s of g.sx?.st||[]){
   if(s.k!=="con"||s.open!==0||!recent(s.end)||s.d?.res!==1||!s.act?.length)continue;
   // A pre-existing decision letter or publicity alone is not casework.
   if(["after your call","your staff chased it","after the hearing","by your order","after press attention"].includes(s.d.how))closed.add(s.end);
  }
  const failures=new Set([...miss,...broken]).size,completed=new Set([...kept,...closed]).size;
  return {miss:miss.size,broken:broken.size,kept:kept.size,closed:closed.size,failures,completed,
   points:.625*Math.min(4,Math.max(0,failures-completed-1))};
 }
 function adjusted(C,o){
  const t=original(C,o);
  if(eligible(C,t)){
   const cost=record(G).points;
   if(cost){
    const shift=t.D===G.me?-cost:cost;
    t.x.P.push(["Unresolved constituent commitments",shift]);
    t.x.sh+=shift;
   }
  }
  return t;
 }
 function offer(){
  if(G.off<0)return "No office available.";
  if(!(G.cap>=1))return "One action slot required.";
  if(G.dl.some(d=>commitment(d)&&d.q===G.n.q))return "Case intake full this quarter.";
  return "";
 }
 if(enabled){
  termsOf=adjusted;
  // Scoped mirror of office.js pledgesDue at the base, with a stricter hit test.
  // Preserve the unrelated recorded-vote cleanup and native closeDeal effects.
  if(proof)pledgesDue=function(){
   for(const d of G.dl){
    if(d.st!=="open"||d.k!=="pledge"||!d.cid)continue;
    const c=G.con.find(x=>x.id===d.cid);
    if(proof(G,d)){closeDeal(d,true);if(c)c.mood+=1.5}
    else if(G.n.q>=d.due){
     closeDeal(d,false,"no bill on the issue reached markup in time");
     if(c)c.mood-=2;
    }
   }
   for(const d of G.dl)if(d.st==="open"&&d.bill){
    if(!G.bills.some(b=>b.id===d.bill)&&(G.done.some(b=>b.id===d.bill)||G.arch.some(b=>b.id===d.bill))){
     d.st="void";d.end=G.n.q;d.why=d.why||"The bill was decided without the recorded vote this promise needed, so it could not be kept or broken.";
    }
   }
  };
  const act=inboxAct;
  inboxAct=function(id,choice){
   const i=G.inbox.find(x=>x.id===id);
   if(i?.k!=="con")return act(id,choice);
   if(i.st!=="open"||!i.opts.some(o=>o.id===choice&&!o.lock))return;
   if(choice!=="help"&&choice!=="pledge")return act(id,choice);
   const reason=offer(),c=G.con.find(x=>x.id===i.cid);
   if(reason||!c){msg=reason||"Resident unavailable.";return}
   G.cap--;
   if(choice==="pledge")return act(id,choice);
   // Private referral. No service pub, mood bump or case credit on intake.
   mkDeal({k:"pledge",by:"me",mid:0,cid:c.id,iss:c.iss,
    t:"bring "+CATS[c.iss]+" to markup for "+c.nm,due:G.n.q+6});
   i.st="done";i.end=G.n.q;
   i.res="One slot spent. A bill on this issue must reach markup within six quarters.";
   msg=i.res;render();
  };
 }
 return {original,adjusted,eligible,record,offer};
};
