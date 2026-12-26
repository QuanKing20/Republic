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
const SKIP="script,style,svg,textarea,input,select,option,[contenteditable],template,[aria-hidden=true],.sr,.sr-only,.visually-hidden,.r80-list";
let pending=false,full=true,lastView=null,lastScreen=null,dirty=[];
function visit(n,screen,enlarge,rewrite,families){
 const s=n.nodeValue.trim(),el=n.parentElement;
 if(!s||!el||el.closest(SKIP))return;
 if((screen==="People"||screen==="Executive"||screen==="Justice")&&exact.has(s))rewrite.push([n,n.nodeValue.replace(s,exact.get(s))]);
 // These desktop regions have their own text sizing in CSS.
 // Keep the copy pass, but avoid a forced layout during each re-sort.
 if(s.length<2||(screen==="People"&&el.closest(".r80-nodoss,.r80-dist,.r80-status,.r80-rail")))return;
 const cs=getComputedStyle(el),f=parseFloat(cs.fontSize);
 if(cs.display==="none"||cs.visibility==="hidden"||!el.getClientRects().length)return;
 if(f>0&&f<12&&!el.classList.contains("ch79-readable"))enlarge.add(el);
 const primary=cs.fontFamily.split(",")[0].replaceAll('"',"").trim();
 if(/^(Georgia|Times New Roman|Palatino|Iowan Old Style)$/i.test(primary))families.set(el,"ch79-serif");
 else if(/^(Segoe UI|Arial|system-ui|Helvetica Neue|Helvetica)$/i.test(primary))families.set(el,"ch79-sans");
}
function apply(){
 pending=false;
 if(!matchMedia("(min-width:1000px)").matches){full=true;lastView=null;lastScreen=null;dirty=[];return}
 const view=document.querySelector("main.view");if(!view){full=true;lastView=null;lastScreen=null;dirty=[];return}
 const screen=view.dataset.screen||"";
 if(view!==lastView||screen!==lastScreen)full=true;
 lastView=view;lastScreen=screen;
 const all=full;full=false;
 const list=dirty;dirty=[];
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
 const enlarge=new Set(),rewrite=[],families=new Map();
 // One pass over the full view on screen change, or over only the added nodes after a list
 // or panel update; all reads precede writes to avoid per-node style/layout thrash.
 if(all){
  const walker=document.createTreeWalker(view,NodeFilter.SHOW_TEXT);
  for(let n=walker.nextNode();n;n=walker.nextNode())visit(n,screen,enlarge,rewrite,families);
 }else{
  const roots=[];
  for(const n of list){
   if(!n||!n.isConnected)continue;
   if(n===view||view.contains(n))roots.push(n);
   else if(n.contains&&n.contains(view)&&!roots.includes(view))roots.push(view);
  }
  const seen=new Set();
  for(const root of roots){
   if(root.nodeType===3){if(!seen.has(root)){seen.add(root);visit(root,screen,enlarge,rewrite,families)}continue}
   if(root.nodeType!==1)continue;
   const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
   for(let n=walker.nextNode();n;n=walker.nextNode()){if(seen.has(n))continue;seen.add(n);visit(n,screen,enlarge,rewrite,families)}
  }
 }
 for(const [n,v] of rewrite)n.nodeValue=v;
 for(const el of enlarge)el.classList.add("ch79-readable");
 for(const [el,family] of families)el.classList.add(family);
}
function schedule(records){
 if(records&&!full)for(const r of records){
  // visit() already excludes roster descendants. Skip entire inserted
  // batches before collecting and walking hundreds of invisible rows.
  if(r.type!=="childList"||r.target.closest?.(".r80-list"))continue;
  for(const n of r.addedNodes){
   // A sort replaces the list itself, with the main column as target.
   if(n.nodeType===1&&n.matches(".r80-list"))continue;
   dirty.push(n);
  }
 }
 if(pending||(!full&&!dirty.length))return;
 pending=true;requestAnimationFrame(apply);
}
new MutationObserver(schedule).observe(document.documentElement,{childList:true,subtree:true});
schedule();
})();
