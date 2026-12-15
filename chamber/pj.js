"use strict";
/* Republic · CHAMBER 04 — mode adapter for the People and Courts previews.
   Sets body[data-pp] and body[data-pc] (a | b | off). Never touches G, never calls rnd(), never writes saves:
   the only storage keys are republic.chamber04.people and republic.chamber04.courts. Query ?people=a|b|off, ?courts=a|b|off. */
(()=>{
 const K={pp:"republic.chamber04.people",pc:"republic.chamber04.courts"},Q=new URLSearchParams(location.search),
  LAB={pp:[["a","A","People A · Portrait gallery"],["b","B","People B · Influence roll"],["off","Original","Shipped People"]],
       pc:[["a","A","Courts A · The bench"],["b","B","Courts B · Docket first"],["off","Original","Shipped Courts"]]},
  SCR={pp:"People",pc:"Courts"},NAME={pp:"People",pc:"Courts"};
 const rd=(k,qk)=>{let v=Q.get(qk);if(!v){try{v=localStorage.getItem(K[k])}catch(e){}}return["a","b","off"].includes(v)?v:"a"};
 window.PJ={pp:rd("pp","people"),pc:rd("pc","courts"),
  set(k,v){if(!LAB[k].some(m=>m[0]===v))return;this[k]=v;try{localStorage.setItem(K[k],v)}catch(e){}apply();pill()}};
 const scr=()=>typeof tab==="string"?tab:"";
 function apply(){const b=document.body;b.setAttribute("data-pp",PJ.pp);b.setAttribute("data-pc",PJ.pc)}
 function pill(){
  const k=Object.keys(SCR).find(x=>SCR[x]===scr());let p=document.getElementById("pj-sw");
  if(!k){if(p)p.remove();return}
  if(!p){p=document.createElement("div");p.id="pj-sw";p.setAttribute("role","group");document.body.append(p)}
  p.setAttribute("aria-label",NAME[k]+" design preview");
  p.innerHTML=`<span>${NAME[k]}</span>`+LAB[k].map(([v,l,t])=>`<button type="button" data-k="${k}" data-m="${v}" title="${t}" aria-label="${t}" aria-pressed="${PJ[k]===v}">${l}</button>`).join("");
  p.onclick=e=>{const b=e.target.closest("button[data-m]");if(b)PJ.set(b.dataset.k,b.dataset.m)};
 }
 const base=window.render;
 if(typeof base==="function")window.render=function(){const r=base.apply(this,arguments);apply();pill();return r};
 document.addEventListener("keydown",e=>{if(e.altKey&&e.shiftKey&&e.key.toLowerCase()==="p"){const k=Object.keys(SCR).find(x=>SCR[x]===scr());if(!k)return;const o=LAB[k].map(m=>m[0]),i=o.indexOf(PJ[k]);PJ.set(k,o[(i+1)%o.length])}});
 apply();pill();
})();
