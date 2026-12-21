const vm=require('vm'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
function runtime(root){root=path.resolve(root);
const noop=()=>{},node={style:{setProperty:noop},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},setAttribute:noop,removeAttribute:noop,getAttribute:()=>null,addEventListener:noop,querySelector:()=>null,querySelectorAll:()=>[],appendChild:noop,append:noop};
const ctx=vm.createContext({MutationObserver:class {observe(){} disconnect(){}},console,URL,URLSearchParams,TextEncoder,TextDecoder,structuredClone,performance,location:{search:'?pid75=1&ch102=1&ch80=1&ch57cat=1',protocol:'http:',href:'http://localhost/'},document:{documentElement:node,body:node,addEventListener:noop,getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>({...node})},localStorage:{getItem:()=>null,setItem:noop,removeItem:noop},setTimeout:noop,clearTimeout:noop,requestAnimationFrame:noop,addEventListener:noop,innerWidth:1600,innerHeight:1000,navigator:{},matchMedia:()=>({matches:false,addListener:noop,addEventListener:noop})});ctx.window=ctx;
for(const m of fs.readFileSync(root+'/index.html','utf8').matchAll(/<script src="([^"]+)"/g)){if(['src/main.js','src/install.js'].includes(m[1]))continue;try{vm.runInContext(fs.readFileSync(root+'/'+m[1],'utf8'),ctx,{filename:m[1]})}catch(e){console.error(m[1],e.message);throw e}}
return s=>vm.runInContext(s,ctx);}

const root=process.argv[2]||"desktop-preview";
const g=runtime(root);
const run=s=>g(s), j=s=>JSON.parse(run("JSON.stringify("+s+")"));
function setup(st,pt,sd,office="pres"){
 run("render=()=>{};startFresh();newGame("+JSON.stringify({st,pt,sd,nm:"Avery Reed",start:"office",age:42})+")");
 run(`(()=>{G.me.acc=[1,2,3,4,5].map(i=>({q:0,t:"Law "+i,iss:["edu"],ch:"SH"}));G.yrs=12;G.me.hi=2;G.me.nid=60;G.run=${JSON.stringify(office)};G.camp=null;const b=balOf(G.home,${JSON.stringify(office)});G.me.pet=G.me.pet||{};G.me.pet[${JSON.stringify(office)}]=b.sig||0;G.cash=Math.max(G.cash,b.fee||0);ensureCamp(1)})()`);
 assert.equal(run("G.camp.k"),office);assert.equal(run("G.camp.depth"),1);assert.equal(run("G.camp.fl"),1,"prequalified ballot fixture filed through actual rules");
}

const pairs=[];
for(const cfg of [["OH","D",1,"pres"],["TX","R",43,"pres"],["VT","D",12,"gov"],["OH","D",95,"ush"],["TX","R",43,"ush"],["CA","D",7,"ush"]]){
 setup(...cfg);const initial=run("saveText()");
 const rows=[];
 for(const mode of ["passive","active"]){
  assert(run("loadText("+JSON.stringify(initial)+")"));
  for(let i=0;i<8&&!run("!!G.en");i++){
   if(mode==="active")run(`(()=>{const C=G.camp;if(!C||!inRace(C))return;for(let j=0;j<2&&G.cap>0;j++)fund();if(G.cash>=adAmt(C,0,"nat"))adBuy("rec",0,"nat");if(G.cash>=adAmt(C,0,"nat"))fieldBuy(0);if(G.cap>0)appear("s");const t=endTargets().find(t=>endYes(who(t.id)));if(t&&G.cap>0)askEnd(t.id)})()`);
   run("G.inbox=[];tick(1);G.inbox=[]")
  }
  assert(run("!!G.en&&G.en.pl"));rows.push({...j("({k:G.en.k,w:G.en.w,share:G.en.myShare,off:G.off})"),mode})
 }
 const pair={cfg,rows,delta:rows[0].share!=null&&rows[1].share!=null?rows[1].share-rows[0].share:null};pairs.push(pair);console.log("PAIR",JSON.stringify(pair))
}

const compared=pairs.filter(x=>x.delta!==null);assert.ok(compared.length>=3,"at least three comparable general elections");assert.ok(compared.filter(x=>x.delta>0).length>=Math.ceil(compared.length*.75),"active campaigning should improve most comparable shares");assert.ok(pairs.some(x=>x.rows[0].off===-1&&x.rows[1].off>=0),"effort must be able to change outcome");assert.ok(pairs.some(x=>x.rows[1].off===-1),"effort does not guarantee victory");console.log("PASS six paired campaign effort fixtures; not population-level balance evidence");
