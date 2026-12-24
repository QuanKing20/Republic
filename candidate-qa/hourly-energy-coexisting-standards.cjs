"use strict";
 // Run: node candidate-qa/hourly-energy-coexisting-standards.cjs desktop-preview
 const modules=["util","politics","energy","pack"];
 const suite=function(){
 const results=[],controls=[],metrics=[];const eq=(a,b)=>{if(a!==b)throw Error(JSON.stringify(a)+" != "+JSON.stringify(b))};const ok=(v,m)=>{if(!v)throw Error(m||"assertion failed")};function check(name,f){try{f();results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:String(e)})}}
 const coal={kind:"coal",yr:2028},cut={kind:"cut",yr:2028,pct:100};
 for(const [id,pop,seed] of [["OH",11.8,42],["TX",30.5,43]]){
  function fixture(){R=seed;G={n:{q:0},home:id,me:{p:"D"},S:{},sx:null};const s={id,pop,sh:0,res:500};G.S[id]=s;enInit(s);s.px={};return s}
  function tick(s,q,laws){G.n.q=q;s.px={};for(const [p,fed,start] of laws)PROV.estd.tk(s,{p,fed,start:start||0},s.px);enStep(s,G.n);enTick();ok([s.en.p,s.en.lam,s.en.c.coal,s.en.co2].every(Number.isFinite),"nonfinite model")}
  const scenarios=[["state coal federal cut",[[coal,0],[{...cut,yr:2029},1]],7],["state cut federal coal",[[cut,0],[{...coal,yr:2029},1]],11],["two state laws cut first",[[cut,0],[coal,0]],7],["two state laws coal first",[[coal,0],[cut,0]],7]];
  for(const [name,laws,deadline] of scenarios)check(id+" "+name,()=>{const s=fixture();s.en.hold=20;const j=enStart(s,"coal",.5,"util","previous authorization");j.st="build";j.tb=1;j.tb0=4;j.spent=j.cost*.75;s.en.cr=.1;tick(s,deadline,laws);metrics.push({id,name,coal:s.en.c.coal,carbonPrice:s.en.lam,remainingCoalProjects:s.en.pj.filter(x=>x.src==="coal").length});eq(s.en.c.coal,0);ok(s.en.lam>0,"carbon rule ignored");ok(!s.en.pj.some(x=>x.src==="coal"),"coal project survived deadline")});
  for(const [name,laws] of [["no law",[]],["coal alone",[[coal,0]]],["cut alone",[[cut,1]]],["same-kind earliest",[[{...coal,yr:2029},0],[coal,1]]]])check(id+" control "+name,()=>{const s=fixture();for(let q=0;q<=8;q++)tick(s,q,laws);controls.push(JSON.stringify({name,G,R}));if(name==="coal alone"||name==="same-kind earliest")eq(s.en.c.coal,0);if(name==="cut alone")ok(s.en.lam>0);if(name==="no law")ok(s.en.c.coal>0)});
  check(id+" packed reload deterministic and legacy primary",()=>{let s=fixture();tick(s,0,[[coal,0]]);const saved=packText(JSON.stringify({G,R}));const laws=[[coal,0],[cut,1]];function replay(){let ss=G.S[id];for(let q=1;q<=8;q++)tick(ss,q,laws);eq(ss.en.c.coal,0);ok(ss.en.lam>0,"missing carbon rule");return JSON.stringify({G,R})}const first=replay(),z=JSON.parse(unpackText(saved));G=z.G;R=z.R;eq(replay(),first)});
 }
 return {results,controls,metrics}
};
 function run(read){const hn=read("politics").split("\n").find(x=>x.startsWith("const hn="));const stub='const PROV={},PARSERS=[];const sn=x=>x,news=()=>{},alog=()=>{},sxGov=()=>null,sxJobs=()=>{};';return new Function(read("util")+"\n"+read("pack")+"\n"+hn+"\n"+stub+"\n"+read("energy")+"\nreturn ("+suite.toString()+")();")()}
 module.exports=run;
 if(require.main===module){const fs=require("node:fs"),path=require("node:path"),root=process.argv[2]||"desktop-preview";const o=run(m=>fs.readFileSync(path.join(root,"src",m+".js"),"utf8"));for(const x of o.results)console.log((x.pass?"PASS ":"FAIL ")+x.name+(x.error?" — "+x.error:""));console.log(JSON.stringify(o.metrics));console.log(o.results.filter(x=>x.pass).length+"/"+o.results.length+" passed");if(o.results.some(x=>!x.pass))process.exitCode=1;}
