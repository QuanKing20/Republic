"use strict";
// Compare two exact desktop-preview directories. VM only: no rendering, worker or browser timing.
// node tools/qa/play/ch155-performance.cjs /path/base/desktop-preview /path/candidate/desktop-preview [legacy|simulation] [reverse]
const {previewLoader}=require("./preview-load.js");
const {performance}=require("node:perf_hooks"),crypto=require("node:crypto"),assert=require("node:assert/strict");
const [base,candidate,mode="simulation",order="forward"]=process.argv.slice(2);
assert.ok(base&&candidate&&["legacy","simulation"].includes(mode)&&["forward","reverse"].includes(order),"supply two preview directories, mode and optional order");
const legacy=mode==="legacy",reverse=order==="reverse";
const loaders=[previewLoader(base),previewLoader(candidate)],times=[[],[]],pack=[[],[]];
const cases=[["OH",21],["TX",32],["MA",43]];
for(const [st,seed] of reverse?cases.reverse():cases){
 const g=loaders.map(load=>load());
 for(const x of g)x.run("newGame({st:"+JSON.stringify(st)+",pt:'D',sd:"+seed+",nm:'Performance QA',start:'office',age:45});G.intro=0;MN.on=0;render=function(){}");
 for(let q=0;q<12;q++){
  for(const k of ((q%2===0)!==reverse?[0,1]:[1,0])){
   const t=performance.now();g[k].run("tick("+(legacy?"":"true")+");try{if(G.en&&!G.en.seen){enSkip();enClose()}}catch(e){}");times[k].push(performance.now()-t);
  }
  const texts=g.map(x=>x.run("saveText()"));assert.equal(texts[0],texts[1],"simulation drift "+st+" quarter "+q);
  if(legacy){const saves=g.map(x=>x.run("slotRaw('A')"));assert.equal(saves[0],saves[1],"packed drift "+st+" quarter "+q)}
 }
 if(legacy)for(const k of (reverse?[1,0]:[0,1])){g[k].run("packText(saveText())");for(let j=0;j<5;j++){const t=performance.now();g[k].run("packText(saveText())");pack[k].push(performance.now()-t)}}
 console.log(st,"12 quarters exact",crypto.createHash("sha256").update(g[0].run("saveText()")).digest("hex"));
}
const stats=a=>{const s=a.slice().sort((a,b)=>a-b);return {n:s.length,p50:s[Math.floor((s.length-1)*.5)].toFixed(2),p95:s[Math.ceil(s.length*.95)-1].toFixed(2)}};
console.log(JSON.stringify({node:process.version,mode,order,tick:times.map(stats),...(legacy?{pack:pack.map(stats)}:{})}));
