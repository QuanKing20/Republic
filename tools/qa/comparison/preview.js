"use strict";
// GRAPHICS RECOVERY 08 — consolidated comparison v2 preview adapter.
// Each comparison build keeps its own save namespace (federalis.compare06.*) so normal careers and the
// earlier preview namespace (federalis.compare05.*) are never overwritten. Previous preview saves can be
// copied into this namespace only by an explicit user action (Designs -> Import previous preview save).
const COMPARE_PREFIX = "federalis.compare06.";
const COMPARE_PREV_PREFIX = "federalis.compare05.";
const comparisonStorage=Object.freeze({
 getItem:k=>window.localStorage.getItem(COMPARE_PREFIX+k),
 setItem:(k,v)=>window.localStorage.setItem(COMPARE_PREFIX+k,v),
 removeItem:k=>window.localStorage.removeItem(COMPARE_PREFIX+k)
});
const Preview=(()=>{
 // Presets map onto the same five fields, in Preview.fields order:
 // opening, shell, elections, press, legislature.
 const presets={
  dusk:["C","A","C","A","A"],ink:["A","A","A","A","A"],studio:["B","B","B","B","B"],
  original:["original","original","original","original","original"]
 };
 const fields=["opening","shell","elections","press","legislature"];
 const valid={
  opening:["original","A","B","C"],shell:["original","A","B"],elections:["original","A","B","C"],
  press:["original","A","B"],legislature:["original","M1","M2","A","B"]
 };
 const lgIndex=v=>({original:0,M1:1,M2:2,A:3,B:4})[v]??0;
 const query=(()=>{try{return typeof location!=="undefined"&&location.search?new URLSearchParams(location.search):new URLSearchParams("")}catch(e){return new URLSearchParams("")}})();
 const look=presets[query.get("look")]?query.get("look"):"dusk";
 const values=presets[look].slice();
 const overrides={
  opening:query.get("opening"),shell:query.get("shell"),elections:query.get("elections")||query.get("el"),
  press:query.get("press"),legislature:query.get("leg")||query.get("legislature")
 };
 fields.forEach((f,i)=>{if(overrides[f]&&valid[f].includes(overrides[f]))values[i]=overrides[f]});
 function previousSlots(){
  const slots=[];
  for(const k of ["A","1","2","3"]){
   let raw=null;
   try{raw=window.localStorage.getItem(COMPARE_PREV_PREFIX+"rps"+k)}catch(e){raw=null}
   if(raw==null)continue;
   let meta=null;
   try{meta=JSON.parse(window.localStorage.getItem(COMPARE_PREV_PREFIX+"rpm"+k)||"null")}catch(e){meta=null}
   slots.push({
    slot:k,nm:meta&&meta.nm?String(meta.nm):"Saved career",off:meta&&meta.off?String(meta.off):"",
    when:meta&&meta.when?String(meta.when):"",ts:meta&&Number(meta.ts)||0
   });
  }
  return slots;
 }
 function importPrevious(k){
  if(!["A","1","2","3"].includes(String(k)))return false;
  let raw=null;
  try{raw=window.localStorage.getItem(COMPARE_PREV_PREFIX+"rps"+k)}catch(e){return false}
  if(raw==null)return false;
  try{
   window.localStorage.setItem(COMPARE_PREFIX+"rps"+k,raw);
   const meta=window.localStorage.getItem(COMPARE_PREV_PREFIX+"rpm"+k);
   if(meta!=null)window.localStorage.setItem(COMPARE_PREFIX+"rpm"+k,meta);
   return true;
  }catch(e){return false}
 }
 return {
  fields,presets,lgIndex,previousSlots,importPrevious,
  ...Object.fromEntries(fields.map((k,i)=>[k,values[i]]))
 };
})();
