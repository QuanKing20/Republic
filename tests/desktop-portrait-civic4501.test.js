"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const {runtime,ROOT}=require("./lib/desktop-runtime");
test("civic4501 has seven distinct, inventoried painted age stages",()=>{
 const run=runtime(ROOT),rec=JSON.parse(run('JSON.stringify(pfIdx().get("civic4501"))'));
 assert.equal(rec.n,7);assert.deepEqual(rec.b,[0,1,2,3,4,5,6]);
 assert.equal(run('[21,30,40,50,60,70,80].map(a=>pfBand(a,pfIdx().get("civic4501"))).join("")'),"abcdefg");
 const inventory=JSON.parse(fs.readFileSync(path.join(ROOT,"tools/runtime-profile/inventory.json"),"utf8")),hashes=new Set();
 for(const suffix of "abcdefg"){let file="assets/portraits/civic4501"+suffix+".webp",b=fs.readFileSync(path.join(ROOT,file));assert.equal(b.toString("ascii",0,4),"RIFF");assert.equal(b.toString("ascii",8,12),"WEBP");let h=crypto.createHash("sha256").update(b).digest("hex");assert.equal(inventory[file],h);hashes.add(h)}
 assert.equal(hashes.size,7);
});
test("adding this art preserves existing assigned identities and save RNG",()=>{
 const run=runtime(ROOT);
 run('location.search="?pid75=1&ch102=1";render=()=>{};globalThis.newArt=pfIdx().get("civic4501");globalThis.fullArt=PFL;PFL=PFL.filter(e=>e.i!=="civic4501");startFresh();newGame({st:"OH",pt:"D",sd:83,nm:"Legacy QA",start:"office",age:40,se:"comp",app:{pid:"civic4401",g:2,sk:6,hairC:0,facial:0,glasses:0}});MN.on=0;G.intro=0');
 const before=run('JSON.stringify({roster:pid75Roster().map(([,id,m])=>[id,pfFile(m)]),player:pfFile(G.me),rng:R})'),saved=run("saveText()");
 run('PFL=PFL.concat(newArt)');assert.equal(run("loadText(__qaData)",saved),true);
 assert.equal(run('JSON.stringify({roster:pid75Roster().map(([,id,m])=>[id,pfFile(m)]),player:pfFile(G.me),rng:R})'),before);
 assert.equal(run('pid75Stats().gaps'),0);
});
