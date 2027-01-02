"use strict";
// GRAPHICS RECOVERY 12 — consolidated comparison v4 preview adapter.
// Each comparison build keeps its own save namespace (federalis.compare08.*) so normal careers and all earlier
// preview namespaces (federalis.compare07.*, federalis.compare06.*, federalis.compare05.*) are never overwritten.
// Earlier preview saves can be copied into this namespace only by an explicit user action
// (Designs -> Import previous preview save).
const COMPARE_PREFIX = "federalis.compare08.";
const COMPARE_PREV_PREFIXES = ["federalis.compare07.", "federalis.compare06.", "federalis.compare05."];
const comparisonStorage=Object.freeze({
 getItem:k=>window.localStorage.getItem(COMPARE_PREFIX+k),
 setItem:(k,v)=>window.localStorage.setItem(COMPARE_PREFIX+k,v),
 removeItem:k=>window.localStorage.removeItem(COMPARE_PREFIX+k)
});
const Preview=(()=>{
 // Presets map onto the same seven fields, in Preview.fields order:
 // opening, shell, elections, press, legislature, executive, night.
 const presets={
  dusk:["C","A","C","A","A","a","A"],ink:["A","A","A","A","A","a","A"],studio:["B","B","B","B","B","b","B"],
  original:["original","original","original","original","original","original","original"]
 };
 const fields=["opening","shell","elections","press","legislature","executive","night"];
 const valid={
  opening:["original","A","B","C"],shell:["original","A","B"],elections:["original","A","B","C"],
  press:["original","A","B"],legislature:["original","M1","M2","A","B"],executive:["original","a","b"],night:["original","A","B"]
 };
 const lgIndex=v=>({original:0,M1:1,M2:2,A:3,B:4})[v]??0;
 const execValue=v=>{
  if(v==null)return null;
  const s=String(v).toLowerCase();
  return s==="original"?"original":(s==="a"||s==="b"?s:null);
 };
 const nightValue=v=>{
  if(v==null)return null;
  const s=String(v).trim();
  if(!s)return null;
  const low=s.toLowerCase();
  if(low==="original"||low==="base"||low==="default")return "original";
  const up=low.toUpperCase();
  return up==="A"||up==="B"?up:null;
 };
 const query=(()=>{try{return typeof location!=="undefined"&&location.search?new URLSearchParams(location.search):new URLSearchParams("")}catch(e){return new URLSearchParams("")}})();
 const look=presets[query.get("look")]?query.get("look"):"dusk";
 const values=presets[look].slice();
 const overrides={
  opening:query.get("opening"),shell:query.get("shell"),elections:query.get("elections")||query.get("el"),
  press:query.get("press"),legislature:query.get("leg")||query.get("legislature"),
  executive:execValue(query.get("executive")||query.get("ex")||query.get("exg")),
  night:nightValue(query.get("night")||query.get("ng"))
 };
 fields.forEach((f,i)=>{if(overrides[f]&&valid[f].includes(overrides[f]))values[i]=overrides[f]});
 const previousNamespaces=[["federalis.compare07.","V3 preview (compare07)"],["federalis.compare06.","V2 preview (compare06)"],["federalis.compare05.","Earlier preview (compare05)"]];
 function previousSlots(){
  const slots=[];
  for(const [prefix,label] of previousNamespaces){
   for(const k of ["A","1","2","3"]){
    let raw=null;
    try{raw=window.localStorage.getItem(prefix+"rps"+k)}catch(e){raw=null}
    if(raw==null)continue;
    let meta=null;
    try{meta=JSON.parse(window.localStorage.getItem(prefix+"rpm"+k)||"null")}catch(e){meta=null}
    slots.push({
     ns:prefix,label,slot:k,nm:meta&&meta.nm?String(meta.nm):"Saved career",off:meta&&meta.off?String(meta.off):"",
     when:meta&&meta.when?String(meta.when):"",ts:meta&&Number(meta.ts)||0
    });
   }
  }
  return slots;
 }
 function importPrevious(ns,k){
  if(!COMPARE_PREV_PREFIXES.includes(ns))return false;
  if(!["A","1","2","3"].includes(String(k)))return false;
  let raw=null;
  try{raw=window.localStorage.getItem(ns+"rps"+k)}catch(e){return false}
  if(raw==null)return false;
  try{
   window.localStorage.setItem(COMPARE_PREFIX+"rps"+k,raw);
   const meta=window.localStorage.getItem(ns+"rpm"+k);
   if(meta!=null)window.localStorage.setItem(COMPARE_PREFIX+"rpm"+k,meta);
   return true;
  }catch(e){return false}
 }
 return {
  fields,presets,lgIndex,previousSlots,importPrevious,
  ...Object.fromEntries(fields.map((k,i)=>[k,values[i]]))
 };
})();
