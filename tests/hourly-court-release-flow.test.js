"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {runtime,ROOT}=require("./lib/desktop-runtime.js");
function controlled(source){
 const rules=source.slice(0,source.indexOf("function jBackTxt"));
 return new Function(`
 const cl=(v,a,b)=>Math.max(a,Math.min(b,v)),rPower=Math.pow,G={n:{q:6},S:{},home:"OH"},sn=x=>x;
 let notices=[];const news=(t,b)=>notices.push([t,b]),alog=()=>{};
 `+rules+`
 const cases=[];
 for(const id of ["OH","TX"])for(const order of [false,true])for(const replay of [false,true]){
  let s={id,pop:id==="OH"?11.8:30.5,oth:1500,pov:12,u:4,h:100,mood:0,laws:[]};
  G.S[id]=s;let J=jxInit(s);
  if(order){J.cap=J.inm0*.45;J.over=5;}
  if(replay){s=JSON.parse(JSON.stringify(s));G.S[id]=s;J=s.jx;}
  notices=[];const opening=jsum(J.inm);
  jxStep(s,G.n);
  const closing=jsum(J.inm),gap=opening+.25*(J.adm-J.rel)-closing;
  const ord=J.ord===6;
  cases.push({name:id+" court order="+order+" replay="+replay,ok:Math.abs(gap)<1e-6&&ord===order&&Math.abs(J.oc-closing/J.cap)<1e-10&&notices.length===(order?1:0),gap,closing,adm:J.adm,rel:J.rel,ord,notice:notices[0]||null});
 }
 return cases;`)();
}
for(const row of controlled(fs.readFileSync(path.join(ROOT,"src","justice.js"),"utf8")))test(row.name,()=>assert.ok(row.ok,JSON.stringify(row)));
for(const [st,pt,sd] of [["OH","D",42],["TX","R",43]])test("seeded "+st+" court release conservation and save/reload",()=>{
 const run=runtime(ROOT);
 run("render=()=>{};startFresh();newGame(__qaData);MN.on=0;G.intro=0",{st,pt,sd,nm:"Justice QA",start:"citizen",age:45,se:"comp"});
 run('G.n.q=6;{const s=G.S[G.home],J=s.jx||jxInit(s);J.cap=J.inm0*.45;J.over=5;}');
 const saved=run("saveText()");
 const tick=()=>JSON.parse(run('(()=>{const s=G.S[G.home],J=s.jx,opening=jsum(J.inm);jxStep(s,G.n);return JSON.stringify({gap:opening+.25*(J.adm-J.rel)-jsum(J.inm),ord:J.ord,rel:J.rel,adm:J.adm,closing:jsum(J.inm),oc:J.oc,R})})()'));
 const first=tick();assert.ok(Math.abs(first.gap)<1e-6,JSON.stringify(first));assert.equal(first.ord,6);
 assert.equal(run("loadText(__qaData)",saved),true);
 assert.deepEqual(tick(),first);
 const settled=run("saveText()");
 assert.equal(run("loadText(__qaData)",settled),true);
 assert.equal(run("G.S[G.home].jx.rel"),first.rel);
});
