"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const D = require("../tools/qa/lab/distributed-careers");
const { JobStore } = require("../tools/qa/lab/jobstore");
const jobs = Array.from({length:8},(_,i)=>({type:"play",spec:{sd:i,quarters:40,strategy:i%3 ? "climber":"planner"}}));

test("duration-balanced plans preserve the exact cases on every shard count",()=>{
  for (const count of [1,2,4,8]) {
    const shards = D.balance(jobs,count);
    assert.equal(shards.length,count);
    assert.deepEqual(shards.flatMap(s=>s.cases.map(c=>c.spec.sd)).sort(),jobs.map(c=>c.spec.sd));
    assert.deepEqual(shards,D.balance(jobs,count));
  }
  assert.throws(()=>D.balance([jobs[0],jobs[0]],2),/Duplicate/);
  const heavy = D.balance(jobs,2); assert.ok(heavy[0].ms === heavy[1].ms);
});

test("assembly refuses missing, duplicate, foreign and damaged proof before writing output",t=>{
  const root = fs.mkdtempSync(path.join(os.tmpdir(),"Republic shards with spaces "));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  const proof = {schema:1,commit:"a".repeat(40),tree:"b".repeat(40),seed:D.SEED,node:process.version,run:"9",attempt:"1"};
  const ctx = {proof,stamp:"exact",shards:D.balance(jobs,2)};
  const src = path.join(root,"input"), out = path.join(root,"output");
  for (const s of ctx.shards) {
    const dir = path.join(src,"shard-"+s.index);
    const store = new JobStore(path.join(dir,"jobs"),ctx.stamp);
    for (const j of s.cases) store.put(j,{ok:true,res:{findings:[],metrics:{quarters:40},label:"test"},wall:7});
    D.writeProof(dir,ctx,s);
  }
  const f = path.join(src,"shard-1","proof.json");
  const original = fs.readFileSync(f,"utf8");
  for (const change of [{index:2},{commit:"0".repeat(40)},{tree:"f".repeat(40)},{seed:8},{attempt:"2"},{files:[]},{files:[...JSON.parse(original).files,JSON.parse(original).files[0]]}]) {
    fs.writeFileSync(f,JSON.stringify({...JSON.parse(original),...change}));
    assert.throws(()=>D.assemble(ctx,src,out));
    assert.equal(fs.existsSync(out),false);
  }
  fs.writeFileSync(f,original);
  const [caseName] = JSON.parse(original).files[0], casePath = path.join(src,"shard-1","jobs",caseName);
  const result = fs.readFileSync(casePath,"utf8");
  fs.writeFileSync(casePath,result+" ");
  assert.throws(()=>D.assemble(ctx,src,out),/digest mismatch/);
  fs.writeFileSync(casePath,result);
  assert.equal(D.assemble(ctx,src,out).cases,jobs.length);
  assert.throws(()=>D.assemble(ctx,src,out),/EEXIST/);
});
