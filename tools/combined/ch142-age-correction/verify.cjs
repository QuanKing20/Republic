"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),{createHash}=require("node:crypto");
const root=path.resolve(process.argv[2]||"desktop-preview");
const m=JSON.parse(fs.readFileSync(path.join(__dirname,"manifest.json")));
const inv=JSON.parse(fs.readFileSync(path.join(root,"tools/runtime-profile/inventory.json")));
const sha=b=>createHash("sha256").update(b).digest("hex");
const seen=new Set();
for(const a of m.proposals){
 const target=a.target.replace(/^desktop-preview\//,""),b=fs.readFileSync(path.join(__dirname,a.file));
 assert.equal(sha(fs.readFileSync(path.join(root,target))),a.original_sha256);
 assert.equal(inv[target],a.original_sha256);
 assert.equal(sha(fs.readFileSync(path.join(root,a.reference))),a.reference_sha256);
 assert.equal(sha(b),a.sha256);
 assert.equal(b.length,a.bytes);
 assert.equal(b.toString("ascii",8,16),"WEBPVP8 ");
 assert.equal(b.readUInt16LE(26)&16383,1120);
 assert.equal(b.readUInt16LE(28)&16383,1400);
 assert(!Object.values(inv).includes(a.sha256));assert(!seen.has(a.sha256));seen.add(a.sha256);
 console.log("PASS staged age repaint, native dimensions, original untouched",a.file);
}
assert.equal(seen.size,1);
