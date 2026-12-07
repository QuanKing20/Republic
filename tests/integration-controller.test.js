"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict");
const {strictProtection,exactProof,matchesPRRun,exactPushProof}=require("../tools/ci/integration-controller");
const base="a".repeat(40),head="b".repeat(40),combined="c".repeat(40);
const pr={number:1,state:"open",draft:false,mergeable:true,base:{ref:"chatgpt/integrated-alpha",sha:base},head:{sha:head,repo:{full_name:"QuanKing20/Republic"}},merge_commit_sha:combined};
const run={id:42,run_attempt:2,event:"pull_request",status:"completed",conclusion:"success",head_sha:head,path:".github/workflows/integration-gate.yml",repository:{full_name:"QuanKing20/Republic"},head_repository:{full_name:"QuanKing20/Republic"},pull_requests:[{number:1,base:{sha:base},head:{sha:head}}]};
const proof={schema:1,event:"pull_request",pr:1,base,head,combined,run:42,attempt:2};
test("proof exact PR, base, head, combined and run attempt",()=>{assert.equal(exactProof(pr,run,proof,base),true);for(const [key,val] of Object.entries({pr:2,base:head,head:base,combined:head,run:99,attempt:1,event:"push"}))assert.equal(exactProof(pr,run,{...proof,[key]:val},base),false,key);});
test("draft, conflict, failure or stale base cannot qualify",()=>{assert.equal(exactProof({...pr,draft:true},run,proof,base),false);assert.equal(exactProof({...pr,mergeable:false},run,proof,base),false);assert.equal(exactProof(pr,{...run,conclusion:"skipped"},proof,base),false);assert.equal(exactProof(pr,run,proof,head),false);});
test("strict branch protection required; missing or loose settings fail",()=>{const p={required_status_checks:{strict:true,checks:["test","quick","integration-required"].map(context=>({context,app_id:15368}))},enforce_admins:{enabled:true},required_pull_request_reviews:{},allow_force_pushes:{enabled:false},allow_deletions:{enabled:false}};assert.equal(strictProtection(p),true);assert.equal(!!strictProtection(null),false);assert.equal(strictProtection({...p,required_status_checks:{...p.required_status_checks,strict:false}}),false);assert.equal(strictProtection({...p,enforce_admins:{enabled:false}}),false);assert.equal(strictProtection({...p,required_status_checks:{strict:true,contexts:["test"]}}),false);});

test("required checks must be bound to the real Actions app and no PR bypass allowances",()=>{
 const p={required_status_checks:{strict:true,checks:["test","quick","integration-required"].map(context=>({context,app_id:15368}))},enforce_admins:{enabled:true},required_pull_request_reviews:{},allow_force_pushes:{enabled:false},allow_deletions:{enabled:false}};
 assert.equal(strictProtection(p),true);
 for(const app_id of [-1,null,999])assert.equal(strictProtection({...p,required_status_checks:{strict:true,checks:p.required_status_checks.checks.map(x=>({...x,app_id}))}}),false);
 for(const k of ["users","teams","apps"])assert.equal(strictProtection({...p,required_pull_request_reviews:{bypass_pull_request_allowances:{[k]:[{}]}}}),false);
 assert.equal(strictProtection({...p,required_status_checks:{strict:true,contexts:["test","quick","integration-required"]}}),false);
});
test("a successful check from another PR, base or workflow cannot qualify",()=>{
 assert.equal(matchesPRRun(pr,run,"integration-gate.yml"),true);
 for(const v of [{...run,pull_requests:[]},{...run,pull_requests:[{number:2,base:{sha:base},head:{sha:head}}]},{...run,pull_requests:[{number:1,base:{sha:head},head:{sha:head}}]},{...run,path:".github/workflows/other.yml"}])assert.equal(matchesPRRun(pr,v,"integration-gate.yml"),false);
 assert.equal(exactProof(pr,{...run,pull_requests:[]},proof,base),false);
});
test("post-merge proof must be the exact successful push and run attempt",()=>{
 const r={...run,event:"push",head_sha:combined},p={schema:1,event:"push",pr:0,base,head:combined,combined,run:42,attempt:2};
 assert.equal(exactPushProof(r,p,combined),true);
 for(const [k,v] of Object.entries({pr:1,base:combined,head:head,combined:head,run:99,attempt:1,event:"pull_request"}))assert.equal(exactPushProof(r,{...p,[k]:v},combined),false,k);
 assert.equal(exactPushProof({...r,conclusion:"failure"},p,combined),false);
});

const {auditJobs,auditLatest}=require("../tools/ci/integration-controller");
test("stack audit refuses missing, skipped, failed, cancelled, duplicate and pending required jobs",()=>{
 const good={name:"test",status:"completed",conclusion:"success"};
 assert.equal(auditJobs(run,[good],["test"]).ok,true);
 for(const j of [[],[{...good,conclusion:"skipped"}],[{...good,conclusion:"failure"}],[{...good,conclusion:"cancelled"}],[{...good,status:"in_progress"}],[good,good]])assert.equal(auditJobs(run,j,["test"]).ok,false);
 assert.equal(auditJobs({...run,status:"in_progress"},[good],["test"]).ok,false);
 assert.equal(auditJobs({...run,conclusion:"failure"},[good],["test"]).ok,false);
 assert.equal(auditJobs(null,[good],["test"]).ok,false);
});
test("stack audit selects latest exact attempt and refuses dispatch, old base and unrelated PR",()=>{
 const newest={...run,id:43,status:"in_progress",conclusion:null};
 const other=[{...run,id:44,event:"workflow_dispatch"},{...run,id:45,pull_requests:[{number:1,base:{sha:head},head:{sha:head}}]},{...run,id:46,pull_requests:[{number:2,base:{sha:base},head:{sha:head}}]}];
 assert.equal(auditLatest(pr,[run,newest,...other],"integration-gate.yml"),newest);
 assert.equal(auditLatest(pr,other,"integration-gate.yml"),null);
 assert.equal(auditLatest(pr,[run,{...run,run_attempt:3}],"integration-gate.yml").run_attempt,3);
});
