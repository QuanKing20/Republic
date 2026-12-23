const vm=require('vm'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
function runtime(root){root=path.resolve(root);
const noop=()=>{},node={style:{setProperty:noop},dataset:{ch106:"1"},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},setAttribute:noop,removeAttribute:noop,getAttribute:()=>null,addEventListener:noop,querySelector:()=>null,querySelectorAll:()=>[],appendChild:noop,append:noop};
const ctx=vm.createContext({MutationObserver:class {observe(){} disconnect(){}},console,URL,URLSearchParams,TextEncoder,TextDecoder,structuredClone,performance,location:{search:'?pid75=1&ch102=1&ch80=1&ch57cat=1',protocol:'http:',href:'http://localhost/'},document:{documentElement:node,body:node,addEventListener:noop,getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>({...node})},localStorage:{getItem:()=>null,setItem:noop,removeItem:noop},setTimeout:noop,clearTimeout:noop,requestAnimationFrame:noop,addEventListener:noop,innerWidth:1600,innerHeight:1000,navigator:{},matchMedia:()=>({matches:false,addListener:noop,addEventListener:noop})});ctx.window=ctx;
for(const m of fs.readFileSync(root+'/index.html','utf8').matchAll(/<script src="([^"]+)"/g)){if(['src/main.js','src/install.js'].includes(m[1]))continue;try{vm.runInContext(fs.readFileSync(root+'/'+m[1],'utf8'),ctx,{filename:m[1]})}catch(e){console.error(m[1],e.message);throw e}}
return s=>vm.runInContext(s,ctx);}





const g=runtime(process.argv[2]||"desktop-preview");
let pass=0,fail=0;
const check=(name,fn)=>{try{fn();pass++;console.log("PASS",name)}catch(e){fail++;console.log("FAIL",name,e.message)}};
const post=(k,o)=>g("G.inbox=[];post("+JSON.stringify(k)+","+o+");G.inbox[0].id");
const act=(id,oid)=>g("inboxAct("+id+","+JSON.stringify(oid)+")");
const snap=()=>g("JSON.stringify({G:{...G,inbox:[]},R})");
const unchanged=(id,oid)=>{const before=snap();act(id,oid);assert(snap()===before,"stale action changed career");assert(g("G.inbox[0].st!=='open'"));assert(g("!!G.inbox[0].res"));act(id,oid);assert(snap()===before,"career state changed")};
for(const cfg of [{st:"OH",pt:"D",sd:42},{st:"TX",pt:"R",sd:43}]){
 g("render=()=>{};startFresh();newGame("+JSON.stringify({...cfg,nm:"Lifecycle QA",start:"office",age:48})+");G.intro=0;MN.on=0;G.cap=4;G.bud=100;G.cash=100");
 const base=g("saveText()"),reset=()=>{assert(g("loadText("+JSON.stringify(base)+")"));g("G.inbox=[];G.cap=4;G.bud=100;G.cash=100")};
 const bill=(mine=false)=>g("(()=>{let b=G.bills.find(b=>b.ch==='SH');if(!b)throw Error('no fixture bill');b.sp="+(mine?"G.me":"G.leg.find(m=>!m.P)")+";b.st='calendar';b.fv=G.n.q+1;return b.id})()");
 const exec=()=>{reset();g("G.off=1;syncSeat()")};
 const expire=()=>g("G.inbox[0].due=G.n.q;expireInbox()");
 for(const mode of ["replaced","withdrawn","nonentrant","legacy-before"]){
  check(cfg.st+" expiration: "+mode+" attack cannot damage today's campaign",()=>{reset();g("G.run='seat';G.camp=buildContest('seat',2028);G.camp.log.unshift({q:0,t:'you open a campaign for State House'})");post("camp","{sub:'atk',"+(mode==="legacy-before"?"":"race:G.camp.id,")+"opts:[{id:'ign'}]}");g(mode==="replaced"?"G.camp.id++":mode==="withdrawn"?"G.camp.out='withdrawn'":mode==="nonentrant"?"G.camp.hop[G.me.p]=G.camp.hop[G.me.p].filter(x=>x!==G.me);delete G.camp.cs[0]":"G.camp.log[0].q=G.n.q+1");const before=g("JSON.stringify({camp:G.camp,R})");expire();assert(g("JSON.stringify({camp:G.camp,R})")===before,"campaign state changed");assert(g("G.inbox[0].st==='expired'"))});
 }
 check(cfg.st+" live attack expiration keeps consequence exactly once",()=>{reset();g("G.run='seat';G.camp=buildContest('seat',2028);G.camp.cs[0].fav=20");post("camp","{sub:'atk',race:G.camp.id,opts:[{id:'ign'}]}");expire();assert.equal(g("G.camp.cs[0].fav"),16);expire();assert.equal(g("G.camp.cs[0].fav"),16)});
 check(cfg.st+" dead bill pledge rejected",()=>{reset();const id=bill();const it=post("grp","{bill:"+id+",g:Object.keys(G.grp)[0],side:1,opts:[{id:'pledge'}]}");g("G.done.push(G.bills.find(b=>b.id==="+id+"));G.done.at(-1).st='dead';G.bills=G.bills.filter(b=>b.id!=="+id+")");unchanged(it,"pledge")});
 check(cfg.st+" missing constituent reply closes without crash",()=>{reset();const it=post("con","{cid:999999,opts:[{id:'help'}]}");unchanged(it,"help")});
 check(cfg.st+" old trade cannot promise a dead bill",()=>{reset();const id=bill();const it=post("ask","{sub:'trade',bill:"+id+",mid:G.bills.find(b=>b.id==="+id+").sp.id,ch:'SH',opts:[{id:'yes'}]}");g("G.done.push(G.bills.find(b=>b.id==="+id+"));G.done.at(-1).st='dead';G.bills=G.bills.filter(b=>b.id!=="+id+")");unchanged(it,"yes")});
 check(cfg.st+" wrong chamber cannot cast stale vote",()=>{reset();const id=bill();const it=post("vote","{bill:"+id+",ch:'SH',opts:[{id:'y'}]}");g("G.bills.find(b=>b.id==="+id+").ch='SS'");unchanged(it,"y")});
 check(cfg.st+" live vote records and repeats safely",()=>{reset();const id=bill();const it=post("vote","{bill:"+id+",ch:'SH',opts:[{id:'y'}]}");act(it,"y");assert.equal(g("G.act['v'+"+id+"]"),1);const before=snap();act(it,"y");assert(snap()===before,"career state changed")});
 check(cfg.st+" invalid amendment doesn't spend counsel budget",()=>{reset();const id=bill(true),before=snap();g("offerAm("+id+",'nonexistent')");assert(snap()===before,"career state changed")});
 check(cfg.st+" valid amendment charges once",()=>{reset();const id=bill(true);const aid=g("amendOpts(G.bills.find(b=>b.id==="+id+"),G.bills.find(b=>b.id==="+id+").p)[0].id");g("offerAm("+id+","+JSON.stringify(aid)+")");assert.equal(g("G.bud"),98);assert.equal(g("G.bills.find(b=>b.id==="+id+").am"),1)});
 check(cfg.st+" stale executive request cannot act at other level",()=>{exec();const it=post("exec","{sub:'stf',ag:'edu',opts:[{id:'hire'}]}");g("G.off=2;syncSeat()");unchanged(it,"hire")});
 check(cfg.st+" ethics complaint cannot dismiss replacement official",()=>{exec();const it=post("exec","{sub:'eth',ag:'edu',mid:agOf('S','edu').head,opts:[{id:'fire'}]}");g("agOf('S','edu').head=agOf('S','hlt').head");unchanged(it,"fire")});
 check(cfg.st+" missing oversight case closes without crash",()=>{exec();const it=post("exec","{sub:'probe',pid:999999,opts:[{id:'stone'}]}");unchanged(it,"stone")});
 check(cfg.st+" resolved oversight case cannot be reopened",()=>{exec();g("G.ex.pr.push({id:123,l:'S',ag:'edu',st:'done'})");const it=post("exec","{sub:'probe',pid:123,opts:[{id:'stone'}]}");unchanged(it,"stone")});
 check(cfg.st+" nonexistent disaster cannot create emergency",()=>{exec();const it=post("exec","{sub:'dis',did:999999,opts:[{id:'decl'}]}");unchanged(it,"decl")});
 check(cfg.st+" missing federal aid target closes without crash",()=>{exec();g("G.off=2;syncSeat()");const it=post("exec","{sub:'fda',did:999999,opts:[{id:'full'}]}");unchanged(it,"full")});
 check(cfg.st+" expired order cannot launch a dispute",()=>{exec();g("G.ex.ord.push({id:123,l:'F',st:'lapsed',nm:'Test',doc:'fed',au:.5,refs:[]})");const it=post("exec","{sub:'disp',oid:123,opts:[{id:'sue'}]}");unchanged(it,"sue")});
 check(cfg.st+" replaced outbreak cannot respond to earlier outbreak",()=>{exec();const it=post("exec","{sub:'out',opts:[{id:'fund'}]}");g("G.ex.cr=[{k:'out',due:G.n.q+2,l:'S',sv:1,st:0}]");unchanged(it,"fund")});
 check(cfg.st+" expired dead bill lobby request cannot penalize relationship",()=>{reset();const id=bill();post("grp","{bill:"+id+",g:Object.keys(G.grp)[0],side:1,opts:[{id:'pledge'}]}");g("G.done.push(G.bills.find(b=>b.id==="+id+"));G.done.at(-1).st='dead';G.bills=G.bills.filter(b=>b.id!=="+id+")");const before=g("JSON.stringify(G.grp)");expire();assert(g("JSON.stringify(G.grp)")===before)});
 check(cfg.st+" resolved story cannot change player stance",()=>{reset();g("G.sto=[{id:987,k:'scandal',st:'done',lines:[],stance:'quiet'}]");const it=post("sto","{sid:987,opts:[{id:'defend'}]}");unchanged(it,"defend")});
 check(cfg.st+" old carrier offer cannot modify a bill in another chamber",()=>{reset();const id=bill(true);g("G.bills.find(b=>b.id==="+id+").ch='SS'");const it=post("carry","{bill:"+id+",ch:'SH',opts:[{id:'c'+G.sen.find(m=>!m.P).id}]}");unchanged(it,g("G.inbox[0].opts[0].id"))});
 check(cfg.st+" signature offer cannot amend bill after chamber transfer",()=>{reset();const id=bill(true);const aid=g("amendOpts(G.bills.find(b=>b.id==="+id+"),G.bills.find(b=>b.id==="+id+").p)[0].id");const it=post("sign","{bill:"+id+",offerCh:'SH',alts:[{a:"+JSON.stringify(aid)+"}],opts:[{id:'a0'}]}");g("G.bills.find(b=>b.id==="+id+").ch='SS'");unchanged(it,"a0")});
 check(cfg.st+" expired emergency message cannot extend new emergency",()=>{exec();g("G.ex.em.S={q0:0,q1:4,k:'Flood'}");const it=post("exec","{sub:'emx',l:'S',emQ:0,emEnd:4,opts:[{id:'ext'}]}");g("G.ex.em.S={q0:1,q1:5,k:'Wildfire'};G.ld.SH.maj=G.gov.p");unchanged(it,"ext")});
 check(cfg.st+" valid outbreak funding remains available",()=>{exec();g("G.ex.cr=[{k:'out',due:G.n.q+1,l:'S',sv:1,st:0}]");const it=post("exec","{sub:'out',opts:[{id:'fund'}]}");const r=g("h0().res");act(it,"fund");assert(g("h0().res")<r);assert(g("G.ex.cr[0].resp==='fund'"))});
 check(cfg.st+" delayed ethics leak cannot remove a replacement head",()=>{exec();g("(()=>{const a=agOf('S','edu'),hid=a.head;a.head=agOf('S','hlt').head;G.ex.cr=[{k:'leak2',l:'S',ag:'edu',hid,due:G.n.q}]})()");const head=g("agOf('S','edu').head");g("exCr()");assert.equal(g("agOf('S','edu').head"),head);assert.equal(g("G.ex.cr.length"),0)});
 check(cfg.st+" delayed inspector general report cannot fire replacement head",()=>{exec();g("(()=>{const a=agOf('S','edu'),hid=a.head;a.head=agOf('S','hlt').head;G.ex.cr=[{k:'ig',l:'S',ag:'edu',hid,bad:true,due:G.n.q}]})()");const head=g("agOf('S','edu').head");g("exCr()");assert.equal(g("agOf('S','edu').head"),head);assert.equal(g("G.ex.cr.length"),0)});
 check(cfg.st+" governor cannot issue a federal trade order",()=>{exec();const before=snap();g("xOrder('tariff',null)");assert(snap()===before,"state tariff altered career")});
 check(cfg.st+" stale invalid executive order cannot cost a slot",()=>{exec();const before=snap();g("xOrder('not-an-order',null)");assert(snap()===before,"invalid order altered career")});
 check(cfg.st+" housing story reports no success if no slot available",()=>{exec();g("G.cap=0");const before=snap();assert.equal(g("STY.hou.act({d:{}},'fast')"),false);assert(snap()===before)});
 check(cfg.st+" valid housing order signs and spends one slot",()=>{exec();const before=g("G.ex.ord.length"),slots=g("G.cap");assert(g("STY.hou.act({d:{}},'fast')").includes("signed"));assert.equal(g("G.cap"),slots-1);assert.equal(g("G.ex.ord.length"),before+1)});
 check(cfg.st+" invalid cabinet selection cannot alter nominee",()=>{exec();g("G.ex.nom=[{id:123,l:'S',ag:'edu',st:'pick',cands:[]}]");const before=snap();assert(g("appoint(123,9)").includes("no longer available"));assert(snap()===before)});
 check(cfg.st+" valid staffing decision costs and improves agency",()=>{exec();const it=post("exec","{sub:'stf',ag:'edu',opts:[{id:'hire'}]}");const a=g("agOf('S','edu').hx"),r=g("h0().res");act(it,"hire");assert.equal(g("agOf('S','edu').hx"),a+18);assert(g("h0().res")<r);assert(g("G.inbox[0].st==='done'"))});
}
console.log(pass+"/"+(pass+fail)+" passed");if(fail)process.exitCode=1;
