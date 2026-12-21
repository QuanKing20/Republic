const vm=require('vm'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]||'desktop-preview');
const noop=()=>{},node={style:{setProperty:noop},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},setAttribute:noop,removeAttribute:noop,getAttribute:()=>null,addEventListener:noop,querySelector:()=>null,querySelectorAll:()=>[],appendChild:noop,append:noop};
const ctx=vm.createContext({MutationObserver:class {observe(){} disconnect(){}},console,URL,URLSearchParams,TextEncoder,TextDecoder,structuredClone,performance,location:{search:'?pid75=1&ch102=1&ch80=1&ch57cat=1',protocol:'http:',href:'http://localhost/'},document:{documentElement:node,body:node,addEventListener:noop,getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>({...node})},localStorage:{getItem:()=>null,setItem:noop,removeItem:noop},setTimeout:noop,clearTimeout:noop,requestAnimationFrame:noop,addEventListener:noop,innerWidth:1600,innerHeight:1000,navigator:{},matchMedia:()=>({matches:false,addListener:noop,addEventListener:noop})});ctx.window=ctx;
for(const m of fs.readFileSync(root+'/index.html','utf8').matchAll(/<script src="([^"]+)"/g)){if(['src/main.js','src/install.js'].includes(m[1]))continue;try{vm.runInContext(fs.readFileSync(root+'/'+m[1],'utf8'),ctx,{filename:m[1]})}catch(e){console.error(m[1],e.message);throw e}}
const run=s=>vm.runInContext(s,ctx);
const cases=run(`(()=>{
 const results=[],eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(JSON.stringify(a)+" != "+JSON.stringify(b))};
 function check(n,f){try{f();results.push([n,true])}catch(e){results.push([n,false,String(e)])}}
 function fixture(l,party,seed,inj){
  render=()=>{};startFresh();newGame({st:"OH",pt:party,sd:seed,nm:"Emergency QA",start:"office",age:40});G.off=l==="F"?2:1;if(l==="F")G.prs=G.me;else G.gov=G.me;
  G.n.q=4;G.ex.em[l]={q0:4,q1:8,k:"Flood"};
  const make=(lv,proc,nm)=>mkOrder(lv,{nm,key:"mw",doc:"ultra",proc,P:()=>[{t:"cmw",d:2,len:16,o:1}],g:[]});
  const a=make(l,0,"Emergency wage");const rule=make(l,1,"Procedural rule");
  const other=make(l==="F"?"S":"F",0,"Other jurisdiction");
  const x=G.ct.pend.find(x=>x.ord===a.id),c=ctOpen(x,a);
  const item=G.inbox.find(x=>x.cid===c.id&&x.sub==="ctarg"&&x.st==="open");
  if(!item)throw Error("expected actual court argument");
  if(inj){ctSet(c,[0],"enj");c.inv=[0]}
  return {a,rule,other,c,item,st:G.sto.find(s=>s.id===c.sid)}
 }
 for(const [l,party,seed] of [["S","D",42],["F","R",73]]){
  for(const inj of [false,true]){
   const label=l+" "+(inj?"enjoined":"active");
   check(label+" lapse closes docket, prompt and pending filing",()=>{const f=fixture(l,party,seed,inj);const rng=R,pr=JSON.stringify(G.ct.pr);G.n.q=8;lapse(l);
    eq([f.a.st,f.a.end,f.c.st,f.c.res,f.c.end,f.st.st,f.item.st,f.item.end],["lapsed",8,"closed","moot",8,"done","expired",8]);
    eq(G.ct.pend.some(x=>x.ord===f.a.id),false);eq(R,rng);eq(JSON.stringify(G.ct.pr),pr);
    for(const [sid,id] of f.a.refs){const L=G.S[sid].laws.find(x=>x.id===id);eq([L.st,L.items[0].st,L.items[0].blk.length],["repealed","ended",0])}
    eq([f.rule.st,f.other.st],["active","active"]);
   });
   check(label+" repeated lapse is idempotent",()=>{const f=fixture(l,party,seed,inj);G.n.q=8;lapse(l);const before=JSON.stringify([G,R]);lapse(l);eq(JSON.stringify([G,R]),before)});
   check(label+" save/reload replay preserves case state and RNG",()=>{const f=fixture(l,party,seed,inj);G.n.q=8;const snap=JSON.stringify([G,R]);lapse(l);const result=JSON.stringify([G,R]);const v=JSON.parse(snap);G=v[0];IX=null;R=v[1];lapse(l);eq(JSON.stringify([G,R]),result);eq(G.ct.cs.find(c=>c.id===f.c.id).res,"moot")});
  }
 }
 check("Ordinary revocation also closes an existing prompt and queued suit",()=>{const f=fixture("S","D",42,false);xRevoke(f.a.id);eq([f.a.st,f.c.st,f.c.res,f.item.st],["revoked","closed","moot","expired"]);eq(G.ct.pend.some(x=>x.ord===f.a.id),false)});
 return JSON.stringify(results);
})()`);
const rows=JSON.parse(cases);for(const [n,ok,e] of rows)console.log((ok?"PASS ":"FAIL ")+n+(e?": "+e:""));console.log(rows.filter(x=>x[1]).length+"/"+rows.length+" passed");if(rows.some(x=>!x[1]))process.exitCode=1;
