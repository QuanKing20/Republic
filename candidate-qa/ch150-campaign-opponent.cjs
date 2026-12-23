const vm=require('vm'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
function runtime(root){root=path.resolve(root);
const noop=()=>{},node={style:{setProperty:noop},dataset:{ch106:"1"},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},setAttribute:noop,removeAttribute:noop,getAttribute:()=>null,addEventListener:noop,querySelector:()=>null,querySelectorAll:()=>[],appendChild:noop,append:noop};
const ctx=vm.createContext({MutationObserver:class {observe(){} disconnect(){}},console,URL,URLSearchParams,TextEncoder,TextDecoder,structuredClone,performance,location:{search:'?pid75=1&ch102=1&ch80=1&ch57cat=1',protocol:'http:',href:'http://localhost/'},document:{documentElement:node,body:node,addEventListener:noop,getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>({...node})},localStorage:{getItem:()=>null,setItem:noop,removeItem:noop},setTimeout:noop,clearTimeout:noop,requestAnimationFrame:noop,addEventListener:noop,innerWidth:1600,innerHeight:1000,navigator:{},matchMedia:()=>({matches:false,addListener:noop,addEventListener:noop})});ctx.window=ctx;
for(const m of fs.readFileSync(root+'/index.html','utf8').matchAll(/<script src="([^"]+)"/g)){if(['src/main.js','src/install.js'].includes(m[1]))continue;try{vm.runInContext(fs.readFileSync(root+'/'+m[1],'utf8'),ctx,{filename:m[1]})}catch(e){console.error(m[1],e.message);throw e}}
return s=>vm.runInContext(s,ctx);}


const g=runtime(process.argv[2]||"desktop-preview");let n=0,f=0;
const check=(label,fn)=>{n++;try{fn();console.log("PASS",label)}catch(e){f++;console.log("FAIL",label,e.message)}};
for(const [st,pt] of [["OH","D"],["TX","R"]]){
 const setup=()=>g("render=()=>{};startFresh();newGame({st:'"+st+"',pt:'"+pt+"',sd:42,nm:'Opponent QA',start:'office',age:40});G.intro=0;MN.on=0;G.run='seat';G.camp=buildContest('seat',2028);G.camp.ph='gen';G.camp.nom[G.me.p]=G.me;globalThis.other=G.me.p==='D'?'R':'D';globalThis.a=G.camp.hop[other][0];G.camp.nom[other]=a;G.cash=10000;G.cap=4;G.inbox=[]");
 const snap=()=>g("JSON.stringify({G:{...G,inbox:[]},R})");
 for(const sub of ["atk","gaf"]){
  check(st+" "+sub+" removed opponent closes with no effect",()=>{setup();g("post('camp',{race:G.camp.id,opp:a.id,sub:'"+sub+"',opts:[{id:'ad',l:'Run ad'}]});G.camp.nom[other]=null");const b=snap();assert(g("itemH(G.inbox[0]).includes('Dismiss')"));g("inboxAct(G.inbox[0].id,'ad')");assert.ok(snap()===b,'career mutated');assert(g("G.inbox[0].st==='done'"))});
  check(st+" "+sub+" old opponent expiry cannot harm current race",()=>{setup();g("post('camp',{race:G.camp.id,opp:a.id,sub:'"+sub+"'});G.camp.nom[other]=null;G.inbox[0].due=G.n.q");const b=snap();g("expireInbox()");assert.ok(snap()===b,'career mutated');assert(g("G.inbox[0].res.includes('no longer')"))});
  check(st+" "+sub+" invalid live response cannot act",()=>{setup();g("post('camp',{race:G.camp.id,opp:a.id,sub:'"+sub+"'});");const b=g("saveText()");g("campAct(G.inbox[0],'dismiss')");assert.ok(g("saveText()")===b,'career mutated')});
 }
 check(st+" contrast ad targets named competitor even when another leads",()=>{setup();g("globalThis.b={...a,id:a.id+90000,nm:'Independent QA',p:'I'};G.camp.ind=b;post('camp',{race:G.camp.id,opp:b.id,sub:'gaf',opts:[{id:'ad',l:'Run ad'}]});globalThis.targeted=null;globalThis.origHit=hit;hit=(C,me,o)=>{targeted=o.id;return {back:false}};campAct(G.inbox[0],'ad');hit=origHit");assert(g("targeted===b.id&&G.inbox[0].st==='done'"))});
 check(st+" actual generated attack pins opponent",()=>{setup();g("G.camp.atk=1;G.camp.abs=2;globalThis.keepRnd=rnd;rnd=()=>0;try{campEvents(G.camp)}finally{rnd=keepRnd}");assert(g("G.inbox[0].opp===a.id&&G.inbox[0].race===G.camp.id"))});
}
console.log((n-f)+"/"+n+" passed");if(f)process.exitCode=1;
