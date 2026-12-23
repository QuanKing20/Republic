"use strict";
// Actual desktop simulation, isolated state fixtures. Policy deadline = end of target calendar year.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=process.argv[2]||"desktop-preview", read=p=>fs.readFileSync(path.join(root,"src",p),"utf8");
const hn=read("politics.js").split("\n").find(x=>x.startsWith("const hn="));
const suite=function suite(){
 let pass=0,fail=0;
 function check(name,fn){try{fn();pass++;console.log("PASS "+name)}catch(e){fail++;console.log("FAIL "+name+": "+e.message)}}
 const fixture=(id,pop,law=true)=>{R=42;G={n:{q:0},home:id,me:{p:"D"},S:{},sx:null};const s={id,pop,sh:0,res:500};G.S[id]=s;enInit(s);s.px={};if(law){const p={kind:"coal",yr:2028};assert.equal(PROV.estd.val(p,{}),null);PROV.estd.tk(s,{p,start:0},s.px)}jobDeltas.length=0;headlines.length=0;return s};
 const step=(s,q)=>{G.n.q=q;enStep(s,G.n);enTick();assert([s.en.p,s.en.rm,s.en.co2,s.en.c.coal].every(Number.isFinite));};
 for(const [id,pop] of [["OH",11.8],["TX",30.5]]){
 check(id+" statutory retirement and zero coal generation next quarter",()=>{const s=fixture(id,pop);let previous=s.en.c.coal;for(let q=0;q<8;q++){step(s,q);assert(s.en.c.coal<=previous);previous=s.en.c.coal}assert.equal(s.en.c.coal,0);step(s,8);assert.equal(s.en.g.coal,0);assert.equal(s.en.c.coal,0)});
 check(id+" emergency hold cannot defeat statutory deadline",()=>{const s=fixture(id,pop);s.en.hold=12;step(s,7);assert.equal(s.en.c.coal,0)});
 check(id+" unfinished coal construction cannot reopen capacity at deadline",()=>{const s=fixture(id,pop);const j=enStart(s,"coal",.5,"util","previous authorization");j.st="build";j.tb=1;j.tb0=4;j.spent=j.cost*.75;step(s,7);assert.equal(s.en.c.coal,0);assert(!s.en.pj.some(x=>x.src==="coal"));assert(jobDeltas.some(x=>x<0));assert(headlines.some(x=>x.includes("cancelled")))});
 check(id+" no statutory retirement without law",()=>{const s=fixture(id,pop,false),before=s.en.c.coal;step(s,7);assert(s.en.c.coal>before*.95)});
 check(id+" deterministic post-deadline replay",()=>{let s=fixture(id,pop);for(let q=0;q<6;q++)step(s,q);const saved=JSON.stringify(G),rng=R;for(let q=6;q<10;q++)step(s,q);assert.equal(s.en.c.coal,0);const final=JSON.stringify(G),endR=R;G=JSON.parse(saved);R=rng;s=G.S[id];for(let q=6;q<10;q++)step(s,q);assert.equal(JSON.stringify(G),final);assert.equal(R,endR)});
 }
 console.log(pass+"/"+(pass+fail)+" passed");return fail;
};
const stub='const PROV={},PARSERS=[];const sn=x=>x;const news=(t)=>headlines.push(t),alog=()=>{},sxGov=()=>null,sxJobs=(id,k,v)=>jobDeltas.push(v);';
const source=read("util.js")+"\n"+hn+"\n"+stub+"\n"+read("energy.js")+"\n"+suite.toString()+"\nreturn suite();";
process.exitCode=new Function("assert","jobDeltas","headlines",source)(assert,[],[])?1:0;
