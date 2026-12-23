const vm=require('vm'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
function runtime(root){root=path.resolve(root);
const noop=()=>{},node={style:{setProperty:noop},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},setAttribute:noop,removeAttribute:noop,getAttribute:()=>null,addEventListener:noop,querySelector:()=>null,querySelectorAll:()=>[],appendChild:noop,append:noop};
const ctx=vm.createContext({MutationObserver:class {observe(){} disconnect(){}},console,URL,URLSearchParams,TextEncoder,TextDecoder,structuredClone,performance,location:{search:'?pid75=1&ch102=1&ch80=1&ch57cat=1',protocol:'http:',href:'http://localhost/'},document:{documentElement:node,body:node,addEventListener:noop,getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>({...node})},localStorage:{getItem:()=>null,setItem:noop,removeItem:noop},setTimeout:noop,clearTimeout:noop,requestAnimationFrame:noop,addEventListener:noop,innerWidth:1600,innerHeight:1000,navigator:{},matchMedia:()=>({matches:false,addListener:noop,addEventListener:noop})});ctx.window=ctx;
for(const m of fs.readFileSync(root+'/index.html','utf8').matchAll(/<script src="([^"]+)"/g)){if(['src/main.js','src/install.js'].includes(m[1]))continue;try{vm.runInContext(fs.readFileSync(root+'/'+m[1],'utf8'),ctx,{filename:m[1]})}catch(e){console.error(m[1],e.message);throw e}}
return s=>vm.runInContext(s,ctx);}

const root=process.argv[2]||"desktop-preview";
const g=runtime(root);
const run=s=>g(s), j=s=>JSON.parse(run("JSON.stringify("+s+")"));
function setup(st,pt,sd,office="pres"){
 run("render=()=>{};startFresh();newGame("+JSON.stringify({st,pt,sd,nm:"Avery Reed",start:"office",age:42})+")");
 run(`(()=>{G.me.acc=[1,2,3,4,5].map(i=>({q:0,t:"Law "+i,iss:["edu"],ch:"SH"}));G.yrs=12;G.me.hi=2;G.me.nid=60;G.run=${JSON.stringify(office)};G.camp=null;const b=balOf(G.home,${JSON.stringify(office)});G.me.pet=G.me.pet||{};G.me.pet[${JSON.stringify(office)}]=b.sig||0;G.cash=Math.max(G.cash,b.fee||0);ensureCamp(1)})()`);
 assert.equal(run("G.camp.k"),office);assert.equal(run("G.camp.depth"),1);assert.equal(run("G.camp.fl"),1,"prequalified ballot fixture filed through actual rules");
}
setup("OH","D",1);
assert.ok(run("G.camp.hop[G.me.p].filter(c=>!c.P).length")>=2);
run("for(const t of endTargets())who(t.id).rel=35");
const id=run("endTargets()[0].id");
run("askEnd("+id+")");
const prior=run("cs(G.camp,G.me).end");
assert(prior>0);
run("delete G.camp.en;delete G.camp.depth");
const saved=run("saveText()");
assert(run("loadText("+JSON.stringify(saved)+")"));
const beforeView=run("saveText()");
assert.equal(run("endBacking(G.camp,"+id+")"),0);
run("endTargets().map(t=>endStatus(who(t.id)))");
assert.equal(run("saveText()"),beforeView,"render predictions preserve byte-exact state");
const rng=run("R");run("endMarket(G.camp);endMarket(G.camp)");
assert.equal(run("R"),rng);assert.equal(run("cs(G.camp,G.me).end"),prior);assert.equal(run("G.camp.en["+id+"]"),0);
assert.equal(run("cs(G.camp,G.me).el.filter(x=>x==="+id+").length"),1);
console.log("PASS legacy credit and read-only UI, no random draws");
const rival=run("G.camp.hop[G.me.p].find(c=>!c.P).id"),target=run("endTargets()[0].id");
run("G.camp.en["+target+"]="+rival);
const cap=run("G.cap"),credit=run("cs(G.camp,G.me).end");
assert.match(run("endStatus(who("+target+"))"),/already endorsed/);
run("askEnd("+target+")");
assert.equal(run("G.cap"),cap);assert.equal(run("cs(G.camp,G.me).end"),credit);
assert.match(run("msg"),/already endorsed/);
run("endSettle(G.camp,G.me)"); const settled=run("saveText()");run("endSettle(G.camp,G.me)");assert.equal(run("saveText()"),settled);
console.log("PASS rival refused without credit or slot, settlement idempotent");
setup("OH","D",1);
const r=run("R");run("endMarket(G.camp)");assert.equal(run("R"),r);
const market=j("G.camp.en");assert.ok(Object.keys(market).length>0,"real contested market must allocate at least one endorsement");
assert(run("Object.entries(G.camp.en).every(([id,c])=>who(+id).p===who(c).p)"));
assert(run("G.camp.hop[G.me.p].filter(c=>!c.P).every(c=>!Object.values(G.camp.en).includes(c.id))"));
const m=run("saveText()");run("endMarket(G.camp)");assert.equal(run("saveText()"),m);
console.log("PASS deterministic natural market",market);
assert.equal(run('aiStyle(40,20,40,"air",{hawk:.1,purse:.9})'),"air");
assert.equal(run('aiStyle(45,20,40,"air",{hawk:1,purse:.5})'),"attack");
assert.equal(run('aiStyle(40,20,40,"air")'),"attack");
console.log("PASS temperament and neutral strategy");
for(const cfg of [["OH","D",1,"pres"],["TX","R",43,"pres"],["VT","D",12,"gov"],["OH","D",95,"ush"]]){
 setup(...cfg);const start=run("saveText()");
 function natural(){run("G.inbox=[];");for(let i=0;i<8&&!run("!!G.en");i++){run("G.inbox=[];tick(1);G.inbox=[]")}assert(run("!!G.en&&G.en.pl"),"must reach player election night");assert.equal(run("G.en.k"),cfg[3]);return run("saveText()")}
 const a=natural();assert(run("loadText("+JSON.stringify(start)+")"));const b=natural();
 assert.equal(a,b,"natural election continuation exact replay "+cfg);
 const outcome=j("({k:G.en.k,w:G.en.w,share:G.en.myShare,off:G.off})");console.log("PASS natural election and replay",cfg,outcome)
}
