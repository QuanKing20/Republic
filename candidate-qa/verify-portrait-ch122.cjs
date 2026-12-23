"use strict";
// CH122 candidate verification. Supersedes verify-studio-2036.cjs for THIS candidate only; that historical verifier is untouched and
// still passes on its own parent (2a552c0). Usage: node candidate-qa/verify-portrait-ch122.cjs <desktop-preview> [parent desktop-preview]
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),{createHash}=require("node:crypto"),{execFileSync}=require("node:child_process");
const root=path.resolve(process.argv[2]||"desktop-preview"),parent=process.argv[3]&&path.resolve(process.argv[3]);
const sha=b=>createHash("sha256").update(b).digest("hex"),rd=(r,f)=>fs.readFileSync(path.join(r,f));
const profile="tools/runtime-profile/",raw=rd(root,profile+"inventory.json"),launch=rd(root,profile+"launch.cjs").toString();
const pin=/const INVENTORY_SHA="([0-9a-f]{64})"/.exec(launch)[1];
assert.equal(sha(raw),pin);assert.equal(pin,"b7ff0d1682c58019a6cdc10a4cd80494e3eaad5a5b80dc808480db787e6c6d50");
const files=Object.entries(JSON.parse(raw));assert.equal(files.length,1733);assert.equal(files.filter(([n])=>n.startsWith("assets/")).length,1566);
for(const [n,d] of files)assert.equal(sha(rd(root,n)),d,n);
console.log("Verified all 1733 runtime files and the re-pinned launcher.");
const applied=JSON.parse(fs.readFileSync(path.join(__dirname,"portrait-ch122-applied.json")));
assert.equal(applied.length,58);
const dim=f=>{const b=rd(root,"assets/portraits/"+f);assert.equal(b.toString("ascii",8,16),"WEBPVP8 ",f);return[b.readUInt16LE(26)&16383,b.readUInt16LE(28)&16383]};
const seen=new Set();
for(const a of applied){const b=rd(root,"assets/portraits/"+a.file);assert.equal(sha(b),a.sha256,a.file);assert.notEqual(a.sha256,a.original_sha256);
 const [w,h]=dim(a.file);assert(w>=640&&h>=800,a.file+" below native minimum");assert(w/h>=.74&&w/h<=.81,a.file+" aspect");assert(!seen.has(a.sha256));seen.add(a.sha256);
 if(parent)assert.equal(sha(rd(parent,"assets/portraits/"+a.file)),a.original_sha256,"parent original "+a.file)}
console.log("Verified 58 accepted portraits: native >=640x800, unique, original hashes recorded.");
if(parent){const ap=new Set(applied.map(a=>a.file));let same=0;
 for(const f of fs.readdirSync(path.join(root,"assets/portraits"))){const p=path.join(parent,"assets/portraits",f);
  if(ap.has(f))continue;assert(fs.existsSync(p),"new file "+f);assert.equal(sha(rd(root,"assets/portraits/"+f)),sha(fs.readFileSync(p)),"unexpected change "+f);same++}
 for(const f of ["src/pface.js","assets/portraits/index.js","assets/portraits/overlay-catalog.js"])assert.equal(sha(rd(root,f)),sha(rd(parent,f)),f+" must be unchanged");
 console.log("Verified "+same+" other portraits plus allocator, chronology and catalog byte-identical to the parent.")}
const v=JSON.parse(fs.readFileSync(path.join(__dirname,"portrait-ch122-verdicts.json")));
assert.equal(v.decisions.filter(d=>d.verdict==="accept").length,18);assert.equal(v.decisions.filter(d=>d.verdict==="reject").length,26);
const old=fs.readFileSync(path.join(__dirname,"verify-studio-2036.cjs"),"utf8"),suites=[...old.matchAll(/^\s*"([\w-]+\.cjs)",/gm)].map(m=>m[1]);
assert.equal(suites.length,25);for(const s of suites)execFileSync(process.execPath,[path.join(__dirname,s),root],{stdio:"inherit"});
console.log("All twenty-five gameplay suites passed.");
execFileSync(process.execPath,[path.join(__dirname,"studio-2035-generations.cjs"),root],{stdio:"inherit"});
console.log("CH122 candidate verification passed.");
