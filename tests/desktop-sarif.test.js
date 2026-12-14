"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict");
const {requireClean}=require("../tools/qa/sarif-summary");
test("desktop security requires complete, clean CodeQL output from every report",()=>{
  const run={tool:{driver:{name:"CodeQL"}},results:[]},good={runs:[run]};
  assert.doesNotThrow(()=>requireClean([good]));
  assert.throws(()=>requireClean([]),/reports/);
  for(const bad of [{},{runs:[]},{runs:[{...run,results:undefined}]},
    {runs:[{...run,tool:{}}]},{runs:[{...run,invocations:[{executionSuccessful:false}]}]},
    {runs:[run,{...run,results:[{ruleId:"example"}]}]}]){
    assert.throws(()=>requireClean([good,bad]),/SARIF|CodeQL/);
  }
});

test("QA fixture data stays literal and is removed on success and exception",()=>{
  const g=require("./harness").load();
  const fixture={label:"a quote \" and a newline\n",items:["one","two"]};
  assert.equal(g.run("JSON.stringify(__qaData)",fixture),JSON.stringify(fixture));
  assert.equal(g.run("typeof __qaData"),"undefined");
  assert.throws(()=>g.run("throw Error('fixture check')",fixture),/fixture check/);
  assert.equal(g.run("typeof __qaData"),"undefined");
});
