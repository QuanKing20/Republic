/* CH79: enable only on request; no model reads/writes, state/save hooks or actions. */
(() => {
"use strict";
if(new URLSearchParams(location.search).get("ch79")!=="on")return;
document.documentElement.dataset.ch79="on";
const exact=new Map([
 ["has not dealt with you","No prior interaction"],
 ["Nobody in this chamber is a friend or a rival yet. The bar fills only as you deal with people.","No friendly or wary relationships yet. Interactions can change trust."],
 ["Nobody in this chamber has dealt with you. Trust stays neutral until a bill, a promise or a favor is actually on the record.","No prior interactions in this chamber. Trust can change through bills, promises and favors."],
 ["No case pending.","No cases pending."],
 ["Re-offending","Recidivism"],
 ["No order in force.","No orders in force."]
]);
let pending=false;
function apply(){
 pending=false;
 if(!matchMedia("(min-width:1000px)").matches)return;
 const view=document.querySelector("main.view");if(!view)return;
 const walker=document.createTreeWalker(view,NodeFilter.SHOW_TEXT);
 const enlarge=new Set(),rewrite=[],families=new Map();
 // CH76 takes priority over the older CH59 multi-column report when both opt-ins are active.
 // Move only native presentation nodes, preserving controls and every original card.
 const section=view.querySelector(".economic-report[data-ch76]");
 const panel=section?.querySelector(".ch76-workspace");
 if(panel&&document.documentElement.dataset.ch59==="on"&&!section.dataset.ch79Analytic){
   section.dataset.ch79Analytic="on";
   const kpi=section.querySelector(".ch59-etop > .kpis");
   const nav=section.querySelector(":scope > .subnav");
   if(nav&&panel.parentElement!==section)nav.after(panel);
   if(kpi)panel.before(kpi);
 }
 // One pass; all reads precede writes to avoid per-node style/layout thrash.
 for(let n=walker.nextNode();n;n=walker.nextNode()){
  const s=n.nodeValue.trim(),el=n.parentElement;
  if(!s||!el||el.closest("script,style,svg,textarea,input,select,option,[contenteditable],template,[aria-hidden=true],.sr,.sr-only,.visually-hidden"))continue;
  if((view.dataset.screen==="People"||view.dataset.screen==="Executive"||view.dataset.screen==="Justice")&&exact.has(s))rewrite.push([n,n.nodeValue.replace(s,exact.get(s))]);
  if(view.dataset.screen==="People"){
   const visible=s.match(/^(\d+) of (\d+) show initials$/);
   const chamber=s.match(/^· reserved faces; chamber: (\d+) painted \/ (\d+) initials$/);
   if(visible)rewrite.push([n,n.nodeValue.replace(s,`${visible[1]} of ${visible[2]} members use initials`)]);
   if(chamber)rewrite.push([n,n.nodeValue.replace(s,`· Chamber: ${chamber[1]} portraits, ${chamber[2]} initials`)]);
  }
  if(s.length<2)continue;
  const cs=getComputedStyle(el),f=parseFloat(cs.fontSize);
  if(cs.display==="none"||cs.visibility==="hidden"||!el.getClientRects().length)continue;
  if(f>0&&f<12&&!el.classList.contains("ch79-readable"))enlarge.add(el);
  const primary=cs.fontFamily.split(",")[0].replaceAll('"',"").trim();
  if(/^(Georgia|Times New Roman|Palatino|Iowan Old Style)$/i.test(primary))families.set(el,"ch79-serif");
  else if(/^(Segoe UI|Arial|system-ui|Helvetica Neue|Helvetica)$/i.test(primary))families.set(el,"ch79-sans");
 }
 for(const [n,v] of rewrite)n.nodeValue=v;
 for(const el of enlarge)el.classList.add("ch79-readable");
 for(const [el,family] of families)el.classList.add(family);
}
function schedule(){if(pending)return;pending=true;requestAnimationFrame(apply)}
new MutationObserver(schedule).observe(document.documentElement,{childList:true,subtree:true});
schedule();
})();
