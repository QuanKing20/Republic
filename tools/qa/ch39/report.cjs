"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {jobs,arms,hash,base}=require("./run.cjs");
const out=path.resolve(__dirname,"../../../docs/ch39");
const digest=f=>hash(fs.readFileSync(path.join(__dirname,f)));
const hex=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
const count=(xs,p)=>xs.filter(p).length;
const core=["idle","chaos","cautious","statesman"];
function validate(rows,pilot=false){
 const expected=jobs.flatMap((job,i)=>(pilot?[2]:arms(job)).map(arm=>({i,arm,job})));
 assert.equal(rows.length,expected.length,"cohort");
 for(const [j,{i,arm,job}] of expected.entries()){
  const {job:entry,row:r}=rows[j];
  assert.deepEqual(entry,job,"job");
  assert.equal(r.arm,arm,"arm");
  assert.equal(r.checks,32,"coverage");
  assert(hex(r.initial)&&r.initial===rows.find(t=>t.job.sd===job.sd&&t.job.strategy===job.strategy).row.initial,"starting state");
  assert(r.saves.length===2&&r.saves.every(hex),"save evidence");
  assert(r.resume.length===3&&r.resume.every(pair=>pair.length===2&&pair.every(hex)),"resume evidence");
  assert(Number.isFinite(r.lean)&&r.office[0][0]===1&&r.office.every(([q,k],z)=>q<=32&&(!z||q>r.office[z-1][0])&&[-1,0,1,2,3,4,5].includes(k)),"office");
  assert.equal(r.held,r.office.at(-1)[1]>=0,"holding");
  assert.deepEqual(r.elections,r.races.map(e=>[e.q,e.k,e.won]),"observer");
  for(const e of r.races){
   assert(typeof e.won==="boolean"&&e.q>=1&&e.q<=32,"election");
   if(e.points===undefined)continue;
   assert(e.a>=0&&e.a<=1&&e.b>=0&&e.b<=e.a+1e-12&&e.points>=0&&e.points<=2.5,"share");
   assert.equal(e.won,arm?e.winB:e.winA,"winner");
   if(arm!==1){
    assert(e.failures>=Math.max(e.miss,e.broken)&&e.failures<=e.miss+e.broken,"failure count");
    assert(e.completed>=Math.max(e.kept,e.closed)&&e.completed<=e.kept+e.closed,"completion count");
    assert.equal(e.points,.625*Math.min(4,Math.max(e.failures-e.completed-1,0)),"deduction");
   }
  }
  if(arm===2){
   const quarters=new Set();
   for(const [q,kind,ok,spent,deal] of r.intake){
    assert(["pledge","help"].includes(kind)&&spent===Number(ok)&&ok===deal,"capacity charge");
    if(ok){assert(!quarters.has(q),"double intake");quarters.add(q)}
   }
   assert.equal(quarters.size,r.outcomes.length,"obligations");
   for(const [q,end,st] of r.outcomes){
    assert(quarters.has(q)&&((st==="open"&&end===null&&q+6>32)||(st==="kept"&&end>q&&end<=q+6)||(st==="broken"&&end===q+6)),"outcome");
   }
  }
 }
}
function metrics(group){
 const rows=group.map(t=>t.row),def=rows.flatMap(t=>t.races).filter(e=>e.points!==undefined);
 const cases=rows.flatMap(t=>t.outcomes),actions=rows.flatMap(t=>t.intake);
 return {n:rows.length,held:count(rows,r=>r.held),higher:count(rows,r=>r.office.some(([,o])=>o>0)),
  wins:count(rows.flatMap(t=>t.races),e=>e.won),races:rows.flatMap(t=>t.races).length,
  defenses:def.length,exposed:count(def,e=>e.points>0),flips:count(def,e=>e.winA!==e.winB),
  slots:actions.reduce((n,a)=>n+a[3],0),attempts:actions.length,kept:count(cases,c=>c[2]==="kept"),
  broken:count(cases,c=>c[2]==="broken"),pending:count(cases,c=>c[2]==="open")};
}
function analyze(rows){
 validate(rows);
 const group=(s,a)=>rows.filter(t=>t.job.strategy===s&&t.row.arm===a);
 const byStrategy={};
 for(const s of [...core,"help","pledge","selective"])byStrategy[s]=[0,1,2].map(a=>metrics(group(s,a)));
 const main=rows.filter(t=>core.includes(t.job.strategy));
 const splits={};
 for(const k of ["comp","safe","up","D","R"])splits[k]=[0,1,2].map(a=>metrics(main.filter(t=>t.row.arm===a&&(t.job.se===k||t.job.pt===k))));
 const discrepancies=rows.flatMap(({job,row:r})=>r.resume.flatMap(([x,y],j)=>x===y?[]:[[job.sd,job.strategy,r.arm,j+17]]));
 const rejection=[],active=byStrategy.statesman;
 if(discrepancies.length)rejection.push("continuation");
 if(active[2].held<active[0].held||active[2].higher<active[0].higher)rejection.push("active aggregate harm");
 for(const [i,t] of group("statesman",0).entries()){
  const v=group("statesman",2)[i];
  if(t.row.held&&!v.row.held)rejection.push("lost active office "+t.job.sd);
 }
 const rate=s=>splits[s][2].held/splits[s][2].n;
 if(rate("safe")<Math.max(rate("comp"),rate("up")))rejection.push("safe retention");
 const pass=a=>byStrategy.idle[a].held+byStrategy.chaos[a].held;
 if(pass(2)>=pass(0))rejection.push("no passive reduction");
 for(const s of ["help","pledge"]){
  if(byStrategy[s][2].held>=active[2].held)rejection.push(s+" retention");
  for(const [i,t] of group(s,2).entries()){
   const d=t.row.races.filter(e=>e.points!==undefined);
   if(d.length&&t.row.intake.some(a=>a[2])&&d.every(e=>!e.points&&!e.completed)&&
    group("idle",2)[i].row.races.some(e=>e.points>0))rejection.push(s+" avoided exposure "+t.job.sd);
  }
 }
 const v2=metrics(rows.filter(t=>t.row.arm===2));
 if(!v2.kept||!v2.slots)rejection.push("no paid completion");
 return {byStrategy,splits,discrepancies,rejection};
}
function collect(old,corrected){
 const read=(dir,i,a)=>JSON.parse(fs.readFileSync(path.join(dir,i+"-"+a+".json"),"utf8"));
 const rows=jobs.flatMap((job,i)=>arms(job).map(a=>read(a===2?corrected:old,i,a)));
 const pilot=jobs.map((job,i)=>read(old,i,2));
 validate(pilot,true);
 const summary=analyze(rows);
 const data={base,node:process.version,platform:process.platform,files:Object.fromEntries(["run.cjs","rule.cjs","proof.cjs","../ch36/rule.cjs"].map(f=>[f,digest(f)])),summary};
 for(const [file,value] of Object.entries({panel:rows,pilot,summary:data}))
  fs.writeFileSync(path.join(out,file+".json"),JSON.stringify(value)+"\n",{flag:"wx"});
 return summary;
}
if(require.main===module){
 const s=process.argv[2]?collect(...process.argv.slice(2)):analyze(require("../../../docs/ch39/panel.json"));
 console.log(JSON.stringify(s,null,2));
}
module.exports={validate,analyze,metrics,digest};
