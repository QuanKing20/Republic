"use strict";
const test = require("node:test"), assert=require("node:assert/strict");
const {classify}=require("../tools/ci/integration-plan");
test("explicit documentation and dev tools use standard checks",()=>assert.deepEqual(classify(["docs/RESOURCES.md","tools/dev/run.js"]),{full:false,endurance:false,paths:2}));
test("game changes require integrated QA",()=>assert.deepEqual(classify(["src/congress.js","docs/a.md"]),{full:true,endurance:false,paths:2}));
test("storage and unknown paths fail closed",()=>{for(const p of ["src/save.js","src/codec.js","index.html","package.json",".github/workflows/test.yml","unknown.bin"])assert.equal(classify([p]).endurance,true,p);});
test("empty or malformed inventory cannot authorize integration",()=>{for(const p of [[],null,[""],[3]])assert.throws(()=>classify(p));});
