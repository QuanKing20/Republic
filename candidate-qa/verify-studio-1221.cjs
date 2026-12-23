"use strict";
// Run from repository root with node candidate-qa/verify-studio-1221-generations.cjs
// Parent #505 f608371f8d472b89da8189fc7615a52690294cbc. Keep historical pins intact.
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
const pin = "6e87bde9c53f6464e3a8ee40be761c45db41d976ea9022ddeda17b9de7da11f3";
assert.equal(sha(raw), pin);
assert.equal(sha(launch), "82d9f35cffd40263f2603f1e2659572579586a305b15495a85a25a834f6c2d62");
assert(launch.toString().includes('const INVENTORY_SHA="' + pin + '"'));
const files = Object.entries(JSON.parse(raw));
assert.equal(files.length, 1626);
assert.equal(files.filter(([name]) => name.startsWith("assets/")).length, 1461);
for (const [name, digest] of files) assert.equal(sha(read(name)), digest, name);
console.log("Verified all 1626 runtime files and launcher.");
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
];
for (const suite of suites) {
  execFileSync(process.execPath, [path.join(__dirname, suite), root], { stdio: "inherit" });
}
console.log("All fourteen gameplay suites passed.");

// Check native VP8 frame dimensions and ensure every age stage has distinct bytes.
// Full decoding is covered separately in browser-studio.cjs on both platforms.
const digests = new Set();
for (let id = 7; id <= 36; id++) {
  for (const stage of "abc") {
    const file = 'assets/portraits/c102_' + String(id).padStart(2, '0') + stage + '.webp';
    const image = read(file);
    assert.equal(image.toString('ascii', 8, 16), 'WEBPVP8 ', file);
    assert.equal(image.readUInt16LE(26) & 16383, 354, file);
    assert.equal(image.readUInt16LE(28) & 16383, 472, file);
    digests.add(sha(image));
  }
}
assert.equal(digests.size, 90);
console.log("Verified all 90 repainted stages at 354 x 472.");

for (let id=2017;id<=2019;id++)for(const stage of "abcdefg"){
  const file="assets/portraits/studio"+id+stage+".webp",image=read(file);
  assert.equal(image.toString("ascii",8,16),"WEBPVP8 ",file);assert.equal(image.readUInt16LE(26)&16383,640,file);assert.equal(image.readUInt16LE(28)&16383,800,file);assert(!digests.has(sha(image)));digests.add(sha(image));
}
assert.equal(digests.size,111);
console.log("Verified 21 new native-size 640 x 800 paintings.");
execFileSync(process.execPath, [path.join(__dirname,"studio-1221-generations.cjs"), root], {stdio:"inherit"});
