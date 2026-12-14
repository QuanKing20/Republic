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
