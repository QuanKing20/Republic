"use strict";
// One isolated worker per runtime and arm. No changes to actions, playbooks or gate.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {hash,rules}=require("./rules.cjs"),{create}=require("./adapter.cjs");
const [rule,out]=process.argv.slice(2);
assert(rules.includes(rule));
const seeds=[41317,52709,61981,73237,84629];
const gate=fs.readFileSync(path.join(__dirname,"../../../tests/career-holdout.test.js"),"utf8");
const jobs=[...gate.matchAll(/\{ strategy: "(\w+)", st: "(\w+)", pt: "(\w+)", sd: (\d+), q: 64 \}/g)]
 .map(([,strategy,st,pt],i)=>({strategy,st,pt,sd:seeds[i],q:32}));
assert.equal(jobs.length,seeds.length);
const harness=require("../../../tests/harness"),load=harness.load;
let game,seed;
harness.load=(...args)=>game=create(rule,seed,()=>load(...args));
const {one}=require("../../career-bench");
const rows=[];
for(const job of jobs){
 seed=job.sd;
 const start=performance.now(),run=one(job),ms=Math.round(performance.now()-start);
 assert(!run.crashed&&!run.errors.length&&game.run("G.n.q")===32);
 const {won,lost,held,wonOffices,lostOffices,cash}=run.snaps[32];
 const text=game.run("saveText()");
 rows.push({job,ms,held,won,lost,wonOffices,lostOffices,cash,main:game.run("R"),story:game.run("G.sx.r"),digest:hash(text)});
 console.error(rule,process.version,seed,ms);
}
fs.writeFileSync(out,JSON.stringify({rule,node:process.version,v8:process.versions.v8,gate:hash(gate),rows},null,1)+"\n",{flag:"wx"});
