"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {Bot}=require("../play/bot"),{STRATEGIES}=require("../play/strategies");
const {load}=require("../../../tests/harness"),legacy=require("../ch36/rule.cjs"),install=require("./rule.cjs");
const {hash}=require("../ch36/run.cjs");
const base="350e3968cad86299a376d34eaae35a57e7299996";
const seeds=[["WI","D",391021],["GA","R",391039],["NV","D",391057],["OH","R",391069],["NY","D",391081],["TN","R",391103],["TX","D",391117],["CA","R",391139]];
const jobs=seeds.flatMap(([st,pt,sd],i)=>["idle","chaos","cautious","statesman","help","pledge","selective"].map(strategy=>({st,pt,sd,strategy,se:i<4?"comp":i<6?"safe":"up"})));
const arms=job=>["pledge","selective"].includes(job.strategy)?[2]:[0,1,2];
function start(g,arm,checked=true){
 assert([0,1,2].includes(arm));
 return g.run(arm===1?"("+legacy+")(true)":"("+install+")(("+legacy+")(false),"+(arm===2)+","+(checked?require("./proof.cjs"):"null")+")");
}
function observe(rule){
 const races=[],intake=[],settle=resolve,act=inboxAct;
 inboxAct=function(id,choice){
  const i=G.inbox.find(x=>x.id===id);
  if(i?.k!=="con"||i.st!=="open"||!["help","pledge"].includes(choice))return act(id,choice);
  const cap=G.cap,prior=G.did;
  const result=act(id,choice);
  intake.push([G.n.q,choice,i.st==="done",cap-G.cap,G.did!==prior]);
  return result;
 };
 resolve=function(C){
  const r=settle(C);
  if(!C.player)return r;
  const e={q:G.n.q,k:C.k,won:r.winner===G.me};
  races.push(e);
  if(!rule.eligible(C,r))return r;
  const prev=termsOf,p=G.me.p,rng=[R,G.sx.r];
  try{
   termsOf=rule.original;const a=shareOf(C);
   termsOf=rule.adjusted;const b=shareOf(C);
   if(rng[0]!==R||rng[1]!==G.sx.r||JSON.stringify(r.V)!==JSON.stringify((prev===rule.original?a:b).V))throw Error("observer mismatch");
   Object.assign(e,{...rule.record(G),lean:C.dl,party:p,a:a.V[p],b:b.V[p],winA:winP(a.V)===p,winB:winP(b.V)===p});
  }finally{termsOf=prev}
  return r;
 };
 return {races,intake};
}
function act(b,i,strategy){
 if(STRATEGIES[strategy])STRATEGIES[strategy].quarter(b,i);
 else if(strategy==="selective"){
  // Work the same legislative agenda, but take cases only with matching active legislation.
  const answer=b.answerInbox;
  b.answerInbox=function(policy){
   return answer.call(this,it=>it.k!=="con"?policy(it):this.g.run(`(()=>{
    const x=G.inbox.find(i=>i.id===__qaData),c=G.con.find(c=>c.id===x.cid);
    return c&&G.cap>1&&G.bills.some(b=>b.sp.id===0&&!b.req&&b.qn>=G.n.q-1&&b.p.some(p=>(p.k||p.area)===c.iss))?"help":null;
   })()`,it.id));
  };
  try{STRATEGIES.statesman.quarter(b,i)}finally{b.answerInbox=answer}
 }else b.answerInbox(it=>it.k==="con"&&it.opts.includes(strategy)&&!it.lk.includes(strategy)?strategy:null);
}
function turn(b,i,strategy){
 act(b,i,strategy);
 b.tick();
 assert(!b.dead&&!b.crashed&&!b.errors.length&&b.q===i+1,"bot "+JSON.stringify(b.errors.slice(0,1)));
}
function play(job,arm,checked=true){
 const {strategy,st,pt,sd,se}=job,age=["statesman","selective"].includes(strategy)?45:undefined;
 const b=new Bot({st,pt,sd,se,start:"office",age}),g=b.g;
 assert(g.run("typeof ELX==='undefined'||ELX===0"));
 const rule=start(g,arm,checked);
 g.ctx.__rule39=rule;
 const row={arm,...g.run("("+observe+")(__rule39)"),office:[],checks:0,saves:[],resume:[],initial:hash(g.run("saveText()")),lean:g.run("G.me.dl")};
 let replay;
 for(let i=0;i<32;i++){
  turn(b,i,strategy);
  const q=i+1;
  const [off,n,cash,ageNow,valid]=g.run(`[G.off,["SH","SS","USH","USS"].reduce((s,c)=>s+members(c).filter(m=>m.P).length,0)+Number(!!G.gov.P)+Number(!!G.prs.P),G.cash,plAge(),[R,G.sx.r].every(Number.isFinite)]`);
  assert(n===Number(off>=0)&&cash>=0&&Number.isFinite(cash)&&ageNow>0&&ageNow<95&&valid,"invariant Q"+q);
  row.checks++;
  if(row.office.at(-1)?.[1]!==off)row.office.push([q,off]);
  if(q===16||q===32){
   const text=g.run("saveText()");
   const fresh=load();fresh.run("render=function(){}");
   if(!arm)start(fresh,2);
   assert(fresh.run("loadText(__qaData)",text),"import");
   assert.equal(hash(fresh.run("saveText()")),hash(text),"roundtrip");
   row.saves.push(hash(text));
   if(q===16){
    replay=new Bot({...b.cfg});start(replay.g,arm,checked);
    assert(replay.g.run("loadText(__qaData)",text));
    replay.lastEn=replay.g.run("G.en&&{yr:G.en.yr,k:G.en.k}");
   }
  }
  if(q>16&&q<=19){
   turn(replay,i,strategy);
   row.resume.push([hash(g.run("saveText()")),hash(replay.g.run("saveText()"))]);
   if(q===19)replay=null;
  }
 }
 row.held=row.office.at(-1)[1]>=0;
 row.elections=b.m.elections.map(e=>[e.q,e.office,e.won]);
 row.outcomes=g.run(`G.dl.filter(d=>d.k==="pledge"&&d.by==="me"&&d.cid).map(d=>[d.q,d.end??null,d.st])`);
 return row;
}
module.exports={jobs,arms,start,play,hash,base,act};
if(require.main===module){
 const [dir,id]=process.argv.slice(2),job=jobs[+id];
 const mode=process.argv[4]||"all";
 assert(["all","pilot","repeat"].includes(mode));
 for(const arm of mode==="repeat"?[2]:arms(job)){
  const row=play(job,arm,mode!=="pilot");
  fs.writeFileSync(path.join(dir,id+"-"+arm+".json"),JSON.stringify({job,row}),{flag:"wx"});
 }
}
