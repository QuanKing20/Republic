"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),crypto=require("node:crypto");
const h=b=>crypto.createHash("sha256").update(b).digest("hex"),m=JSON.parse(fs.readFileSync(path.join(__dirname,"manifest.json"))),root=path.resolve(process.argv[2]||"desktop-preview"),seen=new Set();
assert.equal(m.originalChronology,"fabcgde");
assert.deepEqual(m.rows.map(r=>r.file),[..."fabcgde"].map(l=>"cast220"+l+".webp"));
for(const row of m.rows){
 const old=fs.readFileSync(path.join(root,"assets/portraits",row.file)),next=fs.readFileSync(path.join(__dirname,row.file));
 assert.equal(h(old),row.original.sha256);assert.equal(h(next),row.candidate.sha256);
 assert.equal(next.length,row.candidate.bytes);assert.equal(next.toString("ascii",8,16),"WEBPVP8 ");
 assert.equal(next.readUInt16LE(26)&16383,row.candidate.width);assert.equal(next.readUInt16LE(28)&16383,row.candidate.height);
 assert.ok(row.candidate.width>=640&&row.candidate.height>=800);assert.equal(row.candidate.width*5,row.candidate.height*4);
 assert.ok(!seen.has(h(next)));seen.add(h(next));console.log("PASS staged native replacement verified without original overwrite",row.file,row.age);
}
