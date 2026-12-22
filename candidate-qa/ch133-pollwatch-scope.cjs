const vm=require('vm'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
function runtime(root){root=path.resolve(root);
const noop=()=>{},node={style:{setProperty:noop},dataset:{ch106:"1"},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},setAttribute:noop,removeAttribute:noop,getAttribute:()=>null,addEventListener:noop,querySelector:()=>null,querySelectorAll:()=>[],appendChild:noop,append:noop};
const ctx=vm.createContext({MutationObserver:class {observe(){} disconnect(){}},console,URL,URLSearchParams,TextEncoder,TextDecoder,structuredClone,performance,location:{search:'?pid75=1&ch102=1&ch80=1&ch57cat=1',protocol:'http:',href:'http://localhost/'},document:{documentElement:node,body:node,addEventListener:noop,getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>({...node})},localStorage:{getItem:()=>null,setItem:noop,removeItem:noop},setTimeout:noop,clearTimeout:noop,requestAnimationFrame:noop,addEventListener:noop,innerWidth:1600,innerHeight:1000,navigator:{},matchMedia:()=>({matches:false,addListener:noop,addEventListener:noop})});ctx.window=ctx;
for(const m of fs.readFileSync(root+'/index.html','utf8').matchAll(/<script src="([^"]+)"/g)){if(['src/main.js','src/install.js'].includes(m[1]))continue;try{vm.runInContext(fs.readFileSync(root+'/'+m[1],'utf8'),ctx,{filename:m[1]})}catch(e){console.error(m[1],e.message);throw e}}
return s=>vm.runInContext(s,ctx);}


const root=process.argv[2]||"desktop-preview",run=runtime(root);
let count=0,fail=0;
for(const k of ["gov","uss","pres","ss","ush"]){
 try{
 run('render=()=>{};startFresh();newGame({st:"OH",pt:"D",sd:42,nm:"Avery Reed",start:"office",age:48})');
 run('G.n.q++;G.pw=[];pwRecord();G.pw[0].nid=99;G.pw[0].fav=98;G.pw[0].unf=1;G.n.q++');
 run(`G.camp=buildContest("${k}",NEXTY());G.run="${k}";G.camp.ph="gen";G.camp.nom[G.me.p]=G.me;G.camp.nom.R=G.camp.hop.R[0];cs(G.camp,G.me).nid=31`);
 assert.equal(run('pwRace().k'),k);assert.equal(run('pwHere(pwRace()).length'),0);
 const before=run('saveText()'),rng=run('R'),html=run('pollWatchH()');
 assert.equal(run('saveText()'),before);assert.equal(run('R'),rng);
 const sc=run('pwRace().scope'),expected=run('Math.round(pwTrue().nid)');
 assert(html.includes('Name identification</small><b>'+expected+'%'),"unrelated poll must not drive current recognition");
 assert(html.includes('of voters in '+sc+' can place your name'),"target audience");
 assert(html.includes('estimate: no poll of this race'),"estimate provenance");
 if(k==='pres')assert(html.includes('A nationwide race has no single district lean.'),"national scope");
 else {const dl=run('G.camp.dl');assert(html.includes(Math.abs(dl)<.5?'is evenly divided':'leans '+(dl>=0?'Democratic':'Republican')+' by '+Math.abs(Math.round(dl))+' point'),"contest lean");}
 assert(!html.includes("You currently hold this office."),"not incumbent in a new office");
 assert(html.includes("Favorability</small><b>"+run("Math.round(pwTrue().fav)")+"% / "+run("Math.round(pwTrue().unf)")+"%"));
 for(const mode of ["A","B","C","D"]){
  const v=run('Preview.press="'+mode+'";PWV=1;window.vN()');
  assert(v.includes("Name recognition</span><strong>"+expected+"%"),"active race estimate in "+mode);
  assert(v.includes("Current model estimates"),"active race estimate provenance "+mode);
 }
 const t=run('viab(pwRace().k).items[0].t.replace(/ \\(.*\\)/,"").toLowerCase()');assert(html.includes(t),"target office viability");
 run('pwRecord()');const nid=run('G.pw.at(-1).nid');const published=run('pollWatchH()');
 assert(published.includes('Name identification</small><b>'+nid+'%'));assert(published.includes('latest published poll'));
 assert(published.includes('Earlier polls of other races'));
 for(const mode of ['A','B','C','D']){const v=run('Preview.press="'+mode+'";PWV=1;window.vN()');assert(v.includes('Name recognition</span><strong>'+nid+'%'),'published recognition in '+mode);}
 const series=JSON.parse(run('(()=>{const old=lineChart;let got;lineChart=(s,o)=>{got=s;return old(s,o)};try{pollWatchH();return JSON.stringify(got)}finally{lineChart=old}})()'));
 for(const metric of ['Name identification','Favorable','Ballot: you (this race)']){
  const line=series.find(x=>x.n===metric);assert.equal(line.d[0],null);assert(Number.isFinite(line.d[1]));
 }
 const saved=run('saveText()');assert(run('loadText('+JSON.stringify(saved)+')'));assert.equal(run('pollWatchH()'),published);assert.equal(run('R'),rng);
 console.log("PASS scoped report, archive, save and RNG",k);count++;
 }catch(e){console.error("FAIL",k,e.message);fail++;}
}
console.log("TOTAL",count,5);if(fail)process.exitCode=1;
