"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {runtime,ROOT}=require("./lib/desktop-runtime");
const source=fs.readFileSync(path.join(ROOT,"src","storylines.js"),"utf8");
// Isolated, exact runtime story rules with adapters; native save and receipt exercises follow.
const prefix="const STY={},POL=[[\"tax\",\"Taxes\"]],posOf=()=>[0];let G,m,mem,cap,R;const who=id=>m&&id===m.id?m:null,remember=(...a)=>{if(a[0]&&!a[0].P)mem.push(a.slice(1));},sxSlot=()=>{if(!cap)return false;cap--;return true};";
const suite="\nconst cases=[];\nfunction check(n,f){try{cases.push([n,!!f()])}catch(e){cases.push([n,false,String(e)])}}\nfunction fixture(mode,stage,replay){G={off:0,me:{al:{pr:[9]}},n:{q:12}};m={id:9,nm:\"QA\",p:\"D\"};cap=3;mem=[];R=42;\nif(mode===\"dead\")m.out={how:\"died\"};if(mode===\"retired\")m.out={how:\"retired\"};if(mode===\"missing\")m=null;if(mode===\"ended\")G.me.al.pr=[];if(mode===\"citizen\")G.off=-1;\nlet s={stg:stage,d:{pid:9}};if(replay){[G,m,s]=JSON.parse(JSON.stringify([G,m,s]))}return s}\nfor(const replay of [false,true])for(const mode of [\"dead\",\"missing\",\"ended\",\"citizen\",\"live\",\"retired\"])for(const stage of [1,2]){\n const stale=![\"live\",\"retired\"].includes(mode),tag=mode+\" stage \"+stage+\" replay \"+replay;\n check(tag+\" prompt\",()=>{let s=fixture(mode,stage,replay);return !!STY.pro.ask(s)===!stale});\n check(tag+\" action\",()=>{let s=fixture(mode,stage,replay),before=JSON.stringify(s),v=STY.pro.act(s,stage===1?\"spon\":\"free\");return stale?v===false&&cap===3&&mem.length===0&&JSON.stringify(s)===before&&R===42:!!v&&cap===(stage===1?2:3)&&mem.length===1&&R===42});\n check(tag+\" expiry\",()=>{let s=fixture(mode,stage,replay),before=JSON.stringify(s);STY.pro.auto(s);return stale?mem.length===0&&JSON.stringify(s)===before&&cap===3&&R===42:mem.length===(stage===1?1:0)&&s.d[stage===1?\"w\":\"w2\"]===\"none\"&&cap===3&&R===42});\n}\nreturn cases;";
const i=source.indexOf("// ---- the protégé"),j=source.indexOf("// ---- the Vice President",i);
assert.ok(i>=0&&j>i);
const cases=new Function(prefix+"\n"+source.slice(i,j)+"\n"+suite)();
for(const [name,pass,error] of cases)test("protégé "+name,()=>assert.ok(pass,error));

function start(st,pt,sd,how){
 const run=runtime(ROOT);
 run("render=()=>{};startFresh();newGame(__qaData);MN.on=0;G.intro=0",{st,pt,sd,nm:"Mentor QA",start:"office",age:45,se:"comp"});
 assert.equal(run("G.off"),0);
 const ids=run(`(()=>{
   const m=nmem(G.me.dl,G.me.p);pool()[m.id]=m;wrS().pr=[m.id];
   const s=sxMake("pro",G.home,{p:{k:"p",id:m.id}},{pid:m.id,w:0,q0:G.n.q,r0:relOf(m)},"Mentoring QA");
   s.t=STY.pro.title(s);sxStage(s,1);G.cap=3;sxAsk(s,0);
   if(!s.pend||s.askId==null)throw Error("Expected live receipt");
   retire(m,__qaData,"Left office");return {sid:s.id,pid:m.id};
 })()`,how);
 return {run,ids};
}
for(const [st,pt,sd] of [["OH","D",42],["TX","R",43]]){
 test("seeded "+st+" deceased protégé receipt rejects action and expiry after reload",()=>{
  const {run,ids}=start(st,pt,sd,"died");
  assert.equal(run("loadText(saveText())"),true);
  const before=run(`JSON.stringify((()=>{const m=who(__qaData.pid),s=G.sx.st.find(x=>x.id===__qaData.sid);return {how:m.out.how,cap:G.cap,mem:m.mem||[],d:s.d,R,sr:G.sx.r}})())`,ids);
  assert.equal(JSON.parse(before).how,"died");
  assert.equal(run("sxDo(__qaData.sid,'spon')",ids),"");
  const after=run(`JSON.stringify((()=>{const m=who(__qaData.pid),s=G.sx.st.find(x=>x.id===__qaData.sid);return {how:m.out.how,cap:G.cap,mem:m.mem||[],d:s.d,R,sr:G.sx.r}})())`,ids);
  assert.equal(after,before);
  const expired=run(`JSON.stringify((()=>{const m=who(__qaData.pid),s=G.sx.st.find(x=>x.id===__qaData.sid),it=G.inbox.find(x=>x.id===s.askId);if(it)sxExpire(it);return {how:m.out.how,cap:G.cap,mem:m.mem||[],d:s.d,R,sr:G.sx.r}})())`,ids);
  assert.equal(expired,before);
 });
 test("seeded "+st+" living retired protégé remains available",()=>{
  const {run,ids}=start(st,pt,sd,"retired");
  assert.equal(run("loadText(saveText())"),true);
  const before=run("G.cap");
  assert.match(run("sxDo(__qaData.sid,'spon')",ids),/cosponsored/);
  assert.equal(run("G.cap"),before-1);
  assert.equal(run("G.sx.st.find(x=>x.id===__qaData.sid).d.w",ids),"spon");
 });
}
