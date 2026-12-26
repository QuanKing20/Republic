"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {runtime,ROOT}=require("./lib/desktop-runtime.js");
function controlled(contest,politics){
 const rules=contest.split("\n").filter(s=>/^(const winP=|function tieDraw\(|function stRes\()/.test(s)).join("\n");
 const hash=politics.split("\n").find(s=>s.startsWith("const hn="));
 if(!hash||rules.split("\n").length!==3)throw Error("missing production functions");
 return new Function(hash+"\n"+rules+"\n"+ 
  "const shareOf=(C,o)=>({V:C.shares,sh:C.shares.D*100});"+
  "return (C,id,dl)=>({actual:stRes(C,id,dl).w,expected:tieDraw(C,C.shares)||winP(C.shares)});")();
}
function cases(run){
 const out=[];
 for(const [name,shares] of Object.entries({DR:{D:.5,R:.5,I:0},DI:{D:.45,R:.1,I:.45},RI:{D:.1,R:.45,I:.45},all:{D:1/3,R:1/3,I:1/3},normal:{D:.51,R:.49,I:0},ranked:{D:.5,R:.5,I:0,w:"D"}}))
 for(let id=1;id<=12;id++){
  const C={id,yr:2028,shares},before=JSON.stringify(C),a=run(C,"NE",0),b=run(JSON.parse(before),"DC",78);
  out.push({name:name+" "+id,ok:a.actual===a.expected&&a.actual===b.actual&&JSON.stringify(C)===before,actual:a.actual,expected:a.expected});
 }
 return out;
}
const probe=controlled(fs.readFileSync(path.join(ROOT,"src","contest.js"),"utf8"),fs.readFileSync(path.join(ROOT,"src","politics.js"),"utf8"));
for(const row of cases(probe))test(row.name,()=>assert.ok(row.ok,JSON.stringify(row)));

for(const [st,pt,sd] of [["OH","D",42],["TX","R",43]])test("seeded "+st+" presidential electoral ties and save/reload",()=>{
 const run=runtime(ROOT);
 run("render=()=>{};startFresh();newGame(__qaData);MN.on=0;G.intro=0",{st,pt,sd,nm:"Electoral tie QA",start:"citizen",age:45,se:"comp"});
 const saved=run("saveText()");
 const observe=()=>JSON.parse(run('JSON.stringify((()=>{const original=shareOf,before=R;try{const C={id:2,k:"pres",yr:2028,nom:{D:{id:1},R:{id:2}},ind:null};const tied={D:.5,R:.5,I:0};shareOf=(C,o)=>{const V=o.st==="NE"||o.st==="DC"?tied:{D:.4,R:.6,I:0};return{V,sh:V.D*100,P:[]}};const result=resolve(C);return{ne:result.st.NE.w,neEV:result.st.NE.ev,dc:result.st.DC.w,oh:result.st.OH.w,ev:result.ev,w:result.w,expected:tieDraw(C,tied),pure:R===before};}finally{shareOf=original}})())'));
 const first=observe();
 assert.equal(first.expected,"D");assert.equal(first.ne,"D");assert.equal(first.dc,"D");assert.equal(first.oh,"R");
 assert.deepEqual(first.neEV,{D:5,R:0,I:0});assert.equal(first.ev.D,8);assert.equal(first.ev.R,530);assert.equal(first.w,"R");assert.equal(first.pure,true);
 assert.equal(run("loadText(__qaData)",saved),true);assert.deepEqual(observe(),first);
});
