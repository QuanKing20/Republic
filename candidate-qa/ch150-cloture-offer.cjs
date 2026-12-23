const vm=require('vm'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
function runtime(root){root=path.resolve(root);
const noop=()=>{},node={style:{setProperty:noop},dataset:{ch106:"1"},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},setAttribute:noop,removeAttribute:noop,getAttribute:()=>null,addEventListener:noop,querySelector:()=>null,querySelectorAll:()=>[],appendChild:noop,append:noop};
const ctx=vm.createContext({MutationObserver:class {observe(){} disconnect(){}},console,URL,URLSearchParams,TextEncoder,TextDecoder,structuredClone,performance,location:{search:'?pid75=1&ch102=1&ch80=1&ch57cat=1',protocol:'http:',href:'http://localhost/'},document:{documentElement:node,body:node,addEventListener:noop,getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>({...node})},localStorage:{getItem:()=>null,setItem:noop,removeItem:noop},setTimeout:noop,clearTimeout:noop,requestAnimationFrame:noop,addEventListener:noop,innerWidth:1600,innerHeight:1000,navigator:{},matchMedia:()=>({matches:false,addListener:noop,addEventListener:noop})});ctx.window=ctx;
for(const m of fs.readFileSync(root+'/index.html','utf8').matchAll(/<script src="([^"]+)"/g)){if(['src/main.js','src/install.js'].includes(m[1]))continue;try{vm.runInContext(fs.readFileSync(root+'/'+m[1],'utf8'),ctx,{filename:m[1]})}catch(e){console.error(m[1],e.message);throw e}}
return s=>vm.runInContext(s,ctx);}


const g=runtime(process.argv[2]||"desktop-preview");let count=0,fail=0;
const check=(n,f)=>{count++;try{f();console.log("PASS",n)}catch(e){fail++;console.log("FAIL",n,e.message)}};
for(const st of ["TX","OH"]){
 function setup(){g("render=()=>{};startFresh();newGame({st:'"+st+"',pt:'D',sd:42,nm:'Cloture QA',start:'office',age:40});G.intro=0;MN.on=0;G.inbox=[];globalThis.b=G.bills[0];b.ch='USS';b.st='calendar';b.sp=G.me;b.clo=0;b.cdeal=0;b.ver.USS=b.p.map(x=>({...x}));b.cdoffer={P:[],names:['test amendment'],attempt:1,base:JSON.stringify(b.ver?.[b.ch]||b.p)};post('floor',{key:'clot-test',sub:'clot',bill:b.id,attempt:1,opts:[{id:'take',l:'Accept'},{id:'hold',l:'Hold'}]})")}
 const snap=()=>g("JSON.stringify({G:{...G,inbox:[]},R})");
 for(const [mode,change] of [["dead","b.st='dead'"],["different chamber","b.ch='USH'"],["replacement","b.cdoffer.attempt=2"],["changed text","b.ver.USS.push({t:'program',v:1})"],["cloture already invoked","b.clo=1"],["removed bill","G.bills=G.bills.filter(x=>x!==b);G.done.unshift(b)"]]){
  check(st+" "+mode+" offers dismiss without mutation",()=>{setup();g(change);const before=snap();assert(g("itemH(G.inbox[0]).includes('Dismiss')"));g("inboxAct(G.inbox[0].id,'take')");assert.equal(snap(),before);assert(g("G.inbox[0].res.includes('no longer')"))});
 }
 check(st+" current compromise accepts recorded text exactly once",()=>{setup();g("inboxAct(G.inbox[0].id,'take')");assert(g("b.cdeal===1&&b.ver.USS.length===0&&G.inbox[0].st==='done'"));const before=snap();g("inboxAct(G.inbox[0].id,'take')");assert.equal(snap(),before)});
 check(st+" closed message expiry is truthful",()=>{setup();g("b.st='dead';G.inbox[0].due=G.n.q;expireInbox()");assert(g("G.inbox[0].res.includes('no longer')"))});
}
console.log((count-fail)+"/"+count+" passed");if(fail)process.exitCode=1;
