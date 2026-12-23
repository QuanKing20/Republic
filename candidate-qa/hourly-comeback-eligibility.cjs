"use strict";
// Run: node candidate-qa/hourly-comeback-eligibility.cjs desktop-preview
// Uses the desktop runtime modules and seeded NPC fixtures; no browser or mocked vote function.
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=process.argv[2]||"desktop-preview";
const modules=["util","data","helpers","politics","congress","office","art","world","calendar","mind","campaign"];
const suite=function suite(){
 const results=[];function test(n,f){try{if(!f())throw Error("assertion failed");results.push([n,true])}catch(e){results.push([n,false,String(e)])}}
 function fixture(st,p,seed,former){
  const opp=p==="D"?"R":"D",dl=p==="D"?45:-45;
  G={home:st,S:{[st]:{lean:dl}},n:{q:7,pp:p,mood:0},pid:10,leg:[],sen:[],USH:[],USS:[],pool:{},me:{id:0,P:1,p:opp},ld:{}};R=seed;IX=null;cbcReset();
  const m=Object.assign(nmem(dl,p),{amb:.99,yrs:4,cash:300,rsk:.9,hi:1,st}),inc=Object.assign(nmem(dl,opp),{yrs:5,st,sc:1}),seat=Object.assign(nmem(dl,opp),{st});
  G.sen=[inc];G.USH=[seat];if(former){m.out={q:1,how:"defeated"};m.lv="SH";G.pool[m.id]=m}else G.leg=[m];
  G.camp={yr:2028,ph:"gen",k:"ush",seat,nom:{[p]:m,[opp]:G.me},hop:{[p]:[m],[opp]:[G.me]},ind:null};
  return{m,inc,seat,p,opp,st};
 }
 for(const [st,p,seed] of [["OH","D",42],["TX","R",43]]){
  test(st+" live nominee cannot challenge another seat",()=>{const {m,inc}=fixture(st,p,seed,false);return mdChallenger("SS",p,inc)?.w!==m});
  test(st+" live nominee cannot enter another open-seat primary",()=>{const {m,inc}=fixture(st,p,seed,false);return nominee("SS",p,inc,inc).w!==m});
  test(st+" cached comeback nomination is reserved",()=>{const {m}=fixture(st,p,seed,true),C=G.camp;G.camp=null;const warm=comebacks(p,"SS",st).includes(m);G.camp=C;const blocked=!comebacks(p,"SS",st).includes(m);G.camp.dead=1;return warm&&blocked&&comebacks(p,"SS",st).includes(m)});
  test(st+" actual chamber election never seats active rival",()=>{let chosen=0;for(let s=seed;s<seed+32;s++){const {m}=fixture(st,p,s,true);chamberRace("SS",()=>0,p,()=>true);if(G.sen.includes(m))chosen++}if(chosen)throw Error("rival won unrelated seat in "+chosen+"/32 seeds");return true});
  test(st+" phase, independent, and incumbent reservations",()=>{const {m,seat}=fixture(st,p,seed,false),C=G.camp;C.ph="prim";C.nom={D:null,R:null};const primary=contested(m)&&contested({...m});C.ph="gen";const eliminated=!contested(m);C.ind=m;const independent=contested(m);C.ind=null;return primary&&eliminated&&independent&&contested(seat)&&!contested(G.me)});
  test(st+" released and future campaigns preserve ordinary selection",()=>{const {m,inc}=fixture(st,p,seed,false);G.camp.yr=2029;const a=mdChallenger("SS",p,inc)?.w===m;G.camp.yr=2028;G.camp.dead=1;return a&&mdChallenger("SS",p,inc)?.w===m});
  test(st+" serialized replay preserves candidates, RNG and results",()=>{fixture(st,p,seed,true);campInit();const before=JSON.stringify({G,R});function go(){chamberRace("SS",()=>0,p,()=>true);return JSON.stringify({G,R})}const a=go();const saved=JSON.parse(before);G=saved.G;R=saved.R;IX=null;cbcReset();campInit();const b=go();return a===b});
 }
 return results;
};
const source=modules.map(n=>fs.readFileSync(path.join(root,"src",n+".js"),"utf8")).join("\n");
const results=vm.runInNewContext(source+"\n("+suite.toString()+")()",{});
for(const [name,ok,error] of results)console.log((ok?"PASS ":"FAIL ")+name+(error?": "+error:""));
console.log(results.filter(x=>x[1]).length+"/"+results.length);
if(results.some(x=>!x[1]))process.exitCode=1;
