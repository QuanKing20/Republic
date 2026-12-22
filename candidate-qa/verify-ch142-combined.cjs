"use strict";
// CH142 combined verifier, parent #573; historical verifiers remain unchanged.
// Parent #516 42b616b4c6fbab2597d52ea113d5b19521319fc1. Keep historical pins intact.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const { execFileSync } = require("node:child_process");
const root = path.resolve(process.argv[2] || "desktop-preview");
function read(file) {
  let target = root;
  for (const part of file.split("/")) {
    assert(part && part !== "." && part !== ".." && !part.includes("\\"));
    target = path.join(target, part);
    assert(!fs.lstatSync(target).isSymbolicLink(), target);
  }
  return fs.readFileSync(target);
}
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const profile = "tools/runtime-profile/";
const raw = read(profile + "inventory.json");
const launch = read(profile + "launch.cjs");
const pin = "dbda36684b30c4bac5f985b1fc0c46941db7f6d5d653b1af0116b85c8ed71a7e";
assert.equal(sha(raw), pin);
assert.equal(sha(launch), "6c2b3b6358a567813db62e4c5728260a3ca3eb38c23571090af6586defc2b740");
assert(launch.toString().includes('const INVENTORY_SHA="' + pin + '"'));
const files = Object.entries(JSON.parse(raw));
assert.equal(files.length, 1794);
assert.equal(files.filter(([name]) => name.startsWith("assets/")).length, 1622);
for (const [name, digest] of files) assert.equal(sha(read(name)), digest, name);
console.log("Verified all 1794 runtime files and launcher.");
const suites = [
  "hourly-candidate-forum-race.cjs",
  "hourly-confirmation-player-vote.cjs",
  "hourly-crew-press-fatigue.cjs",
  "hourly-declined-trade.cjs",
  "hourly-fed-confirmation-tie.cjs",
  "hourly-independent-incumbent-petition.cjs",
  "hourly-order-attribution.cjs",
  "hourly-service-record.cjs",
  "hourly-war-powers-vp.cjs",
  "hourly-zero-emissions.cjs",

  "hourly-national-ballot.cjs", // #490
  "hourly-three-way-strategy.cjs", // #491
  "hourly-rival-renewal.cjs", // #492
  "hourly-endorsement-race-lifecycle.cjs", // #493
  "hourly-project-office-lifecycle.cjs", // #494
  "hourly-independent-petition.cjs", // #495
  "hourly-filed-ballot-return.cjs", // #496
  "hourly-caucus-amendment.cjs", // #497
  "hourly-comeback-eligibility.cjs",
  "hourly-emergency-refusal.cjs",
  "hourly-cosponsor-cap.cjs",
  "hourly-independent-beliefs.cjs",
  "hourly-npc-law-expiry.cjs",
  "hourly-war-powers-funding.cjs",
  "hourly-reconciliation-vp.cjs",
  "npc-review-expiry.cjs",
  "hourly-crew-office-lifecycle.cjs",
  "hourly-emergency-court-moot.cjs",
  "hourly-cosponsor-eligibility.cjs",
  "hourly-feud-lifecycle.cjs",
  "hourly-court-restoration-expiry.cjs",
  "hourly-legacy-restored-law.cjs",
  "ch115-rush-accounting.cjs",
  "ch117-field-offers.cjs",
  "hourly-prison-release-bounds.cjs",
  "hourly-campaign-theme-ranking.cjs",
  "hourly-poll-race-office.cjs",
  "hourly-favor-rollcall.cjs",
  "ch141-poll-electorate.cjs",
];
for (const suite of suites) {
  execFileSync(process.execPath, [path.join(__dirname, suite), root], { stdio: "inherit" });
}
console.log("All thirty-nine gameplay suites passed.");

// Check native VP8 frame dimensions and ensure every age stage has distinct bytes.
// Full decoding is covered separately in browser-studio.cjs on both platforms.
const all58=JSON.parse(fs.readFileSync(path.join(__dirname,"portrait-ch122-applied.json")));
assert.equal(all58.length,58);
const reverted=new Set(JSON.parse(fs.readFileSync(path.join(__dirname,"portrait-ch129-reverted.json"))).reverted);assert.equal(reverted.size,26);
const restored=new Map(all58.filter(a=>reverted.has(a.file)).map(a=>["assets/portraits/"+a.file,a]));assert.equal(restored.size,26);
for(const [file,a] of restored)assert.equal(sha(read(file)),a.original_sha256,file);
const applied=all58.filter(a=>!reverted.has(a.file));assert.equal(applied.length,32);
const approved=new Map(applied.map(a=>["assets/portraits/"+a.file,a]));
assert.equal(approved.size,32);
const seen=new Set();
for(const [file,a] of approved){
 const image=read(file),w=image.readUInt16LE(26)&16383,h=image.readUInt16LE(28)&16383;
 assert.equal(image.toString("ascii",8,16),"WEBPVP8 ",file);
 assert.equal(sha(image),a.sha256,file);
 assert(w>=640&&h>=800&&w/h>=.74&&w/h<=.81,file);
 assert(!seen.has(a.sha256),file);seen.add(a.sha256);
}
const parent=process.argv[3]&&path.resolve(process.argv[3]);
if(parent){
 const old=JSON.parse(fs.readFileSync(path.join(parent,profile+"inventory.json")));
 const next=JSON.parse(raw);
 assert.equal(Object.keys(next).length,Object.keys(old).length+8);
 for(const file of ["src/ch142-civic-reports.css",...Array.from("abcdefg",s=>"assets/portraits/studio2142"+s+".webp")]){assert(!old[file]);assert.equal(next[file],sha(read(file)));}
 const accepted=JSON.parse(fs.readFileSync(path.join(__dirname,"../docs/research/portrait-ch142/accepted-repaints.json")));
 assert.equal(accepted.length,6);
 const changes=new Set(["index.html","src/pface.js","assets/portraits/index.js",...accepted.map(a=>a.file.replace(/^desktop-preview\//,""))]);
 for(const a of accepted){const file=a.file.replace(/^desktop-preview\//,"");assert.equal(old[file],a.original_sha256);assert.equal(sha(fs.readFileSync(path.join(parent,file))),a.original_sha256);assert.equal(next[file],a.sha256);assert.equal(sha(fs.readFileSync(path.join(__dirname,"..",a.staged_path))),a.sha256);assert.equal(sha(read(file)),a.sha256);}

 for(const [file,digest] of Object.entries(old)){
  if(changes.has(file))assert.notEqual(next[file],digest,file);
  else assert.equal(next[file],digest,file);
 }
 console.log("Exact #573 parent comparison: three changed source paths, six accepted repaints, eight added paths; all other paintings unchanged.");
}
const digests = new Set();
for (let id = 7; id <= 36; id++) {
  for (const stage of "abc") {
    const file = 'assets/portraits/c102_' + String(id).padStart(2, '0') + stage + '.webp';
    const image = read(file);
    assert.equal(image.toString('ascii', 8, 16), 'WEBPVP8 ', file);
    if(!approved.has(file)){assert.equal(image.readUInt16LE(26) & 16383, 354, file);assert.equal(image.readUInt16LE(28) & 16383, 472, file);}
    digests.add(sha(image));
  }
}
assert.equal(digests.size, 90);
console.log("Verified all 90 earlier stages, including 25 approved native repaints.");

for (let id=2017;id<=2019;id++)for(const stage of "abcdefg"){
  const file="assets/portraits/studio"+id+stage+".webp",image=read(file);
  assert.equal(image.toString("ascii",8,16),"WEBPVP8 ",file);assert.equal(image.readUInt16LE(26)&16383,640,file);assert.equal(image.readUInt16LE(28)&16383,800,file);assert(!digests.has(sha(image)));digests.add(sha(image));
}
assert.equal(digests.size,111);
console.log("Verified 21 new native-size 640 x 800 paintings.");
for(let id=2020;id<=2022;id++)for(const stage of "abcdefg"){
  const file="assets/portraits/studio"+id+stage+".webp",image=read(file);
  const young="abc".includes(stage),w=young?576:640,h=young?720:800;
  assert.equal(image.toString("ascii",8,16),"WEBPVP8 ",file);assert.equal(image.readUInt16LE(26)&16383,w,file);assert.equal(image.readUInt16LE(28)&16383,h,file);assert(!digests.has(sha(image)));digests.add(sha(image));
}
assert.equal(digests.size,132);
console.log("Verified 21 more original native-size paintings: nine 576x720 and twelve 640x800.");
for(const stage of "abcdefg"){
  const file="assets/portraits/studio2023"+stage+".webp",image=read(file),young="abc".includes(stage);
  assert.equal(image.toString("ascii",8,16),"WEBPVP8 ",file);
  assert.equal(image.readUInt16LE(26)&16383,young?560:680,file);
  assert.equal(image.readUInt16LE(28)&16383,young?700:850,file);
  assert(!digests.has(sha(image)));digests.add(sha(image));
}
assert.equal(digests.size,139);
console.log("Verified seven additional native-size portraits.");
for(let id=2024;id<=2025;id++)for(const stage of "abcdefg"){
 const file="assets/portraits/studio"+id+stage+".webp", image=read(file), full="abeg".includes(stage);
 assert.equal(image.toString("ascii",8,16),"WEBPVP8 ",file);
 assert.equal(image.readUInt16LE(26)&16383,full?760:576,file);
 assert.equal(image.readUInt16LE(28)&16383,full?950:720,file);
 assert(!digests.has(sha(image)));digests.add(sha(image));
}
assert.equal(digests.size,153);
console.log("Verified fourteen new native-size paintings: eight 760x950 and six 576x720.");
for(let id=2026;id<=2027;id++)for(const stage of "abcdefg"){
 const file="assets/portraits/studio"+id+stage+".webp",image=read(file),young="abcd".includes(stage),w=young?560:id===2026?644:636,h=young?700:id===2026?805:795;
 assert.equal(image.toString("ascii",8,16),"WEBPVP8 ",file);assert.equal(image.readUInt16LE(26)&16383,w,file);assert.equal(image.readUInt16LE(28)&16383,h,file);assert(!digests.has(sha(image)));digests.add(sha(image));
}
assert.equal(digests.size,167);
console.log("Verified fourteen new native portraits, no upscaling or historical replacement.");

for(let id=2028;id<=2029;id++)for(const stage of "abcdefg"){
 const file="assets/portraits/studio"+id+stage+".webp",image=read(file),young="abcd".includes(stage);
 assert.equal(image.toString("ascii",8,16),"WEBPVP8 ",file);assert.equal(image.readUInt16LE(26)&16383,young?560:644,file);assert.equal(image.readUInt16LE(28)&16383,young?700:805,file);assert(!digests.has(sha(image)));digests.add(sha(image));
}
assert.equal(digests.size,181);
console.log("Verified fourteen additional native portraits, no upscaling or historic replacement.");
for(const stage of "abcdefg"){
 const file="assets/portraits/studio2030"+stage+".webp",image=read(file),young="abcd".includes(stage);
 assert.equal(image.toString("ascii",8,16),"WEBPVP8 ",file);assert.equal(image.readUInt16LE(26)&16383,young?560:644,file);assert.equal(image.readUInt16LE(28)&16383,young?700:805,file);assert(!digests.has(sha(image)));digests.add(sha(image));
}
assert.equal(digests.size,188);
for(let id=2031;id<=2032;id++)for(const stage of "abcdefg"){
 const file="assets/portraits/studio"+id+stage+".webp",image=read(file),elder=stage==="g";
 assert.equal(image.toString("ascii",8,16),"WEBPVP8 ",file);
 assert.equal(image.readUInt16LE(26)&16383,elder?1080:760,file);
 assert.equal(image.readUInt16LE(28)&16383,elder?1350:950,file);
 assert(!digests.has(sha(image)));digests.add(sha(image));
}
assert.equal(digests.size,202);
console.log("Fourteen additional original, native-resolution portraits verified.");


for(let id=2033;id<=2034;id++)for(const stage of "abcdefg"){
 const file="assets/portraits/studio"+id+stage+".webp",image=read(file),young="abcd".includes(stage);
 assert.equal(image.toString("ascii",8,16),"WEBPVP8 ",file);
 assert.equal(image.readUInt16LE(26)&16383,young?536:576,file);
 assert.equal(image.readUInt16LE(28)&16383,young?670:720,file);
 assert(!digests.has(sha(image)));digests.add(sha(image));
}
assert.equal(digests.size,216);
console.log("Fourteen more original native painting crops verified.");
for(let id=2035;id<=2040;id++)for(const stage of "abcdefg"){
 const file="assets/portraits/studio"+id+stage+".webp",image=read(file);
 assert.equal(image.toString("ascii",8,16),"WEBPVP8 ",file);
 const w=image.readUInt16LE(26)&16383,h=image.readUInt16LE(28)&16383;
 assert(w>=640&&h>=800&&w*5===h*4,file);
 assert(!digests.has(sha(image)),file);digests.add(sha(image));
}
assert.equal(digests.size,258);
console.log("Verified forty-two new original native paintings >=640x800.");
const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,"../docs/research/portrait-ch133/manifest.json")));
assert.equal(manifest.identity,"studio2040");assert.equal(manifest.frames.length,7);
for(const f of manifest.frames){const b=read(f.file);assert.equal(sha(b),f.sha256,f.file);assert.equal(b.length,f.bytes);assert.equal(b.readUInt16LE(26)&16383,f.width);assert.equal(b.readUInt16LE(28)&16383,f.height);assert.equal(f.upscaled,false);}
const newManifest=JSON.parse(fs.readFileSync(path.join(__dirname,"../docs/research/portrait-ch141/manifest.json")));
assert.equal(newManifest.identity,"studio2041");assert.equal(newManifest.frames.length,7);
for(const f of newManifest.frames){const b=read(f.file);assert.equal(b.toString("ascii",8,16),"WEBPVP8 ");assert.equal(sha(b),f.sha256,f.file);assert.equal(b.length,f.bytes);assert.equal(b.readUInt16LE(26)&16383,f.width);assert.equal(b.readUInt16LE(28)&16383,f.height);assert.equal(f.width*5,f.height*4);assert.equal(f.upscaled,false);assert(!digests.has(f.sha256));digests.add(f.sha256);}
assert.equal(digests.size,265);
const latestManifest=JSON.parse(fs.readFileSync(path.join(__dirname,"../docs/research/portrait-ch142/manifest.json")));
assert.equal(latestManifest.identity,"studio2142");assert.equal(latestManifest.frames.length,7);
for(const f of latestManifest.frames){const b=read(f.file);assert.equal(b.toString("ascii",8,16),"WEBPVP8 ");assert.equal(sha(b),f.sha256,f.file);assert.equal(b.length,f.bytes);assert.equal(b.readUInt16LE(26)&16383,f.width);assert.equal(b.readUInt16LE(28)&16383,f.height);assert.equal(f.width*5,f.height*4);assert.equal(f.upscaled,false);assert(!digests.has(f.sha256));digests.add(f.sha256);}
assert.equal(digests.size,272);
execFileSync(process.execPath,[path.join(__dirname,"studio-2044-generations.cjs"),root],{stdio:"inherit"});

execFileSync(process.execPath,[path.join(__dirname,"ch132-poll-save.cjs"),root],{stdio:"inherit"});

execFileSync(process.execPath,[path.join(__dirname,"ch133-pollwatch-scope.cjs"),root],{stdio:"inherit"});

execFileSync(process.execPath,[path.join(__dirname,"ch136-poll-district.cjs"),root],{stdio:"inherit"});
execFileSync(process.execPath,[path.join(__dirname,"ch137-confirmation-save.cjs"),root],{stdio:"inherit"});
