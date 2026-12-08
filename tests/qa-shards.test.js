"use strict";
const test = require("node:test"), assert = require("node:assert/strict");
const { partition, requireComplete, stamp } = require("../tools/qa/lab/shards");
const jobs = Array.from({length:97}, (_, i) => ({type:"play",spec:{strategy:"fixture",sd:i}}));
test("all 97 planned jobs are assigned exactly once across four shards", () => {
  const parts = Array.from({length:4}, (_, i) => partition(jobs, (i+1)+"/4"));
  assert.deepEqual(parts.map(p=>p.length), [25,24,24,24]);
  assert.deepEqual(parts.flat().map(j=>j.spec.sd).sort((a,b)=>a-b), jobs.map(j=>j.spec.sd));
  assert.equal(new Set(parts.flat().map(j=>JSON.stringify(j))).size, jobs.length);
  assert.deepEqual(partition(jobs,"2/4"),parts[1]);
  assert.equal(partition(jobs,"1/1").length,97);
});
test("invalid shard requests and duplicate plans fail closed", () => {
  for (const x of ["0/4","5/4","1/0","1/17","1","1.2/4","1/4/2",true]) assert.throws(()=>partition(jobs,x));
  assert.throws(()=>partition([jobs[0],jobs[0]],"1/2"),/Duplicate/);
});
test("assembly requires every successful, matching result", () => {
  const entries = new Map(jobs.map(j=>[j.spec.sd,{ok:true,job:j,res:{findings:[]}}]));
  const store = {get:j=>entries.get(j.spec.sd)};
  assert.equal(requireComplete(jobs,store),97);
  entries.delete(12); assert.throws(()=>requireComplete(jobs,store),/1\/97/);
  entries.set(12,{ok:true,job:jobs[13],res:{findings:[]}}); assert.throws(()=>requireComplete(jobs,store),/1\/97/);
  entries.set(12,{ok:false,job:jobs[12],res:{findings:[]}}); assert.throws(()=>requireComplete(jobs,store),/1\/97/);
  entries.set(12,{ok:true,job:jobs[12],res:{}}); assert.throws(()=>requireComplete(jobs,store),/1\/97/);
  entries.set(12,{ok:true,job:jobs[12],res:{findings:[{check:"fixture",sev:"high"}]}}); assert.equal(requireComplete(jobs,store),97);
});
test("distributed result stamp rejects unversioned trees and changes on source or Node changes", () => {
  const p={commit:"a".repeat(40),gameHash:"1".repeat(64),qaHash:"2".repeat(64)};
  assert.notEqual(stamp(p,"v22.1.0"),stamp({...p,commit:"b".repeat(40)},"v22.1.0"));
  assert.notEqual(stamp(p,"v22.1.0"),stamp({...p,qaHash:"3".repeat(64)},"v22.1.0"));
  assert.notEqual(stamp(p,"v22.1.0"),stamp(p,"v22.2.0"));
  assert.throws(()=>stamp({...p,commit:"unknown"},"v22.1.0"));
});

test("a stamp needs both content hashes and the Node version: an empty hash would let two different trees share one cache", () => {
  const prov = { commit: "a".repeat(40), gameHash: "b".repeat(64), qaHash: "c".repeat(64) };
  assert.equal(stamp(prov, "v22.1.0"), [prov.gameHash, prov.qaHash, prov.commit, "v22.1.0"].join("-"));
  for (const k of ["gameHash", "qaHash"]) { assert.throws(() => stamp({ ...prov, [k]: "" }, "v22.1.0"), new RegExp(k)); assert.throws(() => stamp({ ...prov, [k]: undefined }, "v22.1.0"), new RegExp(k)); assert.throws(() => stamp({ ...prov, [k]: "not hex!" }, "v22.1.0"), new RegExp(k)); }
  assert.throws(() => stamp(prov, ""), /Node version/); assert.throws(() => stamp(prov, undefined), /Node version/); assert.throws(() => stamp({ ...prov, commit: "abc" }, "v22.1.0"), /git commit/);
});
