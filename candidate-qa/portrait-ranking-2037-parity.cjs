"use strict";
// Exact comparator reversal tests only the performance patch, not other runtime changes.
const vm=require("node:vm"),fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {createHash}=require("node:crypto");
const oldRank=`// Score each eligible identity once per person, not on every comparison.
   // Retain the precise arithmetic, lexical tie break and original objects.
   choices.set(id,PFL.filter(e=>!blocked.has(e.i)&&pfCompatible(a,e))
    .map(e=>({e,c:pfCost(a,e)+pfHash(id,e.i)*.9}))
    .sort((x,y)=>x.c-y.c||x.e.i.localeCompare(y.e.i)).map(x=>x.e));`;
const original=`choices.set(id,PFL.filter(e=>!blocked.has(e.i)&&pfCompatible(a,e)).sort((x,y)=>
    pfCost(a,x)+pfHash(id,x.i)*.9-(pfCost(a,y)+pfHash(id,y.i)*.9)||x.i.localeCompare(y.i)));`;
function baseline(s){assert.equal(s.split(oldRank).length,2,"exact patch anchor");return s.replace(oldRank,original)}
// Runs in a live game global scope; synthetic catalog entries are metadata only.
// Restore the true catalog and save before returning. No fake image rendered.
function exercise({st,pt,sd,count}){
 const realRender=render;render=()=>{};
 try{
  startFresh(); const t0=performance.now();newGame({st,pt,sd,nm:"Ranking QA",start:"office",age:30});const startup=performance.now()-t0;
  const real=PFL.slice(),fixture=JSON.stringify(G),rng=R,realMap=JSON.stringify(G.pf75);
  if(count<real.length)throw Error("catalog too small");
  const images=real.concat(Array.from({length:count-real.length},(_,i)=>({...real[i%real.length],i:"benchPortrait"+i,n:7,b:[0,1,2,3,4,5,6]})));
  const reset=()=>{PFL=images;G=JSON.parse(fixture);IX=null;R=rng;G.pf75=null;G.pf={};pfPick.memo.clear()};
  reset();const start=performance.now(),stats=pid75Sync("benchmark"),elapsed=performance.now()-start;
  const map=JSON.stringify(G.pf75),saved=saveText(),rngSame=R===rng;
  const t=performance.now();pid75Sync("benchmark");const resync=performance.now()-t;
  const stable=map===JSON.stringify(G.pf75)&&R===rng;
  // Save/load with the actual catalog only; synthetic IDs cannot escape fixture.
  PFL=real;G=JSON.parse(fixture);IX=null;R=rng;pfPick.memo.clear();const actual=saveText();
  const reload=loadText(actual)&&JSON.stringify(G.pf75)===realMap&&R===rng;
  return {st,pt,sd,count,startup,elapsed,resync,map,realMap,stats,rngSame,stable,reload,saved};
 }finally{render=realRender}
}
function compare(a,b){
 for(const k of ["map","realMap","saved","stats"])assert.deepEqual(a[k],b[k],k);
 for(const v of [a,b]){assert.ok(v.rngSame&&v.stable&&v.reload,"RNG/identity/real save parity");assert.equal(v.stats.gaps,0);assert.equal(v.stats.library,v.count);if(v.count===1000){assert.equal(v.stats.distinct,v.stats.roster);assert.equal(v.stats.sharedPeople,0)}}
 const digest=createHash("sha256").update(b.map).digest("hex");
 return {st:b.st,pt:b.pt,seed:b.sd,catalog:b.count,roster:b.stats.roster,gaps:b.stats.gaps,distinct:b.stats.distinct,oldMs:a.elapsed,newMs:b.elapsed,oldStartup:a.startup,newStartup:b.startup,oldResync:a.resync,newResync:b.resync,digest,exact:true};
}
function load(root,old){
 const noop=()=>{},node={style:{setProperty:noop},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},setAttribute:noop,removeAttribute:noop,getAttribute:()=>null,addEventListener:noop,querySelector:()=>null,querySelectorAll:()=>[],appendChild:noop,append:noop};
 const ctx=vm.createContext({MutationObserver:class {observe(){} disconnect(){}},console,URL,URLSearchParams,TextEncoder,TextDecoder,structuredClone,performance,location:{search:"?pid75=1&ch102=1&ch80=1&ch57cat=1&ch92=1",protocol:"http:",href:"http://localhost/"},document:{documentElement:node,body:node,addEventListener:noop,getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>({...node})},localStorage:{getItem:()=>null,setItem:noop,removeItem:noop},setTimeout:noop,clearTimeout:noop,requestAnimationFrame:noop,addEventListener:noop,innerWidth:1600,innerHeight:1000,navigator:{},matchMedia:()=>({matches:false,addListener:noop,addEventListener:noop})});ctx.window=ctx;
 for(const m of fs.readFileSync(path.join(root,"index.html"),"utf8").matchAll(/<script src="([^"]+)"/g)){if(["src/main.js","src/install.js"].includes(m[1]))continue;let s=fs.readFileSync(path.join(root,m[1]),"utf8");if(old&&m[1]==="src/pid75.js")s=baseline(s);vm.runInContext(s,ctx,{filename:m[1]})}
 return cfg=>JSON.parse(vm.runInContext("JSON.stringify(("+exercise.toString()+")("+JSON.stringify(cfg)+"))",ctx));
}
const fixtures=[{st:"OH",pt:"D",sd:7,count:222},{st:"OH",pt:"D",sd:7,count:500},{st:"OH",pt:"D",sd:7,count:1000},{st:"AL",pt:"R",sd:95,count:1000},{st:"CA",pt:"D",sd:71,count:1000}];
module.exports={baseline,exercise,compare,fixtures};
if(require.main===module){const root=path.resolve(process.argv[2]||"desktop-preview"),rows=[];for(const f of fixtures){const a=load(root,true)(f),b=load(root,false)(f);const row=compare(a,b);rows.push(row);console.log("PARITY",JSON.stringify(row))}if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify(rows,null,2));console.log("PASS exact allocation, real save reload and RNG for all "+rows.length+" fixtures")}
