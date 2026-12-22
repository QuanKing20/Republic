"use strict";
// CH129 verifier: CH127 combined candidate with 26 held/rejected c102 repaints restored to their originals. Historical verifiers remain unchanged.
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
const pin = "2afa726c0522fa71a9213ecee5b8c7a3265292ce280a2b9a878a37b741efb606";
assert.equal(sha(raw), pin);
assert.equal(sha(launch), "495668236a5f4f15b5f10f890d465b0c12a7981c1ce72c820f7ecc0f0e8a045a");
assert(launch.toString().includes('const INVENTORY_SHA="' + pin + '"'));
const files = Object.entries(JSON.parse(raw));
assert.equal(files.length, 1770);
assert.equal(files.filter(([name]) => name.startsWith("assets/")).length, 1601);
for (const [name, digest] of files) assert.equal(sha(read(name)), digest, name);
console.log("Verified all 1770 runtime files and launcher.");
const suites = [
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
];
for (const suite of suites) {
  execFileSync(process.execPath, [path.join(__dirname, suite), root], { stdio: "inherit" });
}
console.log("All twenty-six gameplay suites passed.");

// Check native VP8 frame dimensions and ensure every age stage has distinct bytes.
// Full decoding is covered separately in browser-studio.cjs on both platforms.
const all58=JSON.parse(fs.readFileSync(path.join(__dirname,"portrait-ch122-applied.json")));
const reverted=new Set(JSON.parse(fs.readFileSync(path.join(__dirname,"portrait-ch129-reverted.json"))).reverted);
assert.equal(reverted.size,26);
const applied=all58.filter(a=>!reverted.has(a.file));
assert.equal(applied.length,32);
for(const a of all58)if(reverted.has(a.file))assert.equal(sha(read("assets/portraits/"+a.file)),a.original_sha256,"restored original "+a.file);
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
 assert.equal(Object.keys(old).length,Object.keys(next).length);
 for(const [file,digest] of Object.entries(old)){
  if(approved.has(file)){assert.equal(digest,approved.get(file).original_sha256,file);assert.equal(next[file],approved.get(file).sha256,file);}
  else if(file==="src/career.js")assert.notEqual(next[file],digest,file);
  else assert.equal(next[file],digest,file);
 }
 console.log("32 accepted replacements, 26 restored originals and campaign fix verified; all other runtime inventory entries unchanged.");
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
for(let id=2035;id<=2039;id++)for(const stage of "abcdefg"){
 const file="assets/portraits/studio"+id+stage+".webp",image=read(file);
 assert.equal(image.toString("ascii",8,16),"WEBPVP8 ",file);
 const w=image.readUInt16LE(26)&16383,h=image.readUInt16LE(28)&16383;
 assert(w>=640&&h>=800&&w*5===h*4,file);
 assert(!digests.has(sha(image)),file);digests.add(sha(image));
}
assert.equal(digests.size,251);
console.log("Verified thirty-five new original native paintings >=640x800.");
execFileSync(process.execPath,[path.join(__dirname,"studio-2041-generations.cjs"),root],{stdio:"inherit"});
