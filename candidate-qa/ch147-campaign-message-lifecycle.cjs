const vm=require('vm'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
function runtime(root){root=path.resolve(root);
const noop=()=>{},node={style:{setProperty:noop},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},setAttribute:noop,removeAttribute:noop,getAttribute:()=>null,addEventListener:noop,querySelector:()=>null,querySelectorAll:()=>[],appendChild:noop,append:noop};
const ctx=vm.createContext({MutationObserver:class {observe(){} disconnect(){}},console,URL,URLSearchParams,TextEncoder,TextDecoder,structuredClone,performance,location:{search:'?pid75=1&ch102=1&ch80=1&ch57cat=1',protocol:'http:',href:'http://localhost/'},document:{documentElement:node,body:node,addEventListener:noop,getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>({...node})},localStorage:{getItem:()=>null,setItem:noop,removeItem:noop},setTimeout:noop,clearTimeout:noop,requestAnimationFrame:noop,addEventListener:noop,innerWidth:1600,innerHeight:1000,navigator:{},matchMedia:()=>({matches:false,addListener:noop,addEventListener:noop})});ctx.window=ctx;
for(const m of fs.readFileSync(root+'/index.html','utf8').matchAll(/<script src="([^"]+)"/g)){if(['src/main.js','src/install.js'].includes(m[1]))continue;try{vm.runInContext(fs.readFileSync(root+'/'+m[1],'utf8'),ctx,{filename:m[1]})}catch(e){console.error(m[1],e.message);throw e}}
return s=>vm.runInContext(s,ctx);}



const g=runtime(process.argv[2]||"desktop-preview");
let pass=0,fail=0;
const check=(name,fn)=>{try{fn();pass++;console.log("PASS "+name)}catch(e){fail++;console.log("FAIL "+name+": "+e.message)}};
for(const cfg of [{st:"OH",pt:"D",sd:1219},{st:"TX",pt:"R",sd:43}]){
 g("render=()=>{};startFresh();newGame("+JSON.stringify({...cfg,nm:"QA campaign",start:"office",age:35})+");G.intro=0;MN.on=0;G.run='seat';G.camp=buildContest('seat',2028);G.camp.log.unshift({q:G.n.q,t:'you open a campaign for State House'});G.cap=4;G.cash=100;globalThis.initialCampaign=structuredClone({G,R})");
 // Isolate each scenario while preserving shared references between the player and nominees.
 const setup=()=>g("render=()=>{};({G,R}=structuredClone(initialCampaign));IX=null;msg='';cbcReset()");
 const subtypes=[["atk","town"],["eg","yes"],["gaf","high"]];
 for(const [sub,oid] of subtypes){
  const create=(race=true)=>g("G.inbox=[];"+(sub==="eg"?"G.camp.ph=\"gen\";G.camp.nom[G.me.p]=G.me;":"")+"post('camp',{key:'test-"+sub+"',sub:'"+sub+"',g:Object.keys(G.grp)[0],"+(race?"race:G.camp.id,":"")+"t:'test',opts:[{id:'"+oid+"',l:'test'}]})");
  const snap=()=>g("JSON.stringify({cap:G.cap,cash:G.cash,camp:G.camp,grp:G.grp,R})");
  const act=()=>g("campAct(G.inbox[0],'"+oid+"')");
  check(cfg.st+" "+sub+" replacement race unchanged",()=>{setup();create();g("G.camp.id++");const b=snap();act();assert(snap()===b,"new campaign effects changed");assert(g("G.inbox[0].st==='done'"))});
  check(cfg.st+" "+sub+" withdrawn race unchanged",()=>{setup();create();g("G.camp.out='withdrawn'");const b=snap();act();assert(snap()===b,"withdrawn campaign effects changed")});
  check(cfg.st+" "+sub+" valid race still resolves",()=>{setup();create();const b=snap();act();assert(snap()!==b,"live effect missing");assert(g("G.inbox[0].st==='done'"));const a=snap();act();assert(snap()===a,"repeated action applied twice")});
  check(cfg.st+" "+sub+" old save without race pin accepts live message",()=>{setup();create(false);const b=snap();act();assert(snap()!==b,"legacy live effect missing")});
  check(cfg.st+" "+sub+" old message predates current declaration",()=>{setup();create(false);g("G.inbox[0].q=0;G.camp.log[0].q=1");const b=snap();act();assert(snap()===b,"predating message applied")});
  if(sub==="atk"){
   for(const [reason,change] of [["replaced","G.camp.id++"],["withdrawn","G.run='none'"],["lost","G.camp.out='primary'"],["ended","G.camp.dead=1"],["legacy","delete G.inbox[0].race;G.inbox[0].q=-1"]])
    check(cfg.st+" expiry "+reason,()=>{setup();create();g("G.inbox[0].due=G.n.q;"+change);const before=snap();g("expireInbox()");assert.equal(g("G.inbox[0].st"),"expired");assert(before===snap(),"unrelated race penalized")});
   check(cfg.st+" live expiry exactly once",()=>{setup();create();const fav=g("G.inbox[0].due=G.n.q;cs(G.camp,G.me).fav");g("expireInbox();expireInbox()");assert.equal(g("cs(G.camp,G.me).fav"),fav-4)});
   check(cfg.st+" keep free reply available",()=>{setup();create();g("G.cap=0;G.cash=0;G.inbox[0].opts.push({id:'ad',l:'Ad'},{id:'ign',l:'Ignore'})");const before=snap();const h=g("itemH(G.inbox[0])");assert.equal((h.match(/ disabled/g)||[]).length,2);assert(h.includes("$"));g("inboxAct(G.inbox[0].id,'town');inboxAct(G.inbox[0].id,'ad')");assert(before===snap());assert.equal(g("G.inbox[0].st"),"open")});
   check(cfg.st+" ad quote and one render",()=>{setup();create();g("G.inbox[0].opts.push({id:'ad',l:'Ad'});G.cash=50000;globalThis.draws=0;render=()=>draws++");const h=g("itemH(G.inbox[0])");g("inboxAct(G.inbox[0].id,'ad')");assert.equal(g("draws"),1);assert(h.includes(g("hqMoney(50000-G.cash)")));assert(g("G.cash<50000"))});
  }
  check(cfg.st+" "+sub+" stale UI",()=>{setup();create();g("G.camp.id++");const h=g("itemH(G.inbox[0])");assert(h.includes("Dismiss")&&!h.includes("'"+oid+"'"))});
 }
 check(cfg.st+" newly generated attack has exact contest ID",()=>{setup();g("(()=>{G.inbox=[];G.camp.atk=1;G.camp.abs=2;G.camp.ph=\"gen\";G.camp.nom.D=G.camp.hop.D[0];G.camp.nom.R=G.camp.hop.R[0];const keepR=rnd;rnd=()=>0;try{campEvents(G.camp)}finally{rnd=keepR}})()");assert(g("G.inbox.length===1 && G.inbox[0].race===G.camp.id"))});
}
console.log(pass+"/"+(pass+fail)+" passed");if(fail)process.exitCode=1;
