"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const a=require("../tools/qa/local-agent"),v=require("../tools/qa/local-agent-v2");
test("local agent self-tests",()=>v.selfTest());
test("public requests cannot carry executable instructions",()=>{
 const now=Date.now(),x={schema:1,id:"test",action:"snapshot",expires:new Date(now+1000).toISOString()};
 for(const field of ["cmd","path","script","args","url","branch"])assert.throws(()=>v.validateRequest({...x,[field]:"private"},now));
 assert.deepEqual(v.READ_ONLY,["snapshot","art-plan"]);
});
test("unknown or staged screenshot changes refuse repair",()=>{
 for(const s of ["M  ","MM ","?? "," D "])assert.equal(a.parseStatus(s+a.SHOTS[0]+"\0").repairEligible,false);
 assert.equal(a.parseStatus(" M "+a.SHOTS[0]+"\0").repairEligible,true);
});
