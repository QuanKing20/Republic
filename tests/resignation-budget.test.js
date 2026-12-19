"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),{newGame}=require("./harness");
test("resignation ends office resources immediately",()=>{const g=newGame("OH","D",42);g.run("G.bud=16;G.stf=2;res()");assert.equal(g.run("G.off"),-1);assert.equal(g.run("G.bud"),0);assert.equal(g.run("G.stf"),0);assert.doesNotMatch(g.run("dossierRibbonH(0)"),/data-metric="bud"/);});
