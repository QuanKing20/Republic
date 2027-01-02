"use strict";
(function regression(){
 const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
 const {ROOT,runtime}=require("./desktop-runtime.js");
 const source=fs.readFileSync(path.join(ROOT,"src","congress.js"),"utf8");
 const start=source.indexOf("function conference("),end=source.indexOf("// ---- executive",start);
 const rs=source.indexOf("const tally="),re=source.indexOf(" ovRule=",rs);
 const rules=source.slice(rs,re).trim().replace(/,$/,";");
 assert.ok(start>=0&&end>start&&rs>=0&&re>rs);
 const execute=new Function("G","b","rolls","vp","CHN","NUMF",source.slice(start,end)+"\n"+rules+"\n"+`
 const PASSP={},vpOf=()=>vp,oth=c=>c==="USH"?"USS":"USH",cmte=()=>({chair:1,rank:2,mem:[]}),comIn=()=>"fin",who=id=>({id,ideo:0}),members=c=>Array.from({length:c==="USH"?435:100},(_,i)=>({id:i+100,ideo:0})),bv=(b,P)=>({...b,p:P,i:0}),vote=()=>1,log=(b,c,k,t)=>b.logs.push({c,k,t}),kill=(b,c,why)=>{b.st="dead";b.why=why},chamberVote=(b,c)=>{const [y,n,p,nv]=rolls[c];return {y,n,p,nv,M:members(c),yes:new Set(),t:{D:[0,0],R:[0,0]}}},settle=(M,b)=>b.settled.push(M.length),rcNote=()=>"";
 conference(b);return b;`);
 for(const p of ["D","R"])for(const org of ["USH","USS"])for(const mode of ["vp-yea","vp-nay","cloture","no-quorum","house-tie","majority","senate-nay","present-tie"])test(["conference",p,org,mode].join(" "),()=>{
  const G={home:"OH",ld:{USS:{maj:mode==="cloture"?(p==="D"?"R":"D"):p}},n:{pp:p}}, CHN={USH:"U.S. House",USS:"U.S. Senate"},NUMF=["d","per","budget","total","amt","cap","lvl"];
  const rolls={USH:mode==="house-tie"?[217,217,1,0]:[220,215,0,0],USS:({majority:[61,39,0,0],"senate-nay":[49,51,0,0],"no-quorum":[25,25,0,50],"present-tie":[25,25,1,49]})[mode]||[50,50,0,0]};
  const b={sp:{p},org,ch:org==="USH"?"USS":"USH",ver:{USH:[{t:"tax",k:"inc",d:1}],USS:[{t:"tax",k:"inc",d:3}]},st:"conference",logs:[],settled:[]};
  const vp={p:mode==="vp-nay"?(p==="D"?"R":"D"):p,ideo:mode==="vp-nay"?1:0};
  const out=execute(G,JSON.parse(JSON.stringify(b)),rolls,vp,CHN,NUMF),ok=["vp-yea","majority","present-tie"].includes(mode);
  assert.equal(out.st,ok?"exec":"dead");
  if(ok){assert.equal(out.fin[0].d,2);assert.equal(out.settled.length,2);const log=out.logs.find(x=>x.k==="conference vote"&&x.c==="USS").t;if(mode!=="majority")assert.match(log,/Vice President voted Yea/);else assert.doesNotMatch(log,/Vice President/)}
  if(mode==="cloture")assert.match(out.why,/filibustered/);
 });
 for(const [st,pt,sd] of [["OH","D",42],["TX","R",43]])test("native seeded conference tie, direct and restored "+st,()=>{
  const run=runtime(ROOT);
  run("render=()=>{};startFresh();newGame(__qaData);MN.on=0;G.intro=0",{st,pt,sd,nm:"Conference QA",start:"office",age:45,se:"comp"});
  run(`vpEnsure();var qaSp=G.USH.find(m=>!m.P&&m.p===G.ld.USS.maj),qaB=fileBill(mkB("Conference QA",[{t:"tax",k:"inc",d:1}],qaSp,h0()),"USH");
  qaB.st="conference";qaB.ch="USS";qaB.ver.USH=JSON.parse(JSON.stringify(qaB.p));qaB.ver.USS=JSON.parse(JSON.stringify(qaB.p));vpOf().ideo=bv(qaB,qaB.p).i;
  var qaId=qaB.id,qaBallots=ballots;ballots=(M,bb,b)=>{if(b.id!==qaId)return qaBallots(M,bb,b);const y=new Set(),L={y:[],n:[],p:[],nv:[]},limit=M.length===100?50:220;M.forEach((m,i)=>{m.v=i<limit?1:0;L[m.v?"y":"n"].push(m.id);if(m.v)y.add(m.id)});b._bl=L;return y};`);
  const saved=run("saveText()");
  function settleCase(){
   const before=run("R");
   const result=run(`var qaBill=G.bills.find(b=>b.id===qaId);conference(qaBill);JSON.stringify({st:qaBill.st,fin:qaBill.fin,rc:qaBill.rc,hist:qaBill.hist})`);
   assert.equal(run("R"),before);
   const b=JSON.parse(result);assert.equal(b.st,"exec");assert.equal(b.rc.find(x=>x.ch==="USS").y,50);assert.equal(b.rc.find(x=>x.ch==="USS").n,50);assert.ok(b.hist.some(x=>x.ev==="conference vote"&&/Vice President voted Yea/.test(x.t)));
   return result;
  }
  const direct=settleCase();assert.equal(run("loadText(__qaData)",saved),true);assert.equal(settleCase(),direct);
 });
})();
