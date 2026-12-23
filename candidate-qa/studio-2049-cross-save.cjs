const vm=require('vm'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
function runtime(root){root=path.resolve(root);
const noop=()=>{},node={style:{setProperty:noop},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},setAttribute:noop,removeAttribute:noop,getAttribute:()=>null,addEventListener:noop,querySelector:()=>null,querySelectorAll:()=>[],appendChild:noop,append:noop};
const ctx=vm.createContext({MutationObserver:class {observe(){} disconnect(){}},console,URL,URLSearchParams,TextEncoder,TextDecoder,structuredClone,performance,location:{search:'?pid75=1&ch102=1&ch80=1&ch57cat=1',protocol:'http:',href:'http://localhost/'},document:{documentElement:node,body:node,addEventListener:noop,getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>({...node})},localStorage:{getItem:()=>null,setItem:noop,removeItem:noop},setTimeout:noop,clearTimeout:noop,requestAnimationFrame:noop,addEventListener:noop,innerWidth:1600,innerHeight:1000,navigator:{},matchMedia:()=>({matches:false,addListener:noop,addEventListener:noop})});ctx.window=ctx;
for(const m of fs.readFileSync(root+'/index.html','utf8').matchAll(/<script src="([^"]+)"/g)){if(['src/main.js','src/install.js'].includes(m[1]))continue;try{vm.runInContext(fs.readFileSync(root+'/'+m[1],'utf8'),ctx,{filename:m[1]})}catch(e){console.error(m[1],e.message);throw e}}
return s=>vm.runInContext(s,ctx);}
const old=runtime(process.argv[2]),next=runtime(process.argv[3]);
for(const cfg of [{st:"OH",pt:"D",sd:1219},{st:"TX",pt:"R",sd:43},{st:"AL",pt:"D",sd:95},{st:"CA",pt:"R",sd:71}]){
 old("render=()=>{};startFresh();newGame("+JSON.stringify({...cfg,nm:"Cross build",start:"office",age:35})+")");
 const before=JSON.parse(old("saveText()")),oldFaces=JSON.parse(old("JSON.stringify(pid75Roster().map(([,id,m])=>[id,pfFile(m),ageFor(m)]))"));
 const raw=JSON.stringify(before);
 assert(next("render=()=>{};startFresh();loadText("+JSON.stringify(raw)+")"));
 const after=JSON.parse(next("saveText()")),nextFaces=JSON.parse(next("JSON.stringify(pid75Roster().map(([,id,m])=>[id,pfFile(m),ageFor(m)]))"));
 assert.equal(after.R,before.R);const reviewed=new Map(require("../tools/catalog-screen/review.json").map(e=>[e.id,e]));
 const expected=oldFaces.map(([person,path,age])=>{
   const id=path.slice(0,-1),entry=id==="civic4301"?{order:"abcdefg"}:reviewed.get(id);
   assert(entry,id);
   const band=[25,35,45,55,65,75].filter(x=>age>=x).length;
   return [person,id+entry.order[band],age];
 });
 assert.deepEqual(nextFaces,expected);
 assert.deepEqual(after.G.pf,before.G.pf);
 for(const k of ["m","r","o","mig"])assert.deepEqual(after.G.pf75[k],before.G.pf75[k],k);
 assert.equal(next("PFL.length"),269);
 console.log("PASS cross-build",cfg,oldFaces.length,"recorded portraits and age frames, RNG intact");
}
