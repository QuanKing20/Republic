"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {ROOT,runtime}=require("./lib/desktop-runtime.js");
// The controlled fixtures use the real member generation, bill, obligation and inbox code.
const mods=["util.js","pack.js","data.js","helpers.js","parser.js","policy.js","economy.js","econ.js","justice.js","politics.js","congress.js","office.js","art.js","beliefs.js","world.js","campaign.js","alliance.js"];
function suite(){
 const result=[],controls=[];const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(JSON.stringify(a)+" != "+JSON.stringify(b))},check=(n,f)=>{try{f();result.push([n,true])}catch(e){result.push([n,false,String(e)])}};
 const snap=()=>JSON.stringify({G,R});
 for(const [home,party,seed] of [["OH","D",42],["TX","R",43]]){
  function fixture(){
   R=seed;G={pid:100,iid:1,n:{q:0,pp:party},home,S:{},off:0,leg:[],sen:[],USH:[],USS:[],pool:{},gov:{p:party},news:[],inbox:[],cap:3,ld:{},cm:{},bills:[],done:[],bid:1};
   const s=G.S[home]=mk(RAW.split(",").find(x=>x.startsWith(home+":")));
   G.me=Object.assign(nmem(party==="D"?5:-5,party),{id:0,P:1});
   const cr=nmem(G.me.dl,party);G.leg=[G.me,cr];IX=null;
   const o=obMake(cr,G.me,{id:99},"cosponsor");G.n.q=23;
   const b=Object.assign(mkB("Schools",[{t:"sp",k:"edu",d:10}],cr,s),{ch:"SH",lvl:"S",st:"calendar",ver:{},cos:[],cmt:{}});
   G.bills=[b];return {cr,o,b};
  }
  function called(){const f=fixture();obTick();eq(G.inbox.length,1);eq(f.o.called,23);eq(G.inbox[0].due,26);return f}
  check(home+" pending until age 24",()=>{const {o}=called();G.n.q=24;obTick();eq(o.st,"open");eq(G.inbox[0].st,"open");eq(G.inbox.length,1);controls.push(snap())});
  check(home+" late request closes at age 25",()=>{const {o}=called();G.n.q=25;const r=R,cap=G.cap;obTick();eq(o.st,"lapsed");eq(o.end,25);eq(G.inbox[0].st,"done");eq(G.inbox[0].end,25);eq(R,r);eq(G.cap,cap)});
  check(home+" unrelated receipt and completed receipt unchanged",()=>{const {o}=called();post("sto",{t:"Other",opts:[{id:"ok",l:"Noted"}]});G.inbox.push({...G.inbox[0],id:999,st:"done",end:23,res:"Original outcome"});const other=JSON.stringify(G.inbox.slice(1));G.n.q=25;obTick();eq(G.inbox[0].st,"done");eq(JSON.stringify(G.inbox.slice(1)),other);const state=snap();obTick();eq(snap(),state)});
  check(home+" uncalled expired obligation records end without new request",()=>{const {o}=fixture();G.n.q=25;obTick();eq(o.st,"lapsed");eq(o.end,25);eq(G.inbox.length,0)});
  check(home+" historical kept obligation stays intact",()=>{const {o}=called();o.st="kept";o.end=23;G.inbox[0].st="done";G.inbox[0].end=23;G.n.q=25;const state=snap();obTick();eq(snap(),state);controls.push(state)});
  check(home+" packed reload parity",()=>{called();G.n.q=25;const state=snap();obTick();const expected=snap();const z=JSON.parse(unpackText(packText(state)));G=z.G;R=z.R;IX=null;obTick();eq(snap(),expected);eq(G.inbox[0].st,"done");eq(G.ob[0].end,25)});
 }
 return {result,controls};
}
const run=new Function(mods.map(m=>fs.readFileSync(path.join(ROOT,"src",m),"utf8")).join("\n;\n")+"\nreturn ("+suite.toString()+")()")();
for(const [name,ok,error] of run.result)test(name,()=>assert.ok(ok,error));
for(const [st,pt,sd] of [["OH","D",42],["TX","R",43]])test("native "+st+" expired obligation blocks stale inbox choice after save/reload",()=>{
 const run=runtime(ROOT);
 run("render=()=>{};startFresh();newGame(__qaData);MN.on=0;G.intro=0;G.en=null",{st,pt,sd,nm:"Obligation QA",start:"office",age:45,se:"comp"});
 run(`(()=>{G.ob=[];G.inbox=[];G.dl=[];G.bills=[];const cr=members("SH").find(m=>!m.P);obMake(cr,G.me,{id:99},"cosponsor");G.n.q=23;const b=Object.assign(mkB("Schools",[{t:"sp",k:"edu",d:10}],cr,G.S[G.home]),{ch:"SH",lvl:"S",st:"calendar",ver:{},cos:[],cmt:{}});G.bills=[b];obTick();G.n.q=25})()`);
 assert.equal(run("G.inbox.find(x=>x.ob===G.ob[0].id).st"),"open");
 const saved=run("saveText()");
 const probe=()=>JSON.parse(run(`(()=>{obTick();const o=G.ob[0],it=G.inbox.find(x=>x.ob===o.id),before=JSON.stringify({dl:G.dl,cap:G.cap,r:R});inboxAct(it.id,"yes");inboxAct(it.id,"no");return JSON.stringify({status:o.st,end:o.end,receipt:it.st,receiptEnd:it.end,unchanged:before===JSON.stringify({dl:G.dl,cap:G.cap,r:R})})})()`));
 const first=probe();assert.deepEqual(first,{status:"lapsed",end:25,receipt:"done",receiptEnd:25,unchanged:true});
 assert.equal(run("loadText(__qaData)",saved),true);assert.deepEqual(probe(),first);
});
