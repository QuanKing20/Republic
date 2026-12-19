"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),{newGame}=require("./harness"),intel=require("../tools/qa/lab/intel");
for(const [off,ch] of [[1,"SH"],[2,"USH"]])test("executive advisor scans lawful chamber "+ch+" without changing career",()=>{const g=newGame("OH","D",42);g.run("G.off="+off);const before=g.run("saveText()"),result=g.run(intel.SCAN());assert.equal(result.ch,ch);assert.ok(result.cands.length>0);assert.ok(result.cands.every(x=>x.ch===ch&&x.executive));assert.equal(g.run("saveText()"),before);});
test("private citizen receives no proposed bills from legislative advisor",()=>{const g=newGame();g.run("G.off=-1");const result=g.run(intel.SCAN());assert.equal(result.ch,null);assert.equal(result.cands.length,0)});
