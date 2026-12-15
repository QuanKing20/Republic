"use strict";
const comparisonStorage=Object.freeze({
 getItem:k=>window.localStorage.getItem("republic.compare05."+k),
 setItem:(k,v)=>window.localStorage.setItem("republic.compare05."+k,v),
 removeItem:k=>window.localStorage.removeItem("republic.compare05."+k)
});
const Preview=(()=>{
 const presets={
  dusk:["C","A","C","A"],ink:["A","A","A","A"],studio:["B","B","B","B"],
  original:["original","original","original","original"]
 };
 const fields=["opening","shell","elections","press"];
 const values=presets[new URLSearchParams(location.search).get("look")]||presets.dusk;
 return {fields,presets,...Object.fromEntries(fields.map((k,i)=>[k,values[i]]))};
})();
