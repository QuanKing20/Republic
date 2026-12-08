"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),{load}=require("./harness");
for(const start of ["citizen","organizer"]){test(start+" begins without government budget or staff",()=>{const g=load();g.run('newGame({st:"OH",pt:"D",sd:8,nm:"Test",ix:-40,start:'+JSON.stringify(start)+',pri:["edu"],se:"comp"})');assert.equal(g.run("G.off"),-1);assert.equal(g.run("G.bud"),0);assert.equal(g.run("G.stf"),0);assert.doesNotMatch(g.run("dossierRibbonH(0)"),/data-metric="bud"/);});}
