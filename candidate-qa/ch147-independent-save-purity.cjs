const vm=require('vm'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
function runtime(root){root=path.resolve(root);
const noop=()=>{},node={style:{setProperty:noop},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},setAttribute:noop,removeAttribute:noop,getAttribute:()=>null,addEventListener:noop,querySelector:()=>null,querySelectorAll:()=>[],appendChild:noop,append:noop};
const ctx=vm.createContext({MutationObserver:class {observe(){} disconnect(){}},console,URL,URLSearchParams,TextEncoder,TextDecoder,structuredClone,performance,location:{search:'?pid75=1&ch102=1&ch80=1&ch57cat=1',protocol:'http:',href:'http://localhost/'},document:{documentElement:node,body:node,addEventListener:noop,getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>({...node})},localStorage:{getItem:()=>null,setItem:noop,removeItem:noop},setTimeout:noop,clearTimeout:noop,requestAnimationFrame:noop,addEventListener:noop,innerWidth:1600,innerHeight:1000,navigator:{},matchMedia:()=>({matches:false,addListener:noop,addEventListener:noop})});ctx.window=ctx;
for(const m of fs.readFileSync(root+'/index.html','utf8').matchAll(/<script src="([^"]+)"/g)){if(['src/main.js','src/install.js'].includes(m[1]))continue;try{vm.runInContext(fs.readFileSync(root+'/'+m[1],'utf8'),ctx,{filename:m[1]})}catch(e){console.error(m[1],e.message);throw e}}
return s=>vm.runInContext(s,ctx);}



// Real desktop script order and save loader. Missing independent stocks are a known old-save condition.
const g=runtime(process.argv[2]||"desktop-preview");
let pass=0,fail=0;
const check=(name,fn)=>{try{fn();pass++;console.log("PASS "+name)}catch(e){fail++;console.log("FAIL "+name+": "+e.message)}};
for(const cfg of [{st:"OH",pt:"D",sd:1219},{st:"TX",pt:"R",sd:43}]){
 const setup=()=>g("render=()=>{};startFresh();newGame("+JSON.stringify({...cfg,nm:"QA independent",start:"office",age:35,aff:"I"})+");G.intro=0;MN.on=0;G.camp=buildContest('seat',2028)");
 const read=()=>JSON.parse(g("JSON.stringify({R,stock:G.camp.cs[0],poll:pwNid()})"));
 check(cfg.st+" valid independent save retains existing stock and RNG",()=>{setup();const before=read(),saved=g("saveText()");assert(g("loadText("+JSON.stringify(saved)+")"));assert.deepEqual(read(),before)});
 check(cfg.st+" old active independent save: stock restored without advancing RNG",()=>{setup();const rng=g("R"),saved=g("delete G.camp.cs[0];saveText()");assert(g("loadText("+JSON.stringify(saved)+")"));const fresh=read();assert.equal(fresh.R,rng);assert(fresh.stock);assert(Number.isFinite(fresh.poll));const a=g("saveText()");assert(g("loadText("+JSON.stringify(saved)+")"));assert(g("saveText()")===a,"migration differs on repeat load");assert.equal(g("R"),rng)});
 check(cfg.st+" repeated poll and favorability reads never change state for nonentrant",()=>{setup();g("G.camp.ind=null;delete G.camp.cs[0]");const before=g("saveText()"),rng=g("R");const pair=g("[pwNid(),pwFavAmong(),pwNid(),pwFavAmong()]");assert(pair.every(Number.isFinite));assert.equal(pair[0],pair[2]);assert.equal(pair[1],pair[3]);assert(g("saveText()")===before,"serialized state changed during polling");assert.equal(g("R"),rng)});
 check(cfg.st+" old background independent contest gets deterministic stock",()=>{setup();g("G.cst={old:G.camp};G.camp=null;delete G.cst.old.cs[0]");const rng=g("R"),saved=g("saveText()");assert(g("loadText("+JSON.stringify(saved)+")"));assert.equal(g("R"),rng);assert(g("!!G.cst.old.cs[0]"));const stock=g("JSON.stringify(G.cst.old.cs[0])");assert(g("loadText("+JSON.stringify(saved)+")"));assert.equal(g("JSON.stringify(G.cst.old.cs[0])"),stock);assert.equal(g("R"),rng)});
}
console.log(pass+"/"+(pass+fail)+" passed");if(fail)process.exitCode=1;
