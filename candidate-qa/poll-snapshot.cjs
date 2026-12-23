const vm=require('vm'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]);
const noop=()=>{},node={style:{setProperty:noop},dataset:{ch106:"1"},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},setAttribute:noop,removeAttribute:noop,getAttribute:()=>null,addEventListener:noop,querySelector:()=>null,querySelectorAll:()=>[],appendChild:noop,append:noop};
const ctx=vm.createContext({MutationObserver:class {observe(){} disconnect(){}},console,URL,URLSearchParams,TextEncoder,TextDecoder,structuredClone,performance,location:{search:'?pid75=1&ch102=1&ch80=1&ch57cat=1',protocol:'http:',href:'http://localhost/'},document:{documentElement:node,body:node,addEventListener:noop,getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>({...node})},localStorage:{getItem:()=>null,setItem:noop,removeItem:noop},setTimeout:noop,clearTimeout:noop,requestAnimationFrame:noop,addEventListener:noop,innerWidth:1600,innerHeight:1000,navigator:{},matchMedia:()=>({matches:false,addListener:noop,addEventListener:noop})});ctx.window=ctx;
for(const m of fs.readFileSync(root+'/index.html','utf8').matchAll(/<script src="([^"]+)"/g)){if(['src/main.js','src/install.js'].includes(m[1]))continue;try{vm.runInContext(fs.readFileSync(root+'/'+m[1],'utf8'),ctx,{filename:m[1]})}catch(e){console.error(m[1],e.message);throw e}}
const run=s=>vm.runInContext(s,ctx);
// Exercise the packaged classic scripts in their actual load order.
run("render=()=>{};newGame({st:'OH',pt:'D',sd:42,start:'office',age:48,nm:'QA'});G.intro=0;MN.on=0");
assert.equal(run('typeof pwDisplayBallot'),"function");

for(const [st,pt,sd,k] of [["OH","D",42,"ss"],["TX","R",43,"gov"],["OH","D",42,"pres"]]){
 run('startFresh();newGame('+JSON.stringify({st,pt,sd,age:48,start:"office",nm:"Poll QA"})+');G.camp=buildContest('+JSON.stringify(k)+',NEXTY());G.run='+JSON.stringify(k)+';G.camp.ph="gen";G.camp.nom[G.me.p]=G.me;G.camp.nom[G.me.p==="D"?"R":"D"]=G.camp.hop[G.me.p==="D"?"R":"D"][0];G.pw=[]');
 run(`pwRecord();Object.assign(G.pw.at(-1),{you:45,opp:45,und:10,f:[[G.me.nm,G.me.p,45,1],["Other","R",45]]});
 globalThis.metrics={race:0,model:0};
 if(!globalThis.wrapped){
   globalThis.wrapped=true;
   const r=pwRace,b=pwBallot;
   pwRace=(...args)=>{metrics.race++;return r(...args)};
   pwBallot=(...args)=>{metrics.model++;return b(...args)};
 }`);
 const view=()=>{
   const saved=run("saveText()"),rng=run("R");
   run("metrics.race=metrics.model=0");
   const html=run("pollWatchH()");
   assert.equal(run("saveText()")===saved,true);assert.equal(run("R"),rng);
   return html;
 };
 const tie=view();console.log(st,k,run("JSON.stringify(metrics)"),tie.includes("you lead by 0.0"));
 assert(tie.includes("tied at 45.0%"));assert.equal(run("metrics.race"),1);assert.equal(run("metrics.model"),0);
 run("delete G.pw.at(-1).moe;G.pw.at(-1).you=46;G.pw.at(-1).f[0][2]=46;G.pw.at(-1).und=9");
 const legacy=view();assert(legacy.includes("you lead by 1.0"));assert(!legacy.includes("about ±"));
 run("Object.assign(G.pw.at(-1),{you:90,opp:0,und:10,f:[[G.me.nm,G.me.p,90,1]]})");
 const solo=view();assert(solo.includes("Only candidate listed"));assert(!solo.includes("Race rating:"));assert(!solo.includes("90% – 0%"));
 run("Object.assign(G.pw.at(-1),{you:0,opp:90,f:[['Rival','R',90]]})");
 assert(view().includes("Not on ballot"));run("G.pw=[]");assert(view().includes("model estimate"));assert.equal(run("metrics.model"),1);
 console.log("PASS",st,k);
}
