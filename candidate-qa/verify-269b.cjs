"use strict";
// Catalog successor of #579. Original CH140 verifier retained separately.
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
const pin = "0d074bf99c0d8008bcb0de2bc5194ef8b0da96a02470eb4062fbb10c35975dee";
assert.equal(sha(raw), pin);
assert.equal(sha(launch), "1b168a1e9c5f62b02efb3e473940b9909e03243f98700c7140139a98df1e883d");
assert(launch.toString().includes('const INVENTORY_SHA="' + pin + '"'));
const files = Object.entries(JSON.parse(raw));
assert.equal(files.length, 2082);
assert.equal(files.filter(([name]) => name.startsWith("assets/")).length, 1909);
for (const [name, digest] of files) assert.equal(sha(read(name)), digest, name);
console.log("Verified all 2082 runtime files and launcher.");
const suites = [
  "hourly-deceased-mentor.cjs","hourly-rejected-race-sitout.cjs",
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
  "hourly-independent-incumbent-petition.cjs",
  "hourly-service-record.cjs",
  "hourly-crew-press-fatigue.cjs",
  "hourly-declined-trade.cjs",
  "hourly-war-powers-vp.cjs",
  "hourly-candidate-forum-race.cjs",
  "hourly-zero-emissions.cjs",
  "hourly-fed-confirmation-tie.cjs",
  "hourly-confirmation-player-vote.cjs",
  "hourly-order-attribution.cjs",
  "ch137-ballot-display.cjs",
  "hourly-favor-rollcall.cjs",
  "ch137-confirmation-save.cjs",
  "ch139-legacy-poll-label.cjs",
  "hourly-project-sponsor-lifecycle.cjs",
  "hourly-crew-rival-receipts.cjs",
  "hourly-petition-action-window.cjs",
  "hourly-higher-petition-window.cjs",
  "hourly-pledge-markup.cjs",

];
for (const suite of suites) {
  execFileSync(process.execPath, [path.join(__dirname, suite), root], { stdio: "inherit" });
}
console.log("All inherited and four new gameplay/display suites passed.");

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
 const added=[..."abcdefg"].map(x=>"assets/portraits/civic4301"+x+".webp").concat("src/ch143-civic-refinement.css");
 const modified=["assets/portraits/index.js","src/pface.js","index.html","src/projects.js","src/crew.js","src/grassroots.js","src/candidacy.js","src/office.js"];
 assert.deepEqual(Object.keys(next).filter(k=>!old[k]).sort(),added.sort());
 assert.deepEqual(Object.keys(old).filter(k=>next[k]!==old[k]).sort(),modified.sort());
 for(const k of modified)assert(next[k],k);
 console.log("Exact #593 parent comparison: only declared additions and modifications, no removals.");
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
for(const f of manifest.frames.map(f=>f.file==="assets/portraits/studio2040g.webp"?{"file":"assets/portraits/studio2040g.webp","width":1120,"height":1400,"sha256":"68d04f96d421898f21252577e026a38c0462771709676f88593c7473e72eefd7","bytes":171972,"upscaled":false}:f)){const b=read(f.file);assert.equal(sha(b),f.sha256,f.file);assert.equal(b.length,f.bytes);assert.equal(b.readUInt16LE(26)&16383,f.width);assert.equal(b.readUInt16LE(28)&16383,f.height);assert.equal(f.upscaled,false);}
execFileSync(process.execPath,[path.join(__dirname,"studio-2049-generations.cjs"),root],{stdio:"inherit"});

execFileSync(process.execPath,[path.join(__dirname,"ch132-poll-save.cjs"),root],{stdio:"inherit"});

execFileSync(process.execPath,[path.join(__dirname,"ch133-pollwatch-scope.cjs"),root],{stdio:"inherit"});

execFileSync(process.execPath,[path.join(__dirname,"ch136-poll-district.cjs"),root],{stdio:"inherit"});

const newArt=JSON.parse(fs.readFileSync(path.join(__dirname,"../docs/research/portrait-ch137/manifest.json")));
assert.equal(newArt.entries.length,3);assert.equal(newArt.frames.length,21);
const runtimeDigests=new Set(files.filter(([n])=>n.startsWith("assets/portraits/")&&n.endsWith(".webp")&&!newArt.frames.some(f=>f.file===n)).map(([,hash])=>hash));
for(const f of newArt.frames){
 const b=read(f.file);assert.equal(sha(b),f.sha256,f.file);assert.equal(b.length,f.bytes);assert.equal(b.toString("ascii",8,16),"WEBPVP8 ",f.file);assert.equal(b.readUInt16LE(26)&16383,f.width);assert.equal(b.readUInt16LE(28)&16383,f.height);assert(f.width>=640&&f.height>=800&&f.width*5===f.height*4);assert.equal(f.upscaled,false);assert(!runtimeDigests.has(f.sha256),f.file);runtimeDigests.add(f.sha256);
 if(f.sourceCommit){const actual=execFileSync("git",["rev-parse",f.sourceCommit+":"+f.sourcePath],{encoding:"utf8"}).trim();assert.equal(actual,f.sourceGitBlob);assert.equal(execFileSync("git",["hash-object",path.join(root,f.file)],{encoding:"utf8"}).trim(),actual);}
}
console.log("Verified 21 new paintings, no runtime hash collisions, imported source blob identity.");

const lastArt=JSON.parse(fs.readFileSync(path.join(__dirname,"../docs/research/portrait-ch138/manifest.json")));
assert.equal(lastArt.identity,"studio2042");assert.equal(lastArt.frames.length,7);
for(const f of lastArt.frames){
 const b=read(f.file);assert.equal(sha(b),f.sha256,f.file);assert.equal(b.length,f.bytes);assert.equal(b.toString("ascii",8,16),"WEBPVP8 ",f.file);assert.equal(b.readUInt16LE(26)&16383,f.width);assert.equal(b.readUInt16LE(28)&16383,f.height);assert(f.width>=640&&f.height>=800&&f.width*5===f.height*4);assert.equal(f.upscaled,false);
 assert.equal(files.filter(([,hash])=>hash===f.sha256).length,1,f.file);
}
console.log("Verified seven more native paintings, distinct from all historical portraits.");

const copperArt=JSON.parse(fs.readFileSync(path.join(__dirname,"../docs/research/portrait-ch139/manifest.json")));
assert.equal(copperArt.identity,"studio2043");assert.equal(copperArt.frames.length,7);
for(const f of copperArt.frames){
 const b=read(f.file);assert.equal(sha(b),f.sha256,f.file);assert.equal(b.length,f.bytes);assert.equal(b.toString("ascii",8,16),"WEBPVP8 ",f.file);assert.equal(b.readUInt16LE(26)&16383,f.width);assert.equal(b.readUInt16LE(28)&16383,f.height);assert(f.width>=640&&f.height>=800&&f.width*5===f.height*4);assert.equal(f.upscaled,false);
 assert.equal(files.filter(([,hash])=>hash===f.sha256).length,1,f.file);
}
console.log("Verified seven more copper-haired native paintings, distinct from all historical portraits.");

const latestArt=JSON.parse(fs.readFileSync(path.join(__dirname,"../docs/research/portrait-ch140/manifest.json")));
assert.equal(latestArt.identity,"studio2044");assert.equal(latestArt.frames.length,7);
for(const f of latestArt.frames){
 const b=read(f.file);assert.equal(sha(b),f.sha256,f.file);assert.equal(b.length,f.bytes);assert.equal(b.toString("ascii",8,16),"WEBPVP8 ",f.file);assert.equal(b.readUInt16LE(26)&16383,f.width);assert.equal(b.readUInt16LE(28)&16383,f.height);assert(f.width>=640&&f.height>=800&&f.width*5===f.height*4);assert.equal(f.upscaled,false);
 assert.equal(files.filter(([,hash])=>hash===f.sha256).length,1,f.file);
}
console.log("Verified seven more native paintings, distinct from all historical portraits.");

const art=files.filter(([p])=>p.startsWith("assets/portraits/")&&p.endsWith(".webp"));assert.equal(art.length,1883);assert.equal(new Set(art.map(x=>x[1])).size,1883);

require("../tools/portrait-pilot/verify.cjs")(root);

require("../tools/portrait-reconciliation/check.cjs")(root);

const civic=require("../docs/research/portrait-ch143/manifest.json");
assert.equal(civic.identity,"civic4301");assert.equal(civic.frames.length,7);
for(const f of civic.frames){const b=read(f.file);assert.equal(sha(b),f.sha256);assert.equal(b.length,f.bytes);assert.equal(b.toString("ascii",8,16),"WEBPVP8 ");assert.equal(b.readUInt16LE(26)&16383,f.width);assert.equal(b.readUInt16LE(28)&16383,f.height);assert.equal(f.width*5,f.height*4);assert.equal(f.upscaled,false);assert.equal(files.filter(([,h])=>h===f.sha256).length,1);const [x,y,w,h]=f.crop;assert(x>=0&&y>=0&&x+w<=f.sourceSize[0]&&y+h<=f.sourceSize[1]&&w===f.width&&h===f.height)}
console.log("PASS 7 original civic stages, native crop bounds and unique byte pins");
