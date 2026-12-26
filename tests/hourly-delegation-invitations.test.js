"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {runtime,ROOT}=require("./lib/desktop-runtime.js");
const source=fs.readFileSync(path.join(ROOT,"src","alliance.js"),"utf8");
const prefix="let G,mem,msg,roll;const wrS=()=>G.me.al,wrTies=()=>[],hn=(id,q)=>q===G.n.q+311?.1:roll,members=c=>c===\"USH\"?[{id:1,st:\"OH\"},{id:2,st:\"OH\"}]:[],relPeek=()=>0,sn=x=>x,cl=(x,a,b)=>Math.max(a,Math.min(b,x)),remember=(...x)=>mem.push(x),render=()=>{},post=(k,o)=>{if(G.inbox.some(i=>i.key===o.key&&i.st===\"open\"))return null;const i={k,q:G.n.q,st:\"open\",...o};G.inbox.push(i);return i};";
const suite="const results=[];\nfunction chk(n,f){try{results.push([n,!!f()])}catch(e){results.push([n,false,String(e)])}}\nfunction init(){G={me:{id:1,al:{}},n:{q:20},off:1,home:\"OH\",cap:3,inbox:[]};mem=[];roll=.5}\nfunction copy(replay){if(replay)G=JSON.parse(JSON.stringify(G))}\nfunction settle(it,oid){wrAskAct(it,oid,null,t=>{it.st=\"done\";it.res=t})}\nfunction duplicate(){wrAsk();G.n.q++;G.inbox.push({...G.inbox[0],q:G.n.q,key:\"dg21\"})}\nfor(const replay of [false,true]){\n chk(\"single open \"+replay,()=>{init();wrAsk();copy(replay);G.n.q++;wrAsk();return G.inbox.length===1});\n chk(\"legacy duplicate accept \"+replay,()=>{init();duplicate();copy(replay);settle(G.inbox[0],\"yes\");const dg=G.me.al.dg;copy(replay);settle(G.inbox[1],\"yes\");return G.cap===2&&mem.length===2&&G.me.al.dg===dg&&G.inbox[1].st===\"done\"});\n chk(\"decline duplicate \"+replay,()=>{init();duplicate();copy(replay);settle(G.inbox[0],\"no\");settle(G.inbox[1],\"yes\");return G.cap===3&&mem.length===0});\n chk(\"full retry \"+replay,()=>{init();wrAsk();G.cap=0;copy(replay);settle(G.inbox[0],\"yes\");if(G.me.al.dg!=null||G.inbox[0].st!==\"open\")return false;G.cap=1;settle(G.inbox[0],\"yes\");return G.cap===0&&mem.length===2&&G.inbox[0].st===\"done\"});\n chk(\"normal \"+replay,()=>{init();wrAsk();copy(replay);settle(G.inbox[0],\"yes\");return G.cap===2&&mem.length===2&&G.me.al.dg===20});\n chk(\"cooldown boundary \"+replay,()=>{init();wrAsk();settle(G.inbox[0],\"no\");copy(replay);G.n.q=25;wrAsk();if(G.inbox.length!==1)return false;G.n.q=26;wrAsk();return G.inbox.length===2});\n chk(\"expired invitation \"+replay,()=>{init();wrAsk();G.inbox[0].st=\"expired\";copy(replay);G.n.q=23;wrAsk();return G.inbox.length===2});\n chk(\"summit unaffected \"+replay,()=>{init();roll=.2;wrAsk();copy(replay);settle(G.inbox[0],\"no\");return G.me.al.sm===20&&G.me.al.dg==null&&G.cap===3});\n}return results;";
const startAt=source.indexOf("// opportunities that arrive on their own");assert.ok(startAt>=0);
const cases=new Function(prefix+"\n"+source.slice(startAt)+"\n"+suite)();
for(const [name,pass,error] of cases)test("delegation "+name,()=>assert.ok(pass,error));

function start(st,pt,sd){
 const run=runtime(ROOT);
 run("render=()=>{};startFresh();newGame(__qaData);MN.on=0;G.intro=0",{st,pt,sd,nm:"Delegation QA",start:"office",age:45,se:"comp"});
 run("setExec('gov',G.me,'defeated');G.off=1;G.cap=3;G.inbox=[];delete wrS().dg");
 assert.equal(run("G.off"),1);return run;
}
for(const [st,pt,sd] of [["OH","D",42],["TX","R",43]]){
 test("seeded "+st+" legacy duplicate delegation decisions after save/reload",()=>{
  const run=start(st,pt,sd);
  const ids=run('(()=>{const opt=[{id:"yes",l:"Host"},{id:"no",l:"Decline"}];return [post("ask",{sub:"deleg",key:"legacy1",dl:3,opts:opt}).id,post("ask",{sub:"deleg",key:"legacy2",dl:3,opts:opt}).id]})()');
  assert.equal(run("loadText(saveText())"),true);
  assert.equal(run("G.off"),1);
  run("G.cap=0;inboxAct(__qaData,'yes')",ids[0]);
  assert.equal(run("G.inbox.find(i=>i.id===__qaData).st",ids[0]),"open");
  assert.equal(run("wrS().dg==null"),true);
  run("G.cap=3;inboxAct(__qaData,'yes')",ids[0]);
  assert.equal(run("G.cap"),2);
  assert.equal(run("G.inbox.find(i=>i.id===__qaData).st",ids[0]),"done");
  const snapshot='JSON.stringify({cap:G.cap,dg:wrS().dg,R,m:members("USH").concat(members("USS")).filter(x=>x.st===G.home).map(x=>[x.id,x.mem||[]])})';
  assert.ok(run('members("USH").concat(members("USS")).some(x=>x.st===G.home&&(x.mem||[]).some(e=>e.t==="you hosted the delegation"))'));
  const before=run(snapshot);
  run("inboxAct(__qaData,'yes')",ids[1]);
  assert.equal(run(snapshot),before);
  assert.equal(run("G.inbox.find(i=>i.id===__qaData).st",ids[1]),"done");
 });
 test("seeded "+st+" generation refuses an unanswered delegation invitation",()=>{
  const run=start(st,pt,sd);
  run('(()=>{let q=20;for(;q<2000;q++){if(hn(G.me.id||1,q+311)<=.24&&hn(G.me.id||1,q*3+7)>=.35&&hn(G.me.id||1,q*3+7)<.6)break}if(q===2000)throw Error("No qualifying invitation quarter");G.n.q=q-1;post("ask",{key:"legacy",sub:"deleg",dl:3});G.n.q=q;})()');
  assert.ok(run('members("USH").concat(members("USS")).filter(m=>!m.P&&m.st===G.home&&relPeek(m)>=-5).length>=2'));
  const rng=run("R");run("wrAsk()");
  assert.equal(run('G.inbox.filter(i=>i.k==="ask"&&i.sub==="deleg"&&i.st==="open").length'),1);
  assert.equal(run("R"),rng);
 });
}
