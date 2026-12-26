"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {runtime,ROOT}=require("./lib/desktop-runtime.js");
function controlled(fiscal,policy){
 const estimate=fiscal.slice(fiscal.indexOf("function fedNet("),fiscal.indexOf("// federal bills are written"));
 const enact=policy.split("\n").find(l=>l.startsWith("const FTK="));
 const setup=`const cl=(v,a,b)=>Math.max(a,Math.min(b,v)),G={S:{},F:{dfx:1,gdp:1000,cons:0},home:"OH"};
 const h0=()=>G.S.OH,natView=()=>({pop:Object.values(G.S).reduce((a,s)=>a+s.pop,0)}),
 PROV={sp:{stat:(s,p)=>p.d}},y=s=>s.income,FB={inc:1,corp:1,exc:1},FSH={def:.03};`;
 const exercise=`const cases=[];
 const grant=d=>({t:"sp",k:"edu",d});
 const scenarios=[
  ["normal",[100,100],[grant(25)]],
  ["upper",[170,170],[grant(50)]],
  ["lower",[50,50],[grant(-25)]],
  ["partial",[165,70],[grant(20)]],
  ["mixed cut",[55,100],[grant(-20)]],
  ["sequential",[160,165],[grant(20),grant(20),grant(-5)]],
  ["independent categories",[170,170],[grant(50),{t:"sp",k:"hlt",d:12}]],
  ["grant and revenue",[170,170],[grant(50),{t:"tax",k:"inc",d:.4}]],
  ["tax control",[100,100],[{t:"tax",k:"inc",d:.4}]],
  ["defense control",[100,100],[{t:"defense",d:10}]]
 ];
 for(const [name,initial,p] of scenarios)for(const replay of [false,true]){
  G.S=Object.fromEntries(["OH","TX"].map((id,i)=>[id,{id,pop:i?30:12,fg:{edu:initial[i],hlt:100},fg0:{edu:100,hlt:100},ftx:{inc:20},income:50}]));
  if(replay)G.S=JSON.parse(JSON.stringify(G.S));
  const before=JSON.stringify(G),b={p},actual=fedNet(b),again=fedNet(b),copy=JSON.parse(JSON.stringify(G.S)),pop=42;
  for(const s of Object.values(copy))for(const v of p)apF(s,v,1);
  let expected=0;
  for(const [id,s] of Object.entries(G.S)){
   const next=copy[id];
   expected+=s.pop/pop*(Object.keys(s.fg).reduce((a,k)=>a+next.fg[k]-s.fg[k],0)-(next.ftx.inc-s.ftx.inc)*s.income/100);
  }
  if(name==="defense control")expected=.03*1000*.1*1000/pop;
  cases.push({name:name+" replay="+replay,actual,expected,ok:Math.abs(actual-expected)<1e-9&&actual===again&&JSON.stringify(G)===before});
 }
 return cases;`;
 return new Function([setup,enact,estimate,exercise].join("\n"))();
}
for(const row of controlled(fs.readFileSync(path.join(ROOT,"src","fiscal.js"),"utf8"),fs.readFileSync(path.join(ROOT,"src","policy.js"),"utf8")))test(row.name,()=>assert.ok(row.ok,JSON.stringify(row)));
for(const [st,pt,sd] of [["OH","D",42],["TX","R",43]])test("seeded "+st+" federal grant estimate and save/reload",()=>{
 const run=runtime(ROOT);
 run("render=()=>{};startFresh();newGame(__qaData);MN.on=0;G.intro=0",{st,pt,sd,nm:"Federal grant QA",start:"citizen",age:45,se:"comp"});
 run('for(const s of Object.values(G.S))s.fg.edu=1.7*s.fg0.edu;');
 const saved=run("saveText()");
 const probe=()=>JSON.parse(run('(()=>{const before=JSON.stringify(G.S),r=R,p=[{t:"sp",k:"edu",d:50}],cost=fedNet({p}),cut=fedNet({p:[{t:"sp",k:"edu",d:-10}]});return JSON.stringify({cost,cut,unchanged:before===JSON.stringify(G.S),rng:r===R})})()'));
 const first=probe();assert.equal(first.cost,0);assert.ok(first.cut<0);assert.equal(first.unchanged,true);assert.equal(first.rng,true);
 assert.equal(run("loadText(__qaData)",saved),true);assert.deepEqual(probe(),first);
});
