"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {accept,acceptDesktop}=require("../tools/runtime-profile/accept.cjs");
const historical=require("../docs/tech-profile-ci/play-final.json");
test("desktop requires the exact sixth overlay and a successful adapter request in each career",()=>{
 const fixture=structuredClone(historical);
 assert.throws(()=>acceptDesktop(fixture));
 fixture.snapshots.changed.push("src/save-store.js");
 fixture.snapshots.storeSha256="aae7d85d5b9eb9f98d2307b5696edb051e430a3476f305f3a269b9e83fe42d9c";
 assert.throws(()=>accept(fixture));
 assert.deepEqual(acceptDesktop(fixture),accept(historical));
 for(const mutate of [
  r=>r.snapshots.storeSha256="55b601210abe302ccbfa430efe1f4be12b1a2a046d32dd30dfd92fa69a86757c",
  r=>r.snapshots.changed.push("src/extra.js"),
  r=>r.snapshots.changed.pop(),
  r=>r.snapshots.storeSha256="0".repeat(64),
  r=>r.requests=r.requests.filter(x=>x.home!=="OH"||x.k!=="profile"||x.path!=="/src/save-store.js"),
  r=>r.cases[1].rollbackExact=false
 ]){
  const bad=structuredClone(fixture);
  mutate(bad);
  assert.throws(()=>acceptDesktop(bad));
 }
});
