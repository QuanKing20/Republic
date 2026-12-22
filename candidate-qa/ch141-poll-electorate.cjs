const vm=require('vm'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
function runtime(root){root=path.resolve(root);
const noop=()=>{},node={style:{setProperty:noop},dataset:{ch106:"1"},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},setAttribute:noop,removeAttribute:noop,getAttribute:()=>null,addEventListener:noop,querySelector:()=>null,querySelectorAll:()=>[],appendChild:noop,append:noop};
const ctx=vm.createContext({MutationObserver:class {observe(){} disconnect(){}},console,URL,URLSearchParams,TextEncoder,TextDecoder,structuredClone,performance,location:{search:'?pid75=1&ch102=1&ch80=1&ch57cat=1',protocol:'http:',href:'http://localhost/'},document:{documentElement:node,body:node,addEventListener:noop,getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>({...node})},localStorage:{getItem:()=>null,setItem:noop,removeItem:noop},setTimeout:noop,clearTimeout:noop,requestAnimationFrame:noop,addEventListener:noop,innerWidth:1600,innerHeight:1000,navigator:{},matchMedia:()=>({matches:false,addListener:noop,addEventListener:noop})});ctx.window=ctx;
for(const m of fs.readFileSync(root+'/index.html','utf8').matchAll(/<script src="([^"]+)"/g)){if(['src/main.js','src/install.js'].includes(m[1]))continue;try{vm.runInContext(fs.readFileSync(root+'/'+m[1],'utf8'),ctx,{filename:m[1]})}catch(e){console.error(m[1],e.message);throw e}}
return s=>vm.runInContext(s,ctx);}


// Full runtime, controlled race and electorate snapshots; real save serialization.
const root=process.argv[2]||"desktop-preview",run=runtime(root);
const cases=[["OH","D","gov",1],["TX","R","uss",5],["OH","D","pres",2],["TX","R","ss",0],["OH","D","ush",0],["TX","R","seat",0]];
let n=0,failed=0;
for(const [st,pt,k,off] of cases){
 try{
  run('render=()=>{};startFresh();newGame('+JSON.stringify({st,pt,sd:43,nm:"Electorate QA",start:"office",age:48})+')');
  run(`G.off=${off};G.yrs=8;syncSeat();G.me.nid=24;G.me.fav=-10;G.me.dst.dl=30;G.S[G.home].lean=-20;G.camp=buildContest("${k}",NEXTY());G.run="${k}";G.camp.ph="gen";G.camp.nom[G.me.p]=G.me;G.camp.nom[G.me.p==="D"?"R":"D"]=G.camp.hop[G.me.p==="D"?"R":"D"][0];G.camp.dl=-20;cs(G.camp,G.me).nid=72;cs(G.camp,G.me).fav=12;G.pw=[]`);
  const save=run('saveText()'),rng=run('R');
  const ex=run(`cl(50+12*.5+Object.values(G.grp).reduce((a,g)=>a+g.rel,0)/Object.values(G.grp).length*.12+cl((G.me.p==="D"?1:-1)*("${k}"==="pres"?0:-20)*.1,-3,3)+(appr()-50)*.5,20,82)`);
  assert.equal(run('pwFavAmong()'),ex,"actual active electorate");
  assert.equal(run('pwNid()'),72);assert.equal(run('saveText()'),save);assert.equal(run('R'),rng);
  run('G.camp.out=1');assert.equal(run('pwRace().C'),null);assert.equal(run('pwNid()'),24,"withdrawn campaign does not leak recognition");
  const standing=run('pwFavAmong()'),old=run('G.camp.cs[G.me.id].fav');
  run('G.camp.cs[G.me.id].fav=99');
  assert.equal(run('pwFavAmong()'),standing,"withdrawn campaign favorability not reused");run('G.camp.cs[G.me.id].fav='+old);
  const archived=run('saveText()');assert(run('loadText('+JSON.stringify(archived)+')'));assert.equal(run('pwNid()'),24);assert.equal(run('pwFavAmong()'),standing);
  console.log("PASS electorate, withdrawn campaign, save and RNG",st,k);n++;
 }catch(e){console.error("FAIL",st,k,e.message);failed++}
}
console.log("TOTAL",n,cases.length);if(failed)process.exitCode=1;
