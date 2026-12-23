const vm=require('vm'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
function runtime(root,options=''){root=path.resolve(root);
const noop=()=>{},node={style:{setProperty:noop},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},setAttribute:noop,removeAttribute:noop,getAttribute:()=>null,addEventListener:noop,querySelector:()=>null,querySelectorAll:()=>[],appendChild:noop,append:noop};
const ctx=vm.createContext({MutationObserver:class {observe(){} disconnect(){}},console,URL,URLSearchParams,TextEncoder,TextDecoder,structuredClone,performance,location:{search:'?pid75=1&ch102=1&ch80=1&ch57cat=1'+options,protocol:'http:',href:'http://localhost/'},document:{documentElement:node,body:node,addEventListener:noop,getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>({...node})},localStorage:{getItem:()=>null,setItem:noop,removeItem:noop},setTimeout:noop,clearTimeout:noop,requestAnimationFrame:noop,addEventListener:noop,innerWidth:1600,innerHeight:1000,navigator:{},matchMedia:()=>({matches:false,addListener:noop,addEventListener:noop})});ctx.window=ctx;
for(const m of fs.readFileSync(root+'/index.html','utf8').matchAll(/<script src="([^"]+)"/g)){if(['src/main.js','src/install.js'].includes(m[1]))continue;try{vm.runInContext(fs.readFileSync(root+'/'+m[1],'utf8'),ctx,{filename:m[1]})}catch(e){console.error(m[1],e.message);throw e}}
return s=>vm.runInContext(s,ctx);}

module.exports={runtime};
if(require.main===module){
const root=process.argv[2]||"desktop-preview";
const N=Number(process.argv[3]||48),step=Number(process.argv[4]||8);
const configs=[{st:"OH",pt:"D",sd:1219},{st:"TX",pt:"R",sd:43},{st:"AL",pt:"D",sd:95},{st:"CA",pt:"R",sd:71},{st:"NE",pt:"R",sd:701},{st:"NV",pt:"D",sd:721}];
const only=(process.argv[5]||"").split(",").filter(Boolean);
const states=fs.readFileSync(path.join(root,"src/data.js"),"utf8").match(/const RAW="([^"]+)"/)[1].split(",").map(s=>s.split(":")[0]);
for(const st of only){const i=states.indexOf(st);assert(i>=0,"Unknown state "+st);if(!configs.some(c=>c.st===st))configs.push({st,pt:i%2?"R":"D",sd:16001+i})}
assert(Number.isInteger(N)&&N>0&&Number.isInteger(step)&&step>0);
const results=[];
function firstDiff(a,b,path="$"){
 if(a===b)return null;
 if(!a||!b||typeof a!=="object"||typeof b!=="object")return [path,String(a).slice(0,70),String(b).slice(0,70)];
 for(const k of new Set([...Object.keys(a),...Object.keys(b)])){
  const d=firstDiff(a[k],b[k],path+"."+k);if(d)return d;
 }
 return null;
}
for(const cfg of configs.filter(x=>!only.length||only.includes(x.st))){
 try{
 const g=runtime(root);
 g("render=()=>{};startFresh();newGame("+JSON.stringify({...cfg,nm:"Continuity QA",start:"office",age:30})+");G.intro=0;MN.on=0;pid75Sync('test')");
 const dates=[],sizes=[];
 function advance(n){
  for(let k=0;k<n;k++){
   const t=performance.now();
   g("if(G.en&&!G.en.seen)enClose();if(G.cap>0&&G.camp&&inRace(G.camp))fund();tick(1);pid75Sync('test')");
   dates.push(performance.now()-t);
   const stats=JSON.parse(g("JSON.stringify({q:G.n.q,age:plAge(),cap:G.cap,cash:G.cash,office:G.off,open:G.inbox.filter(i=>i.st==='open').length,u:G.S[G.home].u,w:G.S[G.home].w,inf:G.n.inf,rng:R})"));
   assert(stats.cap>=0&&stats.cash>=-1e-7&&Object.values(stats).every(Number.isFinite),JSON.stringify(stats));
  }
  return g("saveText()");
 }
 for(let i=0;i<N;i+=step){
  const from=g("saveText()"),count=Math.min(step,N-i),a=advance(count);
  assert(g("loadText("+JSON.stringify(from)+")"),"load failed at "+i);
  const b=advance(count);
  if(a!==b)throw Error("Replay from "+i+" diverged "+JSON.stringify(firstDiff(JSON.parse(a),JSON.parse(b))));
  sizes.push(Buffer.byteLength(a));assert.equal(g("G.n.q"),i+count);
  console.log("PASS",cfg.st,i+count,"quarters",sizes.at(-1),"bytes",Math.round(process.memoryUsage().heapUsed/1048576),"MiB heap");
 }
 dates.sort((a,b)=>a-b);results.push({state:cfg.st,N,sizes,medianMs:Math.round(dates[dates.length>>1]),p95Ms:Math.round(dates[Math.floor(dates.length*.95)])});
 }catch(e){console.error("FAIL",cfg.st,e.stack.slice(0,650));process.exitCode=1}
}
console.log(JSON.stringify(results));
}
