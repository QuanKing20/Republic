"use strict";
// Run from repository root with node candidate-qa/verify-gameplay-integration.cjs
// Parent #489 a091ae3d5da9f48cbdfb63af764a1d116ae1330c. Keep historical pins intact.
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
const pin = "aea1f4adbc3df8d540ff3a548969ce53917c93ea80c0b885dfc0c0db0f637062";
assert.equal(sha(raw), pin);
assert.equal(sha(launch), "96d478ea2b795e1a0d8ee61d938d1a991c276276718707b2500f89b832ba0d9c");
assert(launch.toString().includes('const INVENTORY_SHA="' + pin + '"'));
const files = Object.entries(JSON.parse(raw));
assert.equal(files.length, 1093);
assert.equal(files.filter(([name]) => name.startsWith("assets/")).length, 928);
for (const [name, digest] of files) assert.equal(sha(read(name)), digest, name);
console.log("Verified all 1093 runtime files and launcher.");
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
