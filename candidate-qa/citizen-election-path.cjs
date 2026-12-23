"use strict";
// Play through repeated local election cycles without injecting resources or
// deleting inbox items. Replay each election year from a real save.
const {runtime}=require("./long-career-continuity.cjs");
const assert=require("node:assert/strict"),path=require("node:path"),fs=require("node:fs");
const root=process.argv[2]||"desktop-preview",N=Number(process.argv[3]||16);
const states=fs.readFileSync(path.join(root,"src/data.js"),"utf8").match(/const RAW="([^"]+)"/)[1].split(",").map(s=>s.split(":")[0]);
const only=(process.argv[4]||"OH,TX").split(",");
assert(Number.isInteger(N)&&N>=4);
for(const st of only){
 const i=states.indexOf(st);
 assert(i>=0);
 const g=runtime(root);
 const cfg={st,sd:7411+i,pt:i%2?"D":"R",start:i%3?"citizen":"organizer",age:32,nm:"Local Candidate",pri:["edu","hlt"]};
 g("render=()=>{};startFresh();newGame("+JSON.stringify(cfg)+");G.intro=0;MN.on=0;pid75Sync('test')");
 const progress=[];
 const step=`(()=>{
  if(G.en&&!G.en.seen)enClose();
  const result={q:G.n.q,office:G.off};
  if(grCit()&&!G.camp&&filingLeft()!=null&&filingLeft()>=0&&avail("seat",NEXTY()).ok){
   const r=balRoute("seat");
   if(!r.ok){
    const gap=r.b.sig-r.have,plan=gap>0?grFieldRoute(gap):null;
    if(plan){
     for(const id of plan.ids)grPetition(id);
     for(let i=0;i<plan.firms;i++)grPetition("firm");
     if(!balRoute("seat").ok)throw Error("plan did not qualify");
    }else if(gap>0){
     for(let i=0;i<4&&G.cap>0&&!balRoute("seat").ok;i++)grPetition("walk")
    }
   }
   if(legal("seat").ok){
    const reason=setRun("seat");
    if(reason||!G.camp||!G.camp.fl||!inRace(G.camp))throw Error("eligible filing failed "+reason);
    result.filed=G.camp.how;
   }
  }
  const C=G.camp;
  if(G.cap>0)fund();
  if(C&&inRace(C)){
   if(G.cap>0)trailShift(["u","s","r"][G.n.q%3]);
   if(G.cap>0)outreach();
   const t=endTargets().find(t=>endYes(who(t.id)));
   if(t&&G.cap>0)askEnd(t.id);
   if(G.n.q%2===0&&G.cash>=adAmt(C,0,"nat"))adBuy("rec",0,"nat");
   if(G.cap>0)prepDebate()
  }
  if(!(G.cash>=0&&G.cap>=0&&Number.isFinite(G.cash)&&Number.isFinite(G.cap)))throw Error("invalid resources");
  tick(1);pid75Sync("test");
  if(G.n.q!==result.q+1)throw Error("did not advance");
  return JSON.stringify(result)
 })()`;
 try{
  for(let q=0;q<N;q+=4){
   const play=()=>Array.from({length:Math.min(4,N-q)},()=>JSON.parse(g(step)));
   const saved=g("saveText()"),a=play(),end=g("saveText()");
   assert(g("loadText("+JSON.stringify(saved)+")"),"cannot resume");
   const b=play();
   assert.deepEqual(a,b);
   assert(end===g("saveText()"),"save bytes diverged after quarter "+q);
   progress.push(...a);
  }
  console.log("PASS",st,JSON.stringify({N,start:cfg.start,filings:progress.filter(r=>r.filed).map(r=>[r.q,r.filed]),officeQuarters:progress.filter(r=>r.office>=0).length}));
 }catch(e){console.error("FAIL",st,progress.length,e.message,(e.stack||e.message).slice(-320));process.exitCode=1}
}
