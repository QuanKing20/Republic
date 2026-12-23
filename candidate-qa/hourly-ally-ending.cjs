"use strict";
// An ally-under-attack story that ends because someone left must say who left, not "The matter passed."
const {runtime}=require("./long-career-continuity.cjs");
const assert=require("node:assert/strict");
const g=runtime(process.argv[2]||"desktop-preview");
g(`render=()=>{};startFresh();newGame({st:"OH",pt:"D",sd:42,nm:"Ally QA",start:"office",age:40,se:"safe"});MN.on=0;G.intro=0;G.sx||sxInit&&sxInit();for(let i=0;i<2;i++){G.cap=3;tick(1)}`);
const end=mode=>g(`(()=>{const ch=pch(),m=members(ch).find(x=>!x.P),other=Object.keys(CHN).find(c=>c!=ch&&members(c).length&&!members(c).includes(m));
 const s=sxMake("ald",G.home,{a:{k:"p",id:m.id}},{ch:${mode=="me"?"ch":"other"},why:"a vote",st:0},"test",{her:"",dis:""});
 ${mode=="me"?"const was=G.off;G.off=-1;":""}
 STY.ald.step(s);${mode=="me"?"G.off=was;":""}
 return G.sx.hist.find(h=>h.id===s.id).out+"|"+m.nm})()`);
const a=end("them").split("|"),b=end("me").split("|");
assert.equal(a[0],`${a[1]} left the chamber before the fight was settled.`,a[0]);
assert.equal(b[0],`You left the legislature before ${b[1]}’s fight was settled.`,b[0]);
console.log("Ally ending checks passed:",a[0],"/",b[0]);
