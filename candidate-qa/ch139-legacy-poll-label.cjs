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
 const getCard=()=>run('pollWatchH()').match(/Ballot test<\/small><b>(.*?)<\/b><[^>]+>(.*?)<\//)?.slice(1);
 const unc=getCard();assert(unc&&unc[1].includes("model estimate"),JSON.stringify(unc));assert(!unc[1].includes("±"));
 run('pwRecord()'); const live=getCard();assert(live&&live[1].includes("±"),JSON.stringify(live));
 run('delete G.pw.at(-1).moe');const saved=run('saveText()'),rng=run('R'),legacy=getCard();assert(legacy&&legacy[1].includes("published poll"),JSON.stringify(legacy));assert(!legacy[1].includes("model estimate")&&!legacy[1].includes("±"));assert.equal(legacy[0],live[0]);assert.equal(run('saveText()'),saved);assert.equal(run('R'),rng);assert(run('loadText('+JSON.stringify(saved)+')'));assert.deepEqual(getCard(),legacy);assert.equal(run('R'),rng);
 console.log("PASS estimates, recorded and legacy published poll without margin",st,k);
}
