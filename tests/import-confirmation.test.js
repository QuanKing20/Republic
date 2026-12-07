"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),{load,newGame}=require("./harness");
test("failed import closes stale confirmation, retains career and exposes error",()=>{const g=newGame(),before=g.run("saveText()");g.run('MN.on=1;MN.v="ask";MN.ask="imp";MN.txt="invalid JSON";MN.fname="bad.json";impDo()');assert.equal(g.run("saveText()"),before);assert.equal(g.run("MN.v"),"load");assert.equal(g.run("MN.ask"),null);assert.equal(g.run("MN.txt"),null);assert.match(g.run("loadH()"),/could not be read/);});
test("failed import from empty menu permits retry",()=>{const g=load();g.run('MN.on=1;MN.v="load";MN.txt="invalid JSON";MN.fname="bad.json";impDo()');assert.equal(g.run("MN.v"),"load");assert.equal(g.run("MN.ask"),null);assert.match(g.run("loadH()"),/could not be read/);});

test("import failure survives a subsequent menu render and clears when navigating",()=>{const g=newGame();g.run('MN.on=1;MN.v="ask";MN.ask="imp";MN.txt="invalid JSON";impDo();render()');assert.match(g.els.app.innerHTML,/could not be read/);g.run('mnGo("main");mnGo("load")');assert.doesNotMatch(g.els.app.innerHTML,/could not be read/);});
