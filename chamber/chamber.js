"use strict";
/* Republic · Chamber design system (CHAMBER 01) — theme adapter.
   Loads after main.js. Sets body.chm and data-chm (a | b | original) and adds a pill to switch.
   It never touches G, never calls rnd(), never writes game saves: the only storage key is
   republic.chamber01.mode. "original" removes every Chamber rule and restores the shipped Office. */
(()=>{
 const KEY="republic.chamber01.mode",MODES=[["a","A","Office A · Institutional"],["b","B","Office B · Command desk"],["original","Original","Shipped Office"]];
 const q=new URLSearchParams(location.search).get("chamber");
 const read=()=>{let v=q;if(!v){try{v=localStorage.getItem(KEY)}catch(e){}}return MODES.some(m=>m[0]===v)?v:"a"};
 window.CHM={mode:read(),modes:MODES.map(m=>m[0]),
  set(m){if(!MODES.some(x=>x[0]===m))return;this.mode=m;try{localStorage.setItem(KEY,m)}catch(e){}apply();pill()}};
 function apply(){const b=document.body;b.classList.toggle("chm",CHM.mode!=="original");if(CHM.mode==="original")b.removeAttribute("data-chm");else b.setAttribute("data-chm",CHM.mode)}
 function pill(){
  let p=document.getElementById("chm-sw");
  if(!p){p=document.createElement("div");p.id="chm-sw";p.setAttribute("role","group");p.setAttribute("aria-label","Chamber design preview");document.body.append(p)}
  p.innerHTML="<span>Chamber 01</span>"+MODES.map(([v,l,t])=>`<button type="button" data-m="${v}" title="${t}" aria-label="${t}" aria-pressed="${CHM.mode===v}">${l}</button>`).join("");
  p.onclick=e=>{const b=e.target.closest("button[data-m]");if(b)CHM.set(b.dataset.m)};
 }
 const base=window.render;
 if(typeof base==="function")window.render=function(){const r=base.apply(this,arguments);apply();if(!document.getElementById("chm-sw"))pill();return r};
 document.addEventListener("keydown",e=>{if(e.altKey&&e.shiftKey&&e.key.toLowerCase()==="c"){const i=CHM.modes.indexOf(CHM.mode);CHM.set(CHM.modes[(i+1)%CHM.modes.length])}});
 apply();pill();
})();
