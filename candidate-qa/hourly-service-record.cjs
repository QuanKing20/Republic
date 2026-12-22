"use strict";
// Isolate the actual quarterly service-record transition, before the economy
// and election subsystems run. Controlled seeded snapshots; not full careers.
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict");
const root=process.argv[2]||"desktop-preview";
const read=n=>fs.readFileSync(path.join(root,"src",n+".js"),"utf8");
const a=read("alliance"),sim=read("sim");
const end=a.indexOf("// ---- co-sponsorship"),start=sim.indexOf("function tick(sim)"),stop=sim.indexOf("\n natStep(n);",start);
assert(end>0&&start>=0&&stop>start,"runtime boundaries changed");
const service=a.slice(0,end),tick=sim.slice(start,stop)+"\n}";
const cases=[];
function test(name,fn){try{fn();cases.push([name,true])}catch(e){cases.push([name,false,String(e)])}}
function fixture(home,seed,off=0,yrs=0,seniority=0,sv){
 const me={id:0,P:1,p:home==="OH"?"D":"R",yrs:seniority,nid:20};if(sv)me.sv=sv;
 const ctx=vm.createContext({G:{home,S:{[home]:{}},n:{q:Math.round(yrs*4)},off,yrs,me},R:seed,HL:{},distSync(){},wrTick(){},wrBonds(){},pchron(){},rPower:(x,y)=>Math.pow(x,y)});
 ctx.pch=()=>({0:"SH",3:"SS",4:"USH",5:"USS"}[ctx.G.off]||null);
 vm.runInContext(service+"\n"+tick,ctx);return ctx;
}
const run=(c,n=1)=>{for(let i=0;i<n;i++)vm.runInContext("tick(true)",c)};
const peek=c=>JSON.parse(vm.runInContext("JSON.stringify(svPeek())",c));
const snap=c=>JSON.stringify({G:c.G,R:c.R});
for(const [home,seed] of [["OH",42],["TX",77]]){
 test(home+" initial elected quarter counts once",()=>{const c=fixture(home,seed);run(c);assert.equal(c.G.me.sv.tot,1);assert.equal(peek(c).tot,.25);assert.equal(peek(c).run,.25);assert.equal(c.G.me.yrs,.25);assert.equal(c.R,seed)});
 test(home+" four quarters match total and seniority",()=>{const c=fixture(home,seed);run(c,4);assert.equal(peek(c).tot,c.G.yrs);assert.equal(peek(c).run,1);assert.equal(c.R,seed)});
 test(home+" missing optional legacy record retains prior service",()=>{const c=fixture(home,seed,3,5,2);run(c);assert.equal(peek(c).tot,5.25);assert.equal(peek(c).run,2.25);assert.equal(c.G.me.yrs,2.25)});
 test(home+" first executive quarter counts once",()=>{const c=fixture(home,seed,1);run(c);assert.equal(peek(c).tot,.25);assert.equal(peek(c).run,.25);assert.equal(c.G.me.yrs,0)});
 test(home+" citizen and first elected quarter",()=>{const c=fixture(home,seed,-1);run(c,2);assert.equal(peek(c).tot,0);assert.equal(peek(c).gap,2);c.G.off=0;run(c);assert.equal(peek(c).tot,.25);assert.equal(peek(c).gap,0)});
 test(home+" existing service history remains authoritative",()=>{const c=fixture(home,seed,0,5,2,{tot:21,run:8,gap:0,lq:3,d:1,pc:"SH"});run(c);assert.equal(c.G.me.sv.tot,22);assert.equal(c.G.me.sv.run,9);assert.equal(c.G.me.sv.d,1);assert.equal(c.G.me.sv.lq,3)});
 test(home+" save/reload replay with missing optional field",()=>{const c=fixture(home,seed,0,3,1),raw=snap(c);run(c,3);const expected=snap(c);const d=fixture(home,seed);Object.assign(d,JSON.parse(raw));run(d,3);assert.equal(snap(d),expected);assert.equal(d.R,seed)});
 test(home+" service peek does not write history",()=>{const c=fixture(home,seed,0,5,2),before=snap(c);assert.equal(peek(c).tot,5);assert.equal(snap(c),before)});
}
for(const [name,ok,err] of cases)console.log((ok?"PASS ":"FAIL ")+name+(err?" "+err:""));
console.log(cases.filter(x=>x[1]).length+"/"+cases.length+" passed");
if(cases.some(x=>!x[1]))process.exitCode=1;
