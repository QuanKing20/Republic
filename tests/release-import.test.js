"use strict";
const test = require("node:test"), assert = require("node:assert/strict");
const {newGame, load} = require("./harness");
function fixture(g) {
  const reads = [];
  g.ctx.FileReader = class { readAsText(){ reads.push(this); } };
  g.ctx.input = {files:[{name:"A & B.json",size:100}], value:"chosen"};
  return reads;
}
test("drawer import waits for consent and cancellation retains the active career",()=>{
  const g=newGame(), reads=fixture(g);
  const before=g.run("saveText()");
  g.run("MN.on=0;MNU=1;importSave(input)");
  reads[0].result=newGame("CA","R",123).run("saveText()");
  reads[0].onload();
  assert.equal(g.run("G.home"),"OH");
  assert.match(g.el("app").innerHTML,/Replace your current career/);
  g.run("askCancel()");
  assert.equal(g.run("saveText()")===before,true);
  assert.equal(g.run("MN.txt"),null);
  assert.equal(g.ctx.input.value,"");
});
test("oversize files never reach FileReader and errors permit a retry",()=>{
  const g=load(), reads=fixture(g);
  g.run("MN.v='load';input.files[0].size=96*1024*1024+1;impPick(input)");
  assert.equal(reads.length,0);
  assert.match(g.el("app").innerHTML,/96 MiB/);
  g.run("input.files[0].size=100;impPick(input)");
  reads[0].onerror();
  assert.match(g.el("app").innerHTML,/could not be read/);
  g.run("impPick(input)");
  reads[1].onabort();
  assert.equal(g.run("!!G"),false);
});
test("stale reads cannot supersede a later selection; imported labels remain text",()=>{
  const g=load(), reads=fixture(g);
  g.run("MN.v='load';impPick(input);impPick(input)");
  reads[0].result=newGame().run("saveText()");
  reads[0].onload();
  assert.equal(g.run("!!G"),false);
  reads[1].result=newGame().run("G.me.nm='Alex <North> & Co';saveText()");
  reads[1].onload();
  assert.match(g.run("askH()"),/Alex &lt;North&gt; &amp; Co/);
});
test("late validation failure retains the unfinished draft and menu",()=>{
  const g=newGame();
  g.run("MN.on=1;TTL='Pending';TXT='Unfinished';const damaged=JSON.parse(saveText());damaged.G.bills=null");
  assert.equal(g.run("loadText(JSON.stringify(damaged))"),false);
  assert.equal(g.run("MN.on"),1);
  assert.equal(g.run("TTL+' '+TXT"),"Pending Unfinished");
});
