"use strict";
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=process.argv[2]||"desktop-preview";
const source=["util","pack","data","helpers","parser","policy","economy","econ"].map(x=>fs.readFileSync(path.join(root,"src",x+".js"),"utf8")).join("\n");
const results=vm.runInNewContext(source+"\n("+function suite(){
 const checks=[];function check(n,f){try{if(!f())throw Error("assertion");checks.push([n,true])}catch(e){checks.push([n,false,String(e)])}}
 for(const [home,seed] of [["OH",42],["TX",43]])for(const [direction,delta,cap] of [["cut",12.75,7.25],["raise",10,30]])for(const federal of [false,true]){
  const tag=home+" "+direction+(federal?" federal":" state");
  const setup=()=>{R=seed;G={home,off:federal?4:1,me:{id:0,p:"D"},n:{q:0},S:{},lid:1};for(const st of [home,home==="OH"?"TX":"OH"]){const s=G.S[st]=mk(RAW.split(",").find(a=>a.startsWith(st+":")));s.mw=20}return G.S[home]};
  const enactAll=(s,text)=>{const r=parse(text,s,federal);if(r.bad.length||r.P.length!==1)throw Error(JSON.stringify(r.bad));const fid=G.lid;return (federal?Object.values(G.S):[s]).map(st=>enact(st,{t:text,p:r.P,dl:r.dl},(federal?"[Federal] ":"")+text,G.n.q,fid))};
  const all=()=>federal?Object.values(G.S):[G.S[home]],at=val=>all().every(s=>s.mw===val),q=n=>{G.n.q=n;for(const s of Object.values(G.S))sched(s,n)};
  const base=direction==="raise"?"raise":"cut",line=base+" the minimum wage by $"+delta;
  function both(){const s=setup(),L=enactAll(s,line+" for 2 quarters starting in 1 quarter");enactAll(s,line);if(!at(cap))throw Error("intervening law not applied");return L};
  check(tag+" delayed activation cannot exceed parser range",()=>{const L=both();q(1);return at(cap)&&L.every(l=>l.st==="active")});
  check(tag+" expiration does not erase intervening law",()=>{const L=both();q(1);q(3);return at(cap)&&L.every(l=>l.st==="expired")});
  check(tag+" save/reload and repeal do not erase intervening law",()=>{both();q(1);const snap=packText(JSON.stringify({G,R}));const v=JSON.parse(unpackText(snap));G=v.G;R=v.R;for(const s of all())repealLaw(s,s.laws[0].id);return at(cap)});
  check(tag+" ordinary valid temporary wage law retains prior behavior",()=>{const s=setup();enactAll(s,line+" for 2 quarters starting in 1 quarter");q(1);if(!at(cap))return false;q(3);return at(20)});
 }
 return checks;
}.toString()+")()",{TextEncoder,TextDecoder});
for(const [n,ok,e] of results)console.log((ok?"PASS ":"FAIL ")+n+(e?" — "+e:""));
console.log(results.filter(x=>x[1]).length+"/"+results.length);if(results.some(x=>!x[1]))process.exitCode=1;
