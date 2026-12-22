"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),{accept}=require("../tools/runtime-profile/accept.cjs"),receipt=require("../docs/tech-profile-ci/play-final.json");
test("actual complete runtime profile receipt passes; corrupt or incomplete evidence fails closed",()=>{
 assert.deepEqual(accept(receipt),{careers:2,routePairs:28,statePairs:32,continue:2,rollback:2});
 const cases=[
 ["missing career",r=>r.cases.pop()],
 ["missing route",r=>r.cases[0].navigation.pop()],
 ["duplicated route",r=>r.cases[0].navigation[0]=r.cases[0].navigation[1]],
 ["false pixel exact",r=>r.cases[0].navigation[0].hashes.profile="0".repeat(64)],
 ["false DOM exact",r=>r.cases[0].navigation[0].domHashes.profile="0".repeat(64)],
 ["false full state",r=>r.cases[0].steps[0].profileHash="0".repeat(64)],
 ["overflow",r=>r.cases[0].navigation[0].overflow=true],
 ["broken art",r=>r.cases[0].navigation[0].broken.push("missing.webp")],
 ["worker absent",r=>r.requests=r.requests.filter(x=>x.path!=="/src/save-worker.js")],
 ["no real quarter",r=>r.cases[0].steps.at(-1).q=0],
 ["rollback failed",r=>r.cases[0].rollbackExact=false],
 ["unexpected math default",r=>r.cases[0].flags.profile.power="hybrid"],
 ["error",r=>r.errors.push({error:"page crashed"})],
 ["unverified environment",r=>delete r.environment.checkout]
 ];
 for(const [name,mutate] of cases){const bad=structuredClone(receipt);mutate(bad);assert.throws(()=>accept(bad),name)}
});
