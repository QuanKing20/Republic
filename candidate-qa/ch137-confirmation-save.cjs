const vm=require('vm'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
function runtime(root){root=path.resolve(root);
const noop=()=>{},node={style:{setProperty:noop},dataset:{ch106:"1"},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},setAttribute:noop,removeAttribute:noop,getAttribute:()=>null,addEventListener:noop,querySelector:()=>null,querySelectorAll:()=>[],appendChild:noop,append:noop};
const ctx=vm.createContext({MutationObserver:class {observe(){} disconnect(){}},console,URL,URLSearchParams,TextEncoder,TextDecoder,structuredClone,performance,location:{search:'?pid75=1&ch102=1&ch80=1&ch57cat=1',protocol:'http:',href:'http://localhost/'},document:{documentElement:node,body:node,addEventListener:noop,getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>({...node})},localStorage:{getItem:()=>null,setItem:noop,removeItem:noop},setTimeout:noop,clearTimeout:noop,requestAnimationFrame:noop,addEventListener:noop,innerWidth:1600,innerHeight:1000,navigator:{},matchMedia:()=>({matches:false,addListener:noop,addEventListener:noop})});ctx.window=ctx;
for(const m of fs.readFileSync(root+'/index.html','utf8').matchAll(/<script src="([^"]+)"/g)){if(['src/main.js','src/install.js'].includes(m[1]))continue;try{vm.runInContext(fs.readFileSync(root+'/'+m[1],'utf8'),ctx,{filename:m[1]})}catch(e){console.error(m[1],e.message);throw e}}
return s=>vm.runInContext(s,ctx);}


// Full game scripts; deliberately seed office and vacancy to isolate the real inbox and save/load routes.
const root=process.argv[2]||"desktop-preview",run=runtime(root);
for(const [st,pt,off,l,decision] of [["OH","D",3,"S","n"],["TX","R",5,"F","y"],["NE","D",0,"S","deadline"],["OH","D",3,"S","stale"]]){
 run('render=()=>{};startFresh();newGame('+JSON.stringify({st,pt,sd:43,nm:"Avery Reed",start:"office",age:42})+')');
 run(`G.off=${off};G.yrs=5;G.me.yrs=5;syncSeat();G.ex.nom=[];G.inbox=[];vacate("${l}",agOf("${l}","edu"),"resigned","controlled vacancy")`);
 assert.equal(run('G.ex.nom.length'),1);assert.equal(run('G.ex.nom[0].st'),"vote");assert.equal(run('G.inbox.filter(i=>i.sub==="cvote"&&i.st==="open").length'),1);
 assert.equal(run(`agOf("${l}","edu").head`),null);
 const saved=run('saveText()');assert(run('loadText('+JSON.stringify(saved)+')'));assert.equal(run('G.ex.nom[0].st'),"vote");
 const rng=run('R'),id=run('G.inbox.find(i=>i.sub==="cvote").id');
 if(decision==="deadline") run('G.n.q=G.inbox.find(i=>i.sub==="cvote").due;expireInbox()');
 else if(decision==="stale"){run("G.off=-1;syncSeat()");run(`inboxAct(${id},"n")`)}
 else run(`inboxAct(${id},"${decision}")`);
 assert.equal(run('G.ex.nom[0].st'),"done");
 assert.equal(run('G.inbox.find(i=>i.sub==="cvote").st'),decision==="deadline"||decision==="stale"?"expired":"done");
 if(decision==="n"||decision==="y")assert.equal(run('G.ex.nom[0].pv'),decision==="n"?0:1);
 if(decision==="stale")assert.equal(run('G.ex.nom[0].pv'),null);
 assert(run('G.ex.nom[0].nm===G.ex.nom[0].cands[G.ex.nom[0].idx]'));
 if(decision!=="stale")assert.equal(run('R'),rng);
 const done=run('saveText()');run(`inboxAct(${id},"y")`);assert.equal(run('saveText()'),done);
 assert(run('loadText('+JSON.stringify(done)+')'));assert.equal(run('G.ex.nom[0].st'),"done");
 console.log("PASS real confirmation inbox/nominee, save reload and single-use",st,l,decision);
}
