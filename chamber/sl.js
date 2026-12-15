"use strict";
/* Republic · CHAMBER 05 — mode adapter for the Stories, Laws and Draft previews.
   Sets body[data-ss] (Stories) and body[data-sl] (Laws and Draft): a | b | off. Never touches game state, never calls the
   random generator, never writes saves: the only storage keys are republic.chamber05.stories and republic.chamber05.laws.
   Query ?stories=a|b|off, ?laws=a|b|off. Alt+Shift+S cycles the treatment of the current screen. */
(()=>{
 const K={ss:"republic.chamber05.stories",sl:"republic.chamber05.laws"},Q=new URLSearchParams(location.search),QK={ss:"stories",sl:"laws"},
  LAB={ss:[["a","A","Stories A · Case file"],["b","B","Stories B · Front page"],["off","Original","Shipped Stories"]],
       sl:[["a","A","Laws A · Statute book"],["b","B","Laws B · Review desk"],["off","Original","Shipped Laws and Draft"]]},
  SCR={Stories:"ss",Laws:"sl",Draft:"sl"};
 const rd=k=>{let v=Q.get(QK[k]);if(!v){try{v=localStorage.getItem(K[k])}catch(e){}}return["a","b","off"].includes(v)?v:"a"};
 window.SL={ss:rd("ss"),sl:rd("sl"),
  set(k,v){if(!LAB[k]||!LAB[k].some(m=>m[0]===v))return;this[k]=v;try{localStorage.setItem(K[k],v)}catch(e){}apply();pill()}};
 const cur=()=>SCR[typeof tab==="string"?tab:""];
 function apply(){const b=document.body;b.setAttribute("data-ss",SL.ss);b.setAttribute("data-sl",SL.sl)}
 function pill(){
  const k=cur();let p=document.getElementById("sl-sw");
  if(!k){if(p)p.remove();return}
  if(!p){p=document.createElement("div");p.id="sl-sw";p.setAttribute("role","group");document.body.append(p)}
  const nm=k==="ss"?"Stories":"Laws and Draft";p.setAttribute("aria-label",nm+" design preview");
  p.innerHTML=`<span>${nm}</span>`+LAB[k].map(([v,l,t])=>`<button type="button" data-k="${k}" data-m="${v}" title="${t}" aria-label="${t}" aria-pressed="${SL[k]===v}">${l}</button>`).join("");
  p.onclick=e=>{const b=e.target.closest("button[data-m]");if(b)SL.set(b.dataset.k,b.dataset.m)};
 }
 const base=window.render;
 if(typeof base==="function")window.render=function(){const r=base.apply(this,arguments);apply();pill();return r};
 document.addEventListener("keydown",e=>{if(e.altKey&&e.shiftKey&&e.key.toLowerCase()==="s"){const k=cur();if(!k)return;const o=LAB[k].map(m=>m[0]);SL.set(k,o[(o.indexOf(SL[k])+1)%o.length])}});
 apply();pill();
})();
