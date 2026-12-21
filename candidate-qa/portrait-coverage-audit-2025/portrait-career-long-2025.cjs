const vm=require('vm'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
function runtime(root){root=path.resolve(root);
const noop=()=>{},node={style:{setProperty:noop},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},setAttribute:noop,removeAttribute:noop,getAttribute:()=>null,addEventListener:noop,querySelector:()=>null,querySelectorAll:()=>[],appendChild:noop,append:noop};
const ctx=vm.createContext({MutationObserver:class {observe(){} disconnect(){}},console,URL,URLSearchParams,TextEncoder,TextDecoder,structuredClone,performance,location:{search:'?pid75=1&ch102=1&ch80=1&ch57cat=1',protocol:'http:',href:'http://localhost/'},document:{documentElement:node,body:node,addEventListener:noop,getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>({...node})},localStorage:{getItem:()=>null,setItem:noop,removeItem:noop},setTimeout:noop,clearTimeout:noop,requestAnimationFrame:noop,addEventListener:noop,innerWidth:1600,innerHeight:1000,navigator:{},matchMedia:()=>({matches:false,addListener:noop,addEventListener:noop})});ctx.window=ctx;
for(const m of fs.readFileSync(root+'/index.html','utf8').matchAll(/<script src="([^"]+)"/g)){if(['src/main.js','src/install.js'].includes(m[1]))continue;try{vm.runInContext(fs.readFileSync(root+'/'+m[1],'utf8'),ctx,{filename:m[1]})}catch(e){console.error(m[1],e.message);throw e}}
return s=>vm.runInContext(s,ctx);}

const run=runtime(process.argv[2]),out=[];
for(const cfg of [{st:"OH",pt:"D",sd:1219},{st:"NH",pt:"R",sd:3814},{st:"AL",pt:"R",sd:95},{st:"CA",pt:"D",sd:71}]){
 run('render=()=>{};startFresh();newGame('+JSON.stringify({...cfg,nm:"Endurance QA",start:"office",age:35})+');G.intro=0;MN.on=0');
 let previous=new Map();
 for(let q of [0,4,12,24,40,60]){
  run('while(G.n.q<'+q+')nq(1)');
  const r=JSON.parse(run(`JSON.stringify((()=>{const roster=pid75Roster();const records=roster.map(([,id,m])=>[id,pfPick(m)?.i,pfFile(m),ageFor(m)]);const raw=saveText(),rng=R,map=JSON.stringify(G.pf75),age=plAge(),stats=pid75Stats();return {q:G.n.q,age,records,stats,save:loadText(raw)&&JSON.stringify(G.pf75)===map&&R===rng,errors:P75.err}})())`));
  let changed=0,invalid=0,seen=0;for(const [id,identity,file,age] of r.records){if(previous.has(id)){seen++;if(previous.get(id)!==identity)changed++}if(!identity||!file||!file.startsWith(identity))invalid++}
  previous=new Map(r.records.map(([id,p])=>[id,p]));
  const line={...cfg,q:r.q,age:r.age,roster:r.stats.roster,gaps:r.stats.gaps,invalid,changed,seen,save:r.save,errors:r.errors};out.push(line);console.log(JSON.stringify(line));
 }
}
fs.writeFileSync('portrait-career-long-2025.json',JSON.stringify(out,null,2));
