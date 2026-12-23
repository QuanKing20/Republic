const vm=require('vm'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
function runtime(root){root=path.resolve(root);
const noop=()=>{},node={style:{setProperty:noop},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},setAttribute:noop,removeAttribute:noop,getAttribute:()=>null,addEventListener:noop,querySelector:()=>null,querySelectorAll:()=>[],appendChild:noop,append:noop};
const ctx=vm.createContext({MutationObserver:class {observe(){} disconnect(){}},console,URL,URLSearchParams,TextEncoder,TextDecoder,structuredClone,performance,location:{search:'?pid75=1&ch102=1&ch80=1&ch57cat=1',protocol:'http:',href:'http://localhost/'},document:{documentElement:node,body:node,addEventListener:noop,getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>({...node})},localStorage:{getItem:()=>null,setItem:noop,removeItem:noop},setTimeout:noop,clearTimeout:noop,requestAnimationFrame:noop,addEventListener:noop,innerWidth:1600,innerHeight:1000,navigator:{},matchMedia:()=>({matches:false,addListener:noop,addEventListener:noop})});ctx.window=ctx;
for(const m of fs.readFileSync(root+'/index.html','utf8').matchAll(/<script src="([^"]+)"/g)){if(['src/main.js','src/install.js'].includes(m[1]))continue;try{vm.runInContext(fs.readFileSync(root+'/'+m[1],'utf8'),ctx,{filename:m[1]})}catch(e){console.error(m[1],e.message);throw e}}
return s=>vm.runInContext(s,ctx);}


const root=process.argv[2]||"desktop-preview";
const g=runtime(root);
for(const cfg of [{st:"OH",pt:"D",sd:1219},{st:"TX",pt:"R",sd:43},{st:"AL",pt:"D",sd:95},{st:"CA",pt:"R",sd:71}]){
 g("render=()=>{};startFresh();newGame("+JSON.stringify({...cfg,nm:"Career continuity QA",start:"office",age:35})+");G.intro=0;MN.on=0;pid75Sync('test')");
 const initial=g("saveText()");
 function advance(n){
  for(let k=0;k<n;k++){
   g("if(G.en&&!G.en.seen)enClose();G.inbox=[];if(G.cap>0 && G.camp && inRace(G.camp))fund();tick(1);pid75Sync('test');G.inbox=[]");
   const row=JSON.parse(g("JSON.stringify({q:G.n.q,age:plAge(),cap:G.cap,office:G.off,gaps:pid75Stats().gaps,roster:pid75Stats().roster,economy:[G.S[G.home].u,G.S[G.home].w,G.n.inf],portrait:pfFile(G.me),rng:R})"));
   assert(row.cap>=0);assert.equal(row.gaps,0);assert(row.economy.every(Number.isFinite));assert(fs.existsSync(path.join(root,"assets/portraits",row.portrait+".webp")));
  }
  return g("saveText()");
 }
 const checkpoint=advance(6);const finalA=advance(6);assert(g("loadText("+JSON.stringify(checkpoint)+")"));const finalB=advance(6);
 if(finalA!==finalB){const a=JSON.parse(finalA),b=JSON.parse(finalB);const differences=Object.keys(a.G).filter(k=>JSON.stringify(a.G[k])!==JSON.stringify(b.G[k]));console.error("Replay differs",cfg,differences,a.R,b.R);assert.equal(a.R,b.R,"RNG drift");assert.deepEqual(differences,[],"state drift")}
 assert.equal(finalA,finalB,"byte-exact six-quarter continuation");
 const end=JSON.parse(g("JSON.stringify({quarter:G.n.q,age:plAge(),office:G.off,roster:pid75Stats().roster,gaps:pid75Stats().gaps,portrait:pfFile(G.me)})"));assert.equal(end.quarter,12);assert.equal(end.age,38);console.log("PASS 12-quarter career and six-quarter reload replay",cfg,end);
}
