const vm=require('vm'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
function runtime(root){root=path.resolve(root);
const noop=()=>{},node={style:{setProperty:noop},dataset:{ch106:"1"},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},setAttribute:noop,removeAttribute:noop,getAttribute:()=>null,addEventListener:noop,querySelector:()=>null,querySelectorAll:()=>[],appendChild:noop,append:noop};
const ctx=vm.createContext({MutationObserver:class {observe(){} disconnect(){}},console,URL,URLSearchParams,TextEncoder,TextDecoder,structuredClone,performance,location:{search:'?pid75=1&ch102=1&ch80=1&ch57cat=1',protocol:'http:',href:'http://localhost/'},document:{documentElement:node,body:node,addEventListener:noop,getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>({...node})},localStorage:{getItem:()=>null,setItem:noop,removeItem:noop},setTimeout:noop,clearTimeout:noop,requestAnimationFrame:noop,addEventListener:noop,innerWidth:1600,innerHeight:1000,navigator:{},matchMedia:()=>({matches:false,addListener:noop,addEventListener:noop})});ctx.window=ctx;
for(const m of fs.readFileSync(root+'/index.html','utf8').matchAll(/<script src="([^"]+)"/g)){if(['src/main.js','src/install.js'].includes(m[1]))continue;try{vm.runInContext(fs.readFileSync(root+'/'+m[1],'utf8'),ctx,{filename:m[1]})}catch(e){console.error(m[1],e.message);throw e}}
return s=>vm.runInContext(s,ctx);}




const g=runtime(process.argv[2]||"desktop-preview");
let pass=0,fail=0;
const check=(label,fn)=>{try{fn();console.log("PASS",label);pass++}catch(e){console.log("FAIL",label,e.message);fail++}};
for(const cfg of [{st:"OH",pt:"D",sd:42},{st:"TX",pt:"R",sd:43}]){
 const setup=()=>g("render=()=>{};startFresh();newGame("+JSON.stringify({...cfg,nm:"Poll QA",start:"office",age:48})+");G.intro=0;MN.on=0;G.run='seat';G.camp=buildContest('seat',2028);G.me.nid=23;G.camp.cs[0].nid=92;G.camp.cs[0].fav=70");
 const pure=fn=>{const saved=g("saveText()"),rng=g("R");fn();assert.equal(g("saveText()"),saved);assert.equal(g("R"),rng)};
 check(cfg.st+" active campaign stock remains visible",()=>{setup();pure(()=>assert.equal(g("pwNid()"),92))});
 for(const mode of ["withdrawn","defeated","nonentrant"]){
  check(cfg.st+" "+mode+" campaign does not leak into current polling",()=>{setup();g(mode==="withdrawn"?"G.camp.out='withdrawn'":mode==="defeated"?"G.camp.ph='gen';G.camp.nom[G.me.p]=null":"G.camp.hop[G.me.p]=G.camp.hop[G.me.p].filter(x=>x!==G.me)");assert(!g("inRace(G.camp)"));pure(()=>{assert.equal(g("pwNid()"),23);const actual=g("pwFavAmong()");const expected=g("(()=>{const old=G.camp;G.camp=null;try{return pwFavAmong()}finally{G.camp=old}})()");assert.equal(actual,expected)})});
 }
 check(cfg.st+" district poll sample follows target race, not office held",()=>{setup();g("G.off=2;G.camp.k='ush';G.camp.ch='USH'");assert.equal(g("pwRace().k"),"ush");assert.equal(g("pwSample().n"),400)});
 check(cfg.st+" primary poll avoids irrelevant general-election model",()=>{setup();pure(()=>{const count=g("(()=>{let n=0;const old=pollOf;pollOf=(...a)=>{n++;return old(...a)};try{pwBallot();return n}finally{pollOf=old}})()");assert.equal(count,0)})});
 check(cfg.st+" single race resolution per Poll Watch report",()=>{setup();pure(()=>{const count=g("(()=>{let n=0;const old=pwRace;pwRace=(...a)=>{n++;return old(...a)};try{pollWatchH();return n}finally{pwRace=old}})()");assert.equal(count,1)})});
 check(cfg.st+" repeated report and saved replay identical",()=>{setup();g("G.n.q++;pwRecord()");const html=g("pollWatchH()"),saved=g("saveText()"),rng=g("R");assert.equal(g("pollWatchH()"),html);assert(g("loadText("+JSON.stringify(saved)+")"));assert.equal(g("pollWatchH()"),html);assert.equal(g("R"),rng)});
}
console.log(pass+"/"+(pass+fail)+" passed");if(fail)process.exitCode=1;
