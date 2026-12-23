"use strict";
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=process.argv[2]||"desktop-preview";
const source=["util","pack","data","helpers","parser","policy","economy","econ","justice"].map(x=>fs.readFileSync(path.join(root,"src",x+".js"),"utf8")).join("\n");
const results=vm.runInNewContext(source+"\n("+function suite(){
 const checks=[];function check(n,f){try{if(!f())throw Error("assertion");checks.push([n,true])}catch(e){checks.push([n,false,String(e)])}}
 function alog(){}function sn(s){return s}
 for(const [home,seed] of [["OH",42],["TX",43]]){
  function setup(){R=seed;G={home,off:1,me:{id:0,p:"D"},n:{q:0},S:{},lid:1};const s=G.S[home]=mk(RAW.split(",").find(a=>a.startsWith(home+":")));jxInit(s);return s}
  function law(s,text,q=G.n.q){const r=parse(text,s,false);if(r.bad.length||r.P.length!==1)throw Error(JSON.stringify(r.bad));return enact(s,{t:text,p:r.P,dl:r.dl},text,q)}
  function fixture(floor=true){const s=setup(),J=s.jx,close=Math.floor(J.cap0*.4),L=law(s,"close "+close+" prison beds for 2 quarters starting in 1 quarter");if(floor){law(s,"close "+close+" prison beds");law(s,"close "+close+" prison beds");}const before=J.cap;G.n.q=1;sched(s,1);return{s,J,L,before,close}}
  check(home+" delayed closure clipped to one bed restores original remaining capacity",()=>{const {s,J,L,before}=fixture();if(J.cap!==1||before<=1)return false;G.n.q=3;sched(s,3);return J.cap===before&&L.st==="expired"});
  check(home+" packed reload and repeal preserve only actually closed beds",()=>{const {s,J,L,before}=fixture(),snap=packText(JSON.stringify({G,R}));const run=()=>{const live=G.S[home];repealLaw(live,L.id);const once=JSON.stringify({G,R});repealLaw(live,L.id);if(live.jx.cap!==before||JSON.stringify({G,R})!==once)return null;return once};const a=run(),p=JSON.parse(unpackText(snap));G=p.G;R=p.R;return !!a&&a===run()});
  check(home+" reactivation recalculates actual closure",()=>{const {s,J,L,before,close}=fixture(),it=L.items[0];PROV.prison.off(s,it);if(J.cap!==before)return false;J.cap=close+20;PROV.prison.on(s,it);if(J.cap!==20)return false;PROV.prison.off(s,it);return J.cap===close+20});
  check(home+" ordinary closure unchanged",()=>{const {s,J,L,before,close}=fixture(false);if(J.cap!==before-close)return false;G.n.q=3;sched(s,3);return J.cap===before&&L.st==="expired"});
  check(home+" fully clipped new closure cannot create new beds on repeal",()=>{const s=setup(),close=Math.floor(s.jx.cap0*.3);s.jx.cap=1;const L=law(s,"close "+close+" prison beds");repealLaw(s,L.id);return s.jx.cap===1});
  check(home+" construction still opens beds exactly once after two years",()=>{const s=setup(),n=Math.floor(s.jx.cap0*.2),cap=s.jx.cap,L=law(s,"build "+n+" prison beds");G.n.q=L.items[0].end;sched(s,G.n.q);sched(s,G.n.q);return s.jx.cap===cap+n&&L.st==="expired"});
 }
 return checks;
}.toString()+")()",{TextEncoder,TextDecoder,alog:()=>{},sn:s=>s});
for(const [n,ok,e] of results)console.log((ok?"PASS ":"FAIL ")+n+(e?" — "+e:""));
console.log(results.filter(x=>x[1]).length+"/"+results.length);if(results.some(x=>!x[1]))process.exitCode=1;
