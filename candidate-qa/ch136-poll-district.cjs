const vm=require('vm'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
function runtime(root){root=path.resolve(root);
const noop=()=>{},node={style:{setProperty:noop},dataset:{ch106:"1"},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},setAttribute:noop,removeAttribute:noop,getAttribute:()=>null,addEventListener:noop,querySelector:()=>null,querySelectorAll:()=>[],appendChild:noop,append:noop};
const ctx=vm.createContext({MutationObserver:class {observe(){} disconnect(){}},console,URL,URLSearchParams,TextEncoder,TextDecoder,structuredClone,performance,location:{search:'?pid75=1&ch102=1&ch80=1&ch57cat=1',protocol:'http:',href:'http://localhost/'},document:{documentElement:node,body:node,addEventListener:noop,getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>({...node})},localStorage:{getItem:()=>null,setItem:noop,removeItem:noop},setTimeout:noop,clearTimeout:noop,requestAnimationFrame:noop,addEventListener:noop,innerWidth:1600,innerHeight:1000,navigator:{},matchMedia:()=>({matches:false,addListener:noop,addEventListener:noop})});ctx.window=ctx;
for(const m of fs.readFileSync(root+'/index.html','utf8').matchAll(/<script src="([^"]+)"/g)){if(['src/main.js','src/install.js'].includes(m[1]))continue;try{vm.runInContext(fs.readFileSync(root+'/'+m[1],'utf8'),ctx,{filename:m[1]})}catch(e){console.error(m[1],e.message);throw e}}
return s=>vm.runInContext(s,ctx);}



const run=runtime(process.argv[2]||"desktop-preview");
let count=0,fail=0;
for(const [st,pt,sd,k,start] of [["OH","D",42,"ss","office"],["OH","D",42,"ush","office"],["TX","R",43,"seat","citizen"],["TX","R",43,"ss","citizen"],["TX","R",43,"ush","citizen"]]){
 try{
  run('render=()=>{};startFresh();newGame('+JSON.stringify({st,pt,sd,start,age:48,nm:"District QA"})+')');
  run('G.camp=buildContest('+JSON.stringify(k)+',NEXTY());G.run='+JSON.stringify(k)+';G.camp.ph="gen";G.camp.nom[G.me.p]=G.me;G.camp.nom[G.me.p==="D"?"R":"D"]=G.camp.hop[G.me.p==="D"?"R":"D"][0];G.pw=[]');
  const expected=run('(()=>{const s=G.camp.seat,k=contestOffice(G.camp),state=sn(s.st||G.camp.st||G.home);return k==="seat"?state+" State House seat "+(G.leg.findIndex(x=>x.id===s.id)+1):state+" "+(k==="ss"?"State Senate":"U.S. House")+" district "+s.dist})()');
  const home=run('G.me.dst.nm');
  assert.notEqual(home,expected);
  const save=run('saveText()'),rng=run('R');
  assert.equal(run('pwRace().scope'),expected);assert.equal(run('pwBallot().scope'),expected);
  assert(run('pollWatchH()').includes(expected));assert.equal(run('saveText()'),save);assert.equal(run('R'),rng);
  const legacy=run('(()=>{const r=pwRace();return JSON.stringify({q:G.n.q-1,k:r.k,rk:[r.k,r.yr,G.me.dst.nm,r.ph].join("|"),sc:G.me.dst.nm,nid:99})})()');
  run('G.pw.push('+legacy+');pwRecord()');assert.equal(run('pwHere(pwRace()).length'),1);assert.equal(run('G.pw[0].sc'),home);assert.equal(run('G.pw.at(-1).sc'),expected);assert.equal(run('pw106Total(G.pw.at(-1))'),100);
  const saved=run('saveText()');assert(run('loadText('+JSON.stringify(saved)+')'));assert.equal(run('pwRace().scope'),expected);assert.equal(run('G.pw[0].sc'),home);assert.equal(run('R'),rng);
  console.log("PASS target scope",st,k,expected);count++;
 }catch(e){console.error("FAIL",st,k,e.message);fail++}
}
for(const [st,pt,sd,k] of [["OH","D",42,"gov"],["TX","R",43,"uss"],["OH","D",42,"pres"]]){
 try{run('render=()=>{};startFresh();newGame('+JSON.stringify({st,pt,sd,start:"office",age:48,nm:"District QA"})+')');run('G.camp=buildContest('+JSON.stringify(k)+',NEXTY());G.run='+JSON.stringify(k)+';G.camp.ph="gen";G.camp.nom[G.me.p]=G.me;G.camp.nom[G.me.p==="D"?"R":"D"]=G.camp.hop[G.me.p==="D"?"R":"D"][0]');assert.equal(run('pwRace().scope'),k==="pres"?"Nationwide":st==="OH"?"Ohio":"Texas");console.log("PASS statewide/national",st,k);count++}catch(e){console.error("FAIL",st,k,e.message);fail++}
}
console.log("TOTAL",count,8);if(fail)process.exitCode=1;
