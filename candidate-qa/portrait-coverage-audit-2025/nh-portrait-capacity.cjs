const vm=require('vm'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
function runtime(root){root=path.resolve(root);
const noop=()=>{},node={style:{setProperty:noop},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},setAttribute:noop,removeAttribute:noop,getAttribute:()=>null,addEventListener:noop,querySelector:()=>null,querySelectorAll:()=>[],appendChild:noop,append:noop};
const ctx=vm.createContext({MutationObserver:class {observe(){} disconnect(){}},console,URL,URLSearchParams,TextEncoder,TextDecoder,structuredClone,performance,location:{search:'?pid75=1&ch102=1&ch80=1&ch57cat=1',protocol:'http:',href:'http://localhost/'},document:{documentElement:node,body:node,addEventListener:noop,getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>({...node})},localStorage:{getItem:()=>null,setItem:noop,removeItem:noop},setTimeout:noop,clearTimeout:noop,requestAnimationFrame:noop,addEventListener:noop,innerWidth:1600,innerHeight:1000,navigator:{},matchMedia:()=>({matches:false,addListener:noop,addEventListener:noop})});ctx.window=ctx;
for(const m of fs.readFileSync(root+'/index.html','utf8').matchAll(/<script src="([^"]+)"/g)){if(['src/main.js','src/install.js'].includes(m[1]))continue;try{vm.runInContext(fs.readFileSync(root+'/'+m[1],'utf8'),ctx,{filename:m[1]})}catch(e){console.error(m[1],e.message);throw e}}
return s=>vm.runInContext(s,ctx);}

const run=runtime(process.argv[2]);run('render=()=>{};startFresh();newGame({st:"NH",pt:"D",sd:3814,nm:"Capacity QA",start:"office",age:35});G.intro=0;MN.on=0');
for(const target of [0,1,4,12]){
 run('while(G.n.q<'+target+')nq(1)');
 for(const size of [1000,1200,1500]){
  const r=JSON.parse(run(`JSON.stringify((()=>{const original=PFL,old=saveText();const fixture=JSON.stringify(G),rng=R;
  PFL=[...original,...Array.from({length:${size}-original.length},(_,i)=>({...original[i%original.length],i:"capacityFixture"+i,n:7,b:[0,1,2,3,4,5,6]}))];G=JSON.parse(fixture);IX=null;R=rng;G.pf75=null;G.pf={};pfPick.memo.clear();const t=performance.now();const stats=pid75Sync("capacity-benchmark");const elapsed=performance.now()-t;const rngSame=R===rng;PFL=original;G=JSON.parse(fixture);IX=null;R=rng;pfPick.memo.clear();return {quarter:G.n.q,capacity:${size},roster:stats.roster,distinct:stats.distinct,gaps:stats.gaps,sharedPeople:stats.sharedPeople,elapsed,rngSame,restored:loadText(old)&&R===rng}})())`));console.log('CAPACITY',JSON.stringify(r))
 }
}
