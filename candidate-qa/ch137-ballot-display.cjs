const vm=require('vm'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]);
const noop=()=>{},node={style:{setProperty:noop},dataset:{ch106:"1"},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},setAttribute:noop,removeAttribute:noop,getAttribute:()=>null,addEventListener:noop,querySelector:()=>null,querySelectorAll:()=>[],appendChild:noop,append:noop};
const ctx=vm.createContext({MutationObserver:class {observe(){} disconnect(){}},console,URL,URLSearchParams,TextEncoder,TextDecoder,structuredClone,performance,location:{search:'?pid75=1&ch102=1&ch80=1&ch57cat=1',protocol:'http:',href:'http://localhost/'},document:{documentElement:node,body:node,addEventListener:noop,getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>({...node})},localStorage:{getItem:()=>null,setItem:noop,removeItem:noop},setTimeout:noop,clearTimeout:noop,requestAnimationFrame:noop,addEventListener:noop,innerWidth:1600,innerHeight:1000,navigator:{},matchMedia:()=>({matches:false,addListener:noop,addEventListener:noop})});ctx.window=ctx;
for(const m of fs.readFileSync(root+'/index.html','utf8').matchAll(/<script src="([^"]+)"/g)){if(['src/main.js','src/install.js'].includes(m[1]))continue;try{vm.runInContext(fs.readFileSync(root+'/'+m[1],'utf8'),ctx,{filename:m[1]})}catch(e){console.error(m[1],e.message);throw e}}
const run=s=>vm.runInContext(s,ctx);
// Exercise the packaged classic scripts in their actual load order.
run("render=()=>{};newGame({st:'OH',pt:'D',sd:42,start:'office',age:48,nm:'QA'});G.intro=0;MN.on=0");
assert.equal(run('typeof pwDisplayBallot'),"function");
for(const [field,und] of [[[{sh:39.6,you:true},{sh:43.6}],16.8],[[{sh:24.49,you:true},{sh:24.49},{sh:24.49}],26.53],[[{sh:50},{sh:50}],0],[[],0],[[{sh:0}],100]]){
 const n=run('(()=>{const b='+JSON.stringify({field,und})+';b.mainOpp=b.field.find(c=>!c.you);const data=JSON.stringify(b);const out=pwDisplayBallot(b);return {field:out.field.map(x=>x.sh),und:out.und,you:out.you,opp:out.opp,unchanged:JSON.stringify(b)===data}})()');
 assert(n.unchanged); assert.equal(n.field.reduce((a,b)=>a+b,n.und),100); assert(n.field.every(Number.isInteger));assert(Number.isInteger(n.und));
 if(!field.some(c=>c.you))assert.equal(n.you,0);
}
for(const [st,pt,sd,k] of [["OH","D",42,"ss"],["OH","D",42,"ush"],["TX","R",43,"gov"],["TX","R",43,"uss"],["OH","D",42,"pres"]]){
 run('startFresh();newGame('+JSON.stringify({st,pt,sd,age:48,start:"office",nm:"QA"})+');G.camp=buildContest('+JSON.stringify(k)+',NEXTY());G.run='+JSON.stringify(k)+';G.camp.ph="gen";G.camp.nom[G.me.p]=G.me;G.camp.nom[G.me.p==="D"?"R":"D"]=G.camp.hop[G.me.p==="D"?"R":"D"][0];G.pw=[];cs(G.camp,G.me).nid=31');
 const old=run('saveText()'),rng=run('R');
 const out=run('(()=>{const b=pwBallot(),d=pwDisplayBallot(b);return {sum:d.field.reduce((a,v)=>a+v.sh,d.und),integer:d.field.every(c=>Number.isInteger(c.sh)),raw:b.field.reduce((a,v)=>a+v.sh,b.und),html:pollWatchH()}})()');
 assert.equal(out.sum,100);assert(out.integer);assert(Math.abs(out.raw-100)<1e-8);assert(out.html.includes("model estimate"));assert.equal(run('saveText()'),old);assert.equal(run('R'),rng);
 run("pwRecord()"); const record=run('JSON.stringify(G.pw.at(-1))');assert.equal(run('pw106Total(G.pw.at(-1))'),100);run("pollWatchH()");assert.equal(run('JSON.stringify(G.pw.at(-1))'),record);console.log("PASS display-only estimate and actual recorded sample",st,k);
}
console.log("PASS all 10 estimate fixtures, no save/RNG mutation");
