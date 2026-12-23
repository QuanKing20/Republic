"use strict";
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=process.argv[2]||"desktop-preview";
const source=["util","pack","data","helpers","parser","policy","economy","econ"].map(x=>fs.readFileSync(path.join(root,"src",x+".js"),"utf8")).join("\n");
const results=vm.runInNewContext(source+"\n("+function suite(){
 const checks=[];const eq=(a,b)=>Math.abs(a-b)<1e-10;
 function check(n,f){try{if(!f())throw Error("assertion");checks.push([n,true])}catch(e){checks.push([n,false,String(e)])}}
 for(const [home,seed] of [["OH",42],["TX",43]]){
 const setup=()=>{R=seed;G={home,off:4,me:{id:0,p:"D"},n:{q:0},S:{},F:{dfx:.55},lid:1};return G.S[home]=mk(RAW.split(",").find(a=>a.startsWith(home+":")))};
 function law(s,line){const r=parse(line+" for 2 quarters starting in 1 quarter",s,true);if(r.bad.length||r.P.length!==1)throw Error(JSON.stringify(r.bad));return enact(s,{p:r.P,dl:r.dl},"[Federal] Defense appropriation",G.n.q,1)}
 function tick(q){G.n.q=q;sched(G.S[home],q)}
 for(const [name,start,line,applied] of [["cut at fiscal floor",.55,"cut defense spending by 20 percent",.55],["small raise below law floor",.55,"raise defense spending by 5 percent",.5775],["raise across law floor",.58,"raise defense spending by 20 percent",.696],["ordinary reduction",1,"cut defense spending by 20 percent",.8]]){
  check(home+" "+name+" activation/expiry",()=>{const s=setup();G.F.dfx=start;const L=law(s,line);tick(1);if(!eq(G.F.dfx,applied))return false;tick(3);return eq(G.F.dfx,start)&&L.st==="expired"});
  check(home+" "+name+" packed reload/repeal",()=>{const s=setup();G.F.dfx=start;const L=law(s,line);tick(1);const data=JSON.parse(unpackText(packText(JSON.stringify({G,R}))));G=data.G;R=data.R;repealLaw(G.S[home],L.id);return eq(G.F.dfx,start)});
 }
 check(home+" later fiscal reduction survives repeal of a boost",()=>{const s=setup();G.F.dfx=1;const L=law(s,"raise defense spending by 20 percent");tick(1);G.F.dfx=.55;repealLaw(s,L.id);return eq(G.F.dfx,.55)});
 }
 return checks;
}.toString()+")()",{TextEncoder,TextDecoder});
for(const [n,ok,e] of results)console.log((ok?"PASS ":"FAIL ")+n+(e?" — "+e:""));
console.log(results.filter(x=>x[1]).length+"/"+results.length);if(results.some(x=>!x[1]))process.exitCode=1;
