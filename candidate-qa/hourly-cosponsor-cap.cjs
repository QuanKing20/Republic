'use strict';
// Focused runtime-module test with controlled external dependencies. Run: node candidate-qa/hourly-cosponsor-cap.cjs desktop-preview
function suite(util,alliance){
 const make=new Function(util+'\nconst HL={};\n'+alliance+`
 let chamber="SH";
 function pch(){return chamber}
 function who(id){return id===0?G.me:G.people[id]}
 function remember(m,k,v,t,b){G.trace.push(["memory",m.id,k,v,t,b])}
 function log(b,c,k,t){G.trace.push(["log",b.id,c,k,t])}
 function pub(k,v,t){G.trace.push(["pub",k,v,t])}
 function render(){}
 function setup({seed=42,cos=[2,3,4,5],party="D",cap=3,stage="calendar",billCh="SH",playerCh="SH",own=false}={}){
   R=seed; chamber=playerCh; msg="";
   G={home:seed===43?"TX":"OH",me:{id:0,P:1,p:"D",nm:"Player"},people:{1:{id:1,p:party,nm:"Sponsor"},7:{id:7,p:"D",nm:"Leader"}},bills:[{id:10,ch:billCh,st:stage,sp:{id:own?0:1},cos:cos.slice(),t:"Schools"}],cap,n:{q:4},ld:{SH:{maj:"D",lead:7,min:7}},trace:[]};
 }
 function snapshot(){return JSON.stringify({G,R,chamber})}
 function restore(raw){const s=JSON.parse(raw);G=s.G;R=s.R;chamber=s.chamber;msg=""}
 return {setup,snapshot,restore,join:()=>cosJoin(10),ask:()=>cosAsk(10,1),read:()=>({G:JSON.parse(JSON.stringify(G)),R,msg}),draw:()=>rnd()};
 `);
 const h=make(),out=[];
 function assert(v,m){if(!v)throw Error(m)}
 function check(name,fn){try{fn();out.push({name,pass:true})}catch(e){out.push({name,pass:false,error:e.message})}}
 for(const [seed,party] of [[42,"D"],[43,"R"]])check("full "+party+" NPC bill refuses player without side effects, seed "+seed,()=>{
  h.setup({seed,party});const before=h.snapshot();h.join();assert(h.snapshot()===before,"full bill changed state");assert(/maximum 4/.test(h.read().msg),"missing full-bill message");
 });
 check("overfull legacy record retained without new signature",()=>{h.setup({cos:[2,3,4,5,6]});const before=h.snapshot();h.join();assert(h.snapshot()===before,"legacy list or player state changed")});
 check("valid fourth same-party signature retains cost and goodwill",()=>{h.setup({cos:[2,3,4]});h.join();const {G,R}=h.read();assert(G.bills[0].cos.join(",")==="2,3,4,0"&&G.cap===2,"valid signature or cost incorrect");assert(G.trace.some(x=>x[0]==="memory"&&x[1]===1&&x[3]===2.2),"expected sponsor goodwill");assert(R===42,"RNG changed")});
 check("valid fourth cross-party signature retains political consequences",()=>{h.setup({seed:43,party:"R",cos:[2,3,4],stage:"committee"});h.join();const {G,R}=h.read();assert(G.bills[0].cos.length===4&&G.cap===2&&G.me.al.xp===.8,"cross-party record wrong");assert(G.trace.some(x=>x[0]==="pub")&&G.trace.some(x=>x[0]==="memory"&&x[1]===7&&x[3]===-.8),"missing public or leadership consequence");assert(R===43,"RNG changed")});
 check("existing player signature remains idempotent at capacity",()=>{h.setup({cos:[2,3,4,0]});const before=h.snapshot();h.join();assert(h.snapshot()===before&&/already a co-sponsor/.test(h.read().msg),"duplicate not recognized")});
 check("other chamber and closed bill remain inaccessible",()=>{for(const o of [{billCh:"SS"},{stage:"law"},{cap:0,cos:[2,3,4]}]){h.setup(o);const before=h.snapshot();h.join();assert(h.snapshot()===before,"ineligible action mutated state")}});
 check("existing player ask limit remains intact",()=>{h.setup({own:true});const before=h.snapshot();h.ask();assert(h.snapshot()===before&&/at most 4/.test(h.read().msg),"ask limit altered")});
 check("serialized state and RNG continuation equivalent after valid join and full rejection",()=>{h.setup({seed:43,party:"R",cos:[2,3,4]});h.join();const saved=h.snapshot();h.join();const draw=h.draw(),after=h.snapshot();h.restore(saved);h.join();assert(h.draw()===draw&&h.snapshot()===after,"resume differs");h.setup({seed:42});const full=h.snapshot();h.join();const d=h.draw(),end=h.snapshot();h.restore(full);h.join();assert(h.draw()===d&&h.snapshot()===end,"full rejection replay differs")});
 return out;
}
const fs=require("node:fs"),path=require("node:path");
const root=path.resolve(process.argv[2]||"desktop-preview");
const results=suite(fs.readFileSync(path.join(root,"src/util.js"),"utf8"),fs.readFileSync(path.join(root,"src/alliance.js"),"utf8"));
for(const r of results)console.log((r.pass?"PASS ":"FAIL ")+r.name+(r.error?": "+r.error:""));
console.log(results.filter(r=>r.pass).length+"/"+results.length+" passed");
if(results.some(r=>!r.pass))process.exitCode=1;
