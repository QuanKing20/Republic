"use strict";
const test = require("node:test"), assert = require("node:assert/strict");
const {snapshot,change} = require("../tools/efficiency/workflow-evidence");

const run = {id:7,run_number:12,workflow_id:2,run_attempt:2,status:"completed",conclusion:"failure",head_sha:"a".repeat(40),
  event:"pull_request",path:".github/workflows/qa.yml",head_branch:"topic",repository:{full_name:"QuanKing20/Republic"},head_repository:{full_name:"fork/Republic"}};
const job = {id:8,run_id:7,run_attempt:2,head_sha:run.head_sha,name:"<script>[unsafe](https://example.com)",status:"completed",conclusion:"failure",steps:[{number:1,name:"Assert coverage",conclusion:"failure"}]};
test("workflow evidence is scoped, replayable and changes only when job state changes",()=>{
  const current = snapshot(run,[job]);
  assert.equal(change(current,current),"");
  const prior = snapshot({...run,run_attempt:1,conclusion:"success"},[{...job,id:9,run_attempt:1,conclusion:"success",steps:[]}]);
  assert.match(change(current,prior),/Assert coverage/);
  assert.doesNotMatch(change(current,prior),/<script>/);
  assert.throws(()=>snapshot(run,[job,job]),/ambiguous/);
  assert.throws(()=>snapshot(run,[{...job,run_attempt:1}]),/mismatched/);
  assert.throws(()=>snapshot(run,[{...job,head_sha:"b".repeat(40)}]),/mismatched/);
  assert.throws(()=>snapshot({...run,conclusion:"success"},[]),/Missing/);
  assert.throws(()=>change(current,snapshot({...run,head_branch:"other"},[job])),/different workflow/);
});

