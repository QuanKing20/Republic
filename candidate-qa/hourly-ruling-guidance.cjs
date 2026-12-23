"use strict";
const {runtime}=require("./long-career-continuity.cjs");
const assert=require("node:assert/strict");
const g=runtime(process.argv[2]||"desktop-preview");
g(`render=()=>{};startFresh();newGame({st:"OH",pt:"D",sd:42,nm:"Ruling QA",start:"office",age:35});MN.on=0;G.intro=0;G.sx||sxInit&&sxInit()`);
// Build a real enjoined law so the story's follow-up stays live.
const run=(wind,b0=2)=>JSON.parse(g(`(()=>{const S=G.S[G.home];const L={id:9901,q:G.n.q,title:"Test Aid Act",items:[{st:"enj",p:{k:"x"}}]};S.laws=(S.laws||[]).concat([L]);
 const a=G.ex.ag.S[0];const s=sxMake("crt",G.home,{a:{k:"a",id:a.id,l:"S"},g:{k:"g",id:"tpa"}},{lid:9901,law:"Test Aid Act",fed:false,desc:"x",cost:1,mode:"enj"},"t",{her:"",dis:""});
 a.bk=${b0};if(${wind}){s.d.wd=1;a.bk=Math.max(0,a.bk-5)}
 for(let i=0;i<5&&s.open;i++){G.n.q++;STY.crt.step(s)}
 return JSON.stringify({open:s.open,bk:a.bk,out:G.sx.hist[0]&&G.sx.hist[0].out})})()`));
const idle=run(0),guided=run(1);
assert.ok(idle.bk>2.5,"unattended ruling must grow the agency backlog: "+idle.bk);
assert.match(idle.out,/^With no guidance, enrollees waited and the .+ backlog grew by \d+ to \d+ unresolved cases\.$/,idle.out);
assert.match(guided.out,/^Agencies adjusted under your transition guidance; .+ has \d+ unresolved cases\.$/,guided.out);
assert.ok(guided.bk<idle.bk,"guidance must leave a smaller backlog");
const hi=run(0,9.5);assert.ok(hi.bk<=10,"growth from an unattended ruling must stop at a backlog of 10: "+hi.bk);
console.log("Ruling guidance checks passed:",idle.out,"|",guided.out);
