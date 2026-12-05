"use strict";
const test=require("node:test"), assert=require("node:assert/strict");
const {parse,plan}=require("../tools/orchestrator/run");
test("default is a side-effect-free plan with QA and publication",()=>{
  const o=parse([]);assert.equal(o.mode,"plan");assert.deepEqual(plan(o).map(x=>x.id),["qa-full","publish-full"]);
});
test("combined queue keeps performance and GPU stages separate",()=>{
  const o=parse(["run","--qa=long","--art-start=11","--art-through=12"]);
  const p=plan(o);
  assert.deepEqual(p.map(x=>x.id),["qa-long","publish-long","art"]);
  assert.ok(p[0].args.includes("--resume"));
  assert.ok(p[0].args.includes("--prop-seed=20261204"));
  assert.deepEqual(p[2].args.slice(1),["--batch","11","--through","12","--max-temp","0"]);
});
test("refuse invalid or injected options",()=>{
  for(const args of [["run","--qa=anything"],["run","--art-start=11"],["run","--art-start=8","--art-through=11"],["run","--art-start=12","--art-through=11"],["run","--max-temp=69"],["run","--max-temp=87"],["run","--qa=none"],["run","--qa=quick","--qa=full"],["run","--cmd=whoami"]]) assert.throws(()=>parse(args));
});
test("art-only queue does not generate or publish QA",()=>{
  assert.deepEqual(plan(parse(["run","--qa=none","--art-start=11","--art-through=12"])).map(x=>x.id),["art"]);
});

test("software cooling pauses disabled by default and explicitly",()=>{
  const args=["run","--qa=none","--art-start=13","--art-through=16"];
  assert.equal(parse(args).maxTemp,0);
  assert.equal(plan(parse([...args,"--max-temp=0"]))[0].args.at(-1),"0");
  assert.equal(plan(parse([...args,"--max-temp=82"]))[0].args.at(-1),"82");
});
