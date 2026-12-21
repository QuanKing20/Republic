const vm=require('vm'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
function runtime(root){root=path.resolve(root);
const noop=()=>{},node={style:{setProperty:noop},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},setAttribute:noop,removeAttribute:noop,getAttribute:()=>null,addEventListener:noop,querySelector:()=>null,querySelectorAll:()=>[],appendChild:noop,append:noop};
const ctx=vm.createContext({MutationObserver:class {observe(){} disconnect(){}},console,URL,URLSearchParams,TextEncoder,TextDecoder,structuredClone,performance,location:{search:'?pid75=1&ch102=1&ch80=1&ch57cat=1',protocol:'http:',href:'http://localhost/'},document:{documentElement:node,body:node,addEventListener:noop,getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>({...node})},localStorage:{getItem:()=>null,setItem:noop,removeItem:noop},setTimeout:noop,clearTimeout:noop,requestAnimationFrame:noop,addEventListener:noop,innerWidth:1600,innerHeight:1000,navigator:{},matchMedia:()=>({matches:false,addListener:noop,addEventListener:noop})});ctx.window=ctx;
for(const m of fs.readFileSync(root+'/index.html','utf8').matchAll(/<script src="([^"]+)"/g)){if(['src/main.js','src/install.js'].includes(m[1]))continue;try{vm.runInContext(fs.readFileSync(root+'/'+m[1],'utf8'),ctx,{filename:m[1]})}catch(e){console.error(m[1],e.message);throw e}}
return s=>vm.runInContext(s,ctx);}

const run=runtime(process.argv[2]);
const states=JSON.parse(run("JSON.stringify(Object.keys(STN).filter(s=>s!=='DC'))"));
const receipts=[];
for(const [i,st] of states.entries()){
 const cfg={st,pt:i%2?'D':'R',sd:1001+i*97,nm:'Coverage QA',start:'office',age:35};
 run('render=()=>{};startFresh();newGame('+JSON.stringify(cfg)+');G.intro=0;MN.on=0');
 for(let q=0;q<2;q++){
  if(q)run('nq(1)');
  const data=JSON.parse(run(`JSON.stringify((()=>{const roster=pid75Roster(), home=members("SH").filter(m=>!m.P),files=home.map(m=>pfFile(m)), ids=files.map(f=>f&&f.slice(0,-1)),mapped=roster.map(([,id,m])=>pfFile(m));const raw=saveText(),before=JSON.stringify(G.pf75),faces=JSON.stringify(mapped);return {q:G.n.q,roster:roster.length,home:home.length,gaps:pid75Stats().gaps,homeMissing:files.filter(f=>!f).length,homeDuplicateFiles:files.length-new Set(files).size,homeDuplicateIdentities:ids.length-new Set(ids).size,rosterMissing:mapped.filter(f=>!f).length,errors:P75.err,save:loadText(raw)&&JSON.stringify(G.pf75)===before&&JSON.stringify(pid75Roster().map(([,id,m])=>pfFile(m)))===faces}})())`));
  receipts.push({st,...data});
 }
 console.log(st,JSON.stringify(receipts.slice(-2)));
}
fs.writeFileSync('coverage-wide-2025.json',JSON.stringify(receipts,null,2));
console.log('TOTAL',JSON.stringify({cases:receipts.length,rows:receipts.reduce((a,r)=>a+r.home,0),assignments:receipts.reduce((a,r)=>a+r.roster,0),gaps:receipts.reduce((a,r)=>a+r.gaps,0),homeDuplicateFiles:receipts.reduce((a,r)=>a+r.homeDuplicateFiles,0),homeDuplicateIdentities:receipts.reduce((a,r)=>a+r.homeDuplicateIdentities,0),homeMissing:receipts.reduce((a,r)=>a+r.homeMissing,0),rosterMissing:receipts.reduce((a,r)=>a+r.rosterMissing,0),saves:receipts.filter(r=>r.save).length,errors:receipts.filter(r=>r.errors).length}));
