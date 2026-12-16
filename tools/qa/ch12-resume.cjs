"use strict";
// Usage: node ch12-resume.cjs SAVE... > observations.json
// Passive continuation, no hidden Bot memory required. Never execute supplied save data.
const fs=require("node:fs"),assert=require("node:assert/strict");
const {load}=require("../../tests/harness");
const hash=s=>require("node:crypto").createHash("sha256").update(s).digest("hex");
const branches=require("./ch12-race.cjs"),out=[];
for(const file of process.argv.slice(2)){
 const src=fs.readFileSync(file,"utf8"),g=load();
 branches.length=0;
 g.run("render=function(){}");
 assert.equal(g.run("loadText(__qaData)",src),true);
 const restored=g.run("saveText()"),stored=g.run('sv(1,1);slotRaw(1)');
 assert.equal(g.run("loadText(slotText(1))"),true);
 assert.equal(g.run("saveText()"),restored);
 const q=g.run("G.n.q");
 g.run("tick(1)");
 assert.equal(g.run("G.n.q"),q+1);
 const next=g.run("saveText()");
 out.push({q,input:hash(src),restored:hash(restored),stored:hash(stored),packed:stored!==restored,
  next:hash(next),R:g.run("R"),story:g.run("G.sx.r"),press:g.run('G.sx.st.filter(s=>s.k==="int").map(s=>s.d.j)'),branches:branches.slice()});
}
console.log(JSON.stringify({node:process.version,v8:process.versions.v8,flags:process.execArgv,out}));
