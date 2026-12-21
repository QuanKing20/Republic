"use strict";
// Run from repository root with node candidate-qa/verify-generations.cjs
// Parent #502 95d086844a6e2feb0ef9a4fb56a8f848c0cdd494. Keep historical pins intact.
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
const pin = "6c1bd3aa20b524a94dfcfd32e40cf05de77e6e4e70d9f7fe5558ed0a1c7de6d3";
assert.equal(sha(raw), pin);
assert.equal(sha(launch), "4ea238dcc75580369be6bce1079c1e139f77cc89fbe1a326a4d9e4decc7f6690");
assert(launch.toString().includes('const INVENTORY_SHA="' + pin + '"'));
const files = Object.entries(JSON.parse(raw));
assert.equal(files.length, 1605);
assert.equal(files.filter(([name]) => name.startsWith("assets/")).length, 1440);
for (const [name, digest] of files) assert.equal(sha(read(name)), digest, name);
console.log("Verified all 1605 runtime files and launcher.");
const suites = [
  "hourly-national-ballot.cjs", // #490
  "hourly-three-way-strategy.cjs", // #491
  "hourly-rival-renewal.cjs", // #492
  "hourly-endorsement-race-lifecycle.cjs", // #493
  "hourly-project-office-lifecycle.cjs", // #494
  "hourly-independent-petition.cjs", // #495
  "hourly-filed-ballot-return.cjs", // #496
  "hourly-caucus-amendment.cjs", // #497
];
for (const suite of suites) {
  execFileSync(process.execPath, [path.join(__dirname, suite), root], { stdio: "inherit" });
}
console.log("All eight gameplay suites passed.");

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

execFileSync(process.execPath, [path.join(__dirname,"generations.cjs"), root], {stdio:"inherit"});
