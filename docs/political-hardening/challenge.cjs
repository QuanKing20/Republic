// Post-registration sensitivity analysis only. Reads captured reports. No game writes.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const legacy=require(path.resolve("tools/qa/gui/career-contract"));
const gate=require(path.resolve("tools/qa/gui/career-gate"));
const holdout=require(path.resolve("tools/qa/political/holdout"));
const raw=JSON.parse(fs.readFileSync(process.argv[2]));
const report=holdout.score(raw.rows);
const results=[];
function run(row,name,change,allowed){
 const r=structuredClone(row);
 change(r,r.milestones.outcome);
 const before=legacy.judge(r), after=gate.judge(r);
 results.push({state:r.scenario.state,seed:r.scenario.seed,name,before,after,detected:allowed.includes(after)});
}
const blocked=["integrity-failure","coverage-gap"];
for(const r of raw.rows){
 const o=r.milestones.outcome;
 run(r,"browser exception",x=>x.errors.push("test exception"),["interaction-failure"]);
 run(r,"missing final state",x=>delete x.final,["coverage-gap"]);
 run(r,"quarter sequence",x=>x.quarters[0].q++,["integrity-failure"]);
 if(gate.evaluate(r).outcome==="veto"){
   run(r,"deleted override vote",(_,b)=>b.votes=b.votes.filter(x=>x.kind!=="override"||x.ch!=="SH"),blocked);
   run(r,"deleted passage in veto",(_,b)=>b.votes=b.votes.filter(x=>x.kind!=="passage"||x.ch!=="SS"),blocked);
   run(r,"both chambers override yet bill dies",(x,b)=>{
     for(const v of b.votes.filter(v=>v.kind==="override")){
       const n=v.y+v.n+v.p+v.nv;
       const chamber=v.ch==="SH"?"House":"Senate";
       const label=chamber+", Yeas "+v.y+", Nays "+v.n;
       Object.assign(v,{y:n,n:0,p:0,nv:0});
       b.reason=b.reason.replace(label,chamber+", Yeas "+n+", Nays 0");
     }
     b.history.at(-1).t=b.reason;
   },["integrity-failure"]);
 }
 if(gate.judge(r)!=="legislative-slice-reached")continue;
 for(const ch of ["SH","SS"]) {
  run(r,ch+" submajority",(_,b)=>{
   const vote=b.votes.find(x=>x.kind==="passage" && x.ch===ch);
   const n=vote.y+vote.n+vote.p+vote.nv;
   // Keep a plurality and consistent narrative, below the majority of all members.
   const y=Math.floor(n/2);
   Object.assign(vote,{y,n:y-1,p:0,nv:n-2*y+1});
   const e=b.history.find(x=>x.ev==="passage" && x.ch===ch);
   e.t=e.t.replace(/Yeas \d+, Nays \d+/,"Yeas "+y+", Nays "+(y-1));
  },["integrity-failure"]);
  run(r,ch+" deleted passage",(_,b)=>b.votes=b.votes.filter(x=>x.kind!=="passage"||x.ch!==ch),blocked);
  run(r,ch+" scheduled only",(_,b)=>{
   for(const e of b.history)if(e.ch===ch&&e.ev==="hearing")e.t="Chair set a hearing for next quarter.";
  },blocked);
 }
}
console.log(JSON.stringify({revision:raw.revision,diagnosticPassed:report.diagnosticPassed,n:results.length,
 legacyFalseSuccess:results.filter(x=>x.before==="legislative-slice-reached").length,
 detected:results.filter(x=>x.detected).length,results},null,2));
assert.ok(results.every(x=>x.detected));
