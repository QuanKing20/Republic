"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {runtime,ROOT}=require("./lib/desktop-runtime.js");
function check(source){
 const rules=source.slice(source.indexOf("const GRB_ENDORSED="),source.indexOf("// ---- Opposition research"));
 const harness=`
 const STY={},G={me:{},n:{q:1}},cl=(x,a,b)=>Math.max(a,Math.min(b,x)),sxLock=(x,t)=>x?null:t;
 let chair,g,o,draws,mem,benefits,slots;
 const who=()=>chair,oo=()=>o,ooStand=()=>({al:3}),grS=()=>g,rnd=()=>{draws++;return 0},ooC=()=>{benefits++},ooOrg=()=>{benefits++},remember=()=>{mem++},pchron=()=>{},sxSlot=()=>{slots++;return true},sxEnd=(s,t)=>{s.open=0;s.end=t};
 `+rules+`
 const results=[];
 for(const type of ["dead","missing","living","retired"])for(const replay of [false,true])for(const choice of ["pledge","out","cap","end","tick"]){
 chair=type==="missing"?null:{id:41,nm:"Chair",rel:12,...(type==="dead"?{out:{how:"died"}}:type==="retired"?{out:{how:"retired"}}:{})};
 g={};o={org:20,roles:[]};draws=mem=benefits=slots=0;
 let s={open:1,stg:0,t0:0,d:{cid:41},act:[]};
 if(replay){s=JSON.parse(JSON.stringify(s));chair=JSON.parse(JSON.stringify(chair));}
 const live=type==="living"||type==="retired",a=STY.grb.ask(s);
 let ok=live?!!a&&a.opts.length===5:a===null;
 if(choice==="tick"){STY.grb.step(s);ok=ok&&(live?s.open===1&&s.stg===1:s.open===0&&s.stg===0);}
 else{const r=STY.grb.act(s,choice);ok=ok&&(live?typeof r==="string"&&r.length>0&&mem===1&&draws===(choice==="end"?1:0)&&slots===(choice==="cap"?1:0)&&benefits>0:r===false&&draws===0&&mem===0&&slots===0&&benefits===0&&Object.keys(g).length===0&&o.roles.length===0&&!s.d.endorsed);}
 results.push([type+" "+choice+" replay="+replay,!!ok]);
 }return results;`;
 return new Function(harness)();
}
for(const [name,ok] of check(fs.readFileSync(path.join(ROOT,"src","grassroots.js"),"utf8")))test("county chair "+name,()=>assert.ok(ok,name));
for(const [st,pt,sd] of [["OH","D",42],["TX","R",43]])test("seeded "+st+" deceased county chair decision and save/reload",()=>{
 const run=runtime(ROOT);
 run("render=()=>{};startFresh();newGame(__qaData);MN.on=0;G.intro=0",{st,pt,sd,nm:"County Chair QA",start:"citizen",age:45,se:"comp"});
 const ids=JSON.parse(run('(()=>{const c=sxPerson(0,G.me.p);c.rel=12;pool()[c.id]=c;oo().org=20;const s=sxMake("grb",G.home,{c:{k:"p",id:c.id}},{cid:c.id},"County chair");s.t="A meeting with the county party";sxAsk(s,0);return JSON.stringify([s.id,c.id])})()'));
 assert.equal(run("G.sx.st.find(s=>s.id===__qaData).pend",ids[0]),1);
 run('who(__qaData).out={how:"died",q:G.n.q}',ids[1]);
 const snap=()=>run('JSON.stringify([G.cap,G.me.gr,G.me.oo,G.cash,R,G.sx.r,who(__qaData[1]),G.sx.st.find(s=>s.id===__qaData[0]).act])',ids);
 const before=snap();
 assert.equal(run('sxDo(__qaData,"pledge")',ids[0]),"");
 assert.equal(snap(),before);
 assert.equal(run("loadText(saveText())"),true);
 const saved=snap();
 assert.equal(run('sxDo(__qaData,"pledge")',ids[0]),"");
 assert.equal(snap(),saved);
 assert.equal(run('(()=>{const s=G.sx.st.find(x=>x.id===__qaData);STY.grb.step(s);return s.open})()',ids[0]),0);
 assert.equal(run('G.sx.hist.some(h=>h.id===__qaData)',ids[0]),true);
});
