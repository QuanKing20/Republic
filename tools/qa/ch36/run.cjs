"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {createHash}=require("node:crypto");
const {Bot}=require("../play/bot"),{STRATEGIES}=require("../play/strategies");
const {load}=require("../../../tests/harness"),install=require("./rule.cjs");
const hash=x=>createHash("sha256").update(x).digest("hex");
const base="156f6d1efd98c27453448afc173e7e9ff5dcf71f";
const jobs=[["PA","D",361703],["NC","R",361717],["MI","R",361729],["AZ","D",361741],["MA","D",361753],["OK","R",361769]]
 .flatMap(([st,pt,sd],i)=>["idle","chaos","cautious","statesman"].map(strategy=>({st,pt,sd,strategy,se:i<4?"comp":"safe"})));
function observe(rule){
 const events=[],run=resolve;
 resolve=function(C){
  const res=run(C);
  if(!C.player)return res;
  const event={q:G.n.q,k:C.k,yr:C.yr,won:res.winner===G.me,party:G.me.p,
   nominated:!!(C.nom[G.me.p]===G.me||C.ind===G.me)};
  events.push(event);
  if(!rule.eligible(C,res))return res;
  const prev=termsOf,rng=[R,G.sx.r];
  try{
   // Re-price the same final slate through the game's own three-way normalization.
   termsOf=rule.original;const a=shareOf(C);
   termsOf=rule.adjusted;const b=shareOf(C);
   const p=G.me.p;
   if(R!==rng[0]||G.sx.r!==rng[1])throw Error("observer consumed RNG");
   if(JSON.stringify(res.V)!==JSON.stringify((prev===rule.original?a:b).V))throw Error("counterfactual mismatch");
   Object.assign(event,{...rule.record(G),lean:C.dl,approval:appr(),a:a.V[p],b:b.V[p],
    winA:winP(a.V)===p,winB:winP(b.V)===p,three:!!C.ind});
  }finally{termsOf=prev}
  return res;
 };
 return events;
}
const start=(g,on)=>g.run("("+install+")("+on+")");
function play(job,on){
 const {strategy,st,pt,sd,se}=job,s=STRATEGIES[strategy];
 assert(!s.controlled&&!s.setup);
 const b=new Bot({st,pt,sd,se,start:s.start,...(s.age?{age:s.age}:{})});
 const g=b.g;
 assert(g.run("typeof ELX==='undefined'||ELX===0"));
 const races=g.run("("+observe+")(("+install+")("+on+"))");
 const row={on,races,office:[],checks:0,saves:[],initial:hash(g.run("saveText()"))};
 let prev=null,reloaded;
 for(let i=0;i<48;i++){
  s.quarter(b,i);b.tick();
  assert(!b.dead&&!b.crashed&&!b.errors.length,"bot failure "+JSON.stringify(b.errors.slice(0,1)));
  const [q,off,held,cash,age,valid]=g.run(`[G.n.q,G.off,["SH","SS","USH","USS"].reduce((n,c)=>n+members(c).filter(m=>m.P).length,0)+Number(!!G.gov.P)+Number(!!G.prs.P),G.cash,plAge(),[R,G.sx.r].every(Number.isFinite)]`);
  assert(q===i+1&&held===Number(off>=0)&&Number.isFinite(cash)&&cash>=0&&age>0&&age<95&&valid,"quarter invariant "+q);
  row.checks++;
  if(prev!==off)row.office.push([q,off]);
  prev=off;
  if(q===16||q===48){
   const text=g.run("saveText()");
   const fresh=load();fresh.run("render=function(){}");
   start(fresh,!on);
   assert(fresh.run("loadText(__qaData)",text),"cross load");
   assert.equal(hash(fresh.run("saveText()")),hash(text),"roundtrip");
   row.saves.push(hash(text));
   if(q===16){
    // Independently continue the same snapshot under its original rule.
    reloaded=new Bot({...b.cfg});
    start(reloaded.g,on);
    assert(reloaded.g.run("loadText(__qaData)",text));
    reloaded.lastEn=reloaded.g.run("G.en&&{yr:G.en.yr,k:G.en.k}");
   }
  }
  if(q>16&&q<=19){
   s.quarter(reloaded,i);reloaded.tick();
   assert(!reloaded.dead&&!reloaded.crashed&&!reloaded.errors.length);
   const live=hash(g.run("saveText()")),replay=hash(reloaded.g.run("saveText()"));
   (row.continuation??=[]).push({live,replay});
  }
  if(q===19)reloaded=null;
 }
 row.held=prev>=0;row.elections=b.m.elections.map(e=>[e.q,e.office,e.won]);
 row.bills=b.m.bills;
 return row;
}
function pair(i){
 const job=jobs[i],a=play(job,false),b=play(job,true);
 assert.equal(a.initial,b.initial,"unequal start");
 return {i,job,a,b};
}
module.exports={jobs,pair,start,base,hash};
if(require.main===module){
 const [dir,id]=process.argv.slice(2);
 const r=pair(Number(id));
 fs.writeFileSync(path.join(dir,id+".json"),JSON.stringify(r),{flag:"wx"});
 console.log(id,r.a.races.length,r.b.races.length,r.a.held,r.b.held);
}
