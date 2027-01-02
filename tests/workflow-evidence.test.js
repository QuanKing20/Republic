"use strict";
const test = require("node:test"), assert = require("node:assert/strict");
const {snapshot,change} = require("../tools/efficiency/workflow-evidence");

const run = {id:7,run_number:12,workflow_id:2,run_attempt:2,status:"completed",conclusion:"failure",head_sha:"a".repeat(40),
  event:"pull_request",path:".github/workflows/qa.yml",head_branch:"topic",repository:{full_name:"QuanKing20/Federalis"},head_repository:{full_name:"fork/Federalis"}};
const job = {id:8,run_id:7,run_attempt:2,head_sha:run.head_sha,name:"<ScRiPt>[unsafe](https://example.com)",status:"completed",conclusion:"failure",steps:[{number:1,name:"Assert coverage",conclusion:"failure"}]};
test("workflow evidence is scoped, replayable and changes only when job state changes",()=>{
  const current = snapshot(run,[job]);
  assert.equal(change(current,current),"");
  const prior = snapshot({...run,run_attempt:1,conclusion:"success"},[{...job,id:9,run_attempt:1,conclusion:"success",steps:[]}]);
  const report = change(current,prior);
  assert.match(report,/Assert coverage/);
  assert.ok(report.includes("<code>&#60;ScRiPt&#62;&#91;unsafe&#93;&#40;https&#58;//example.com&#41;</code>"));
  assert.throws(()=>snapshot(run,[job,job]),/ambiguous/);
  assert.throws(()=>snapshot(run,[{...job,run_attempt:1}]),/mismatched/);
  assert.throws(()=>snapshot(run,[{...job,head_sha:"b".repeat(40)}]),/mismatched/);
  assert.throws(()=>snapshot({...run,conclusion:"success"},[]),/Missing/);
  assert.throws(()=>change(current,snapshot({...run,head_branch:"other"},[job])),/different workflow/);
});

test("unattributed PR runs deduplicate only within an exact head",()=>{
  const next = {...run,head_sha:"b".repeat(40)};
  const a = snapshot(run,[job]), b = snapshot(next,[{...job,head_sha:next.head_sha}]);
  assert.throws(()=>change(b,a),/different workflow/);
  const pull_requests = [{id:5,base:{ref:"main",repo:{id:1}}}];
  assert.equal(change(snapshot({...next,pull_requests},[{...job,head_sha:next.head_sha}]),snapshot({...run,pull_requests},[job])),"");
});