const vm=require('vm'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]),patched=process.argv[3]==='patched';
const noop=()=>{},node={style:{setProperty:noop},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},setAttribute:noop,removeAttribute:noop,getAttribute:()=>null,addEventListener:noop,querySelector:()=>null,querySelectorAll:()=>[],appendChild:noop,append:noop};
const ctx=vm.createContext({MutationObserver:class {observe(){} disconnect(){}},console,URL,URLSearchParams,TextEncoder,TextDecoder,structuredClone,performance,location:{search:'?pid75=1&ch102=1&ch80=1&ch57cat=1&ch92=1',protocol:'http:',href:'http://localhost/'},document:{documentElement:node,body:node,addEventListener:noop,getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>({...node})},localStorage:{getItem:()=>null,setItem:noop,removeItem:noop},setTimeout:noop,clearTimeout:noop,requestAnimationFrame:noop,addEventListener:noop,innerWidth:1600,innerHeight:1000,navigator:{},matchMedia:()=>({matches:false,addListener:noop,addEventListener:noop})});ctx.window=ctx;
for(const m of fs.readFileSync(root+'/index.html','utf8').matchAll(/<script src="([^"]+)"/g)){if(['src/main.js','src/install.js'].includes(m[1]))continue;try{vm.runInContext(fs.readFileSync(root+'/'+m[1],'utf8'),ctx,{filename:m[1]})}catch(e){console.error(m[1],e.message);throw e}}
const run=s=>vm.runInContext(s,ctx);
run('render=()=>{}');
const cases=[["OH","D",7],["OH","R",19],["TX","R",43],["TX","D",55],["CA","D",17],["CA","R",71],["NE","R",43],["AL","D",95]];
for(const [st,pt,sd] of cases){
 run('newGame('+JSON.stringify({st,pt,sd,ix:-40,se:'comp',nm:'Federalis browser QA',start:'office',pri:['edu','hlt']})+');G.intro=0;MN.on=0');
 for(let q=0;q<2;q++){
  if(q)run('tick()');
  const o=JSON.parse(run(`JSON.stringify((()=>{const ms=members(pch()),f=ms.map(m=>pfPick(m)?.i),files=ms.map(m=>pfFile(m)),before=JSON.stringify(G.pf75),s=saveText(),ok=loadText(s);return {q:G.n.q,n:ms.length,d:f.length-new Set(f).size,gap:f.filter(x=>!x).length,files,stable:ok&&before===JSON.stringify(G.pf75),stats:pid75Stats(),err:P75.err}})())`));
  const {files,...rest}=o;console.log(st,pt,sd,JSON.stringify(rest));
  assert.ok(files.every(f=>f&&fs.existsSync(root+'/assets/portraits/'+f+'.webp')));assert.equal(o.stats.gaps,0);assert.equal(o.err,null);assert.equal(o.stable,true);
  assert.equal(o.d,0,"VISIBLE duplicate "+st+" "+pt+" "+sd+" "+q);
 }
}
