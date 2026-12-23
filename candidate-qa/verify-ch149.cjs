"use strict";
// CH149 verifier: package inventory/launcher pins, CH149 links in index.html,
// and the evidence receipt + screenshots under docs/ch149-interface-refinement.
// Usage: node candidate-qa/verify-ch149.cjs [desktop-preview] [receipt.json]
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const root = path.resolve(process.argv[2] || "desktop-preview");
const receiptFile = path.resolve(process.argv[3] || "docs/ch149-interface-refinement/receipt.json");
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
const launch = read(profile + "launch.cjs").toString();
const pin = "8b867dd28e52d7fc07864f926dae6eee86afe4c63ad983e93cf21dd331cdc242";
assert.equal(sha(raw), pin, "inventory pin");
assert(launch.includes('const INVENTORY_SHA="' + pin + '"'), "launcher INVENTORY_SHA");
const files = Object.entries(JSON.parse(raw));
assert.equal(files.length, 2086, "inventory entries");
assert(files.some(([name]) => name === "src/ch149-interface-refinement.css"), "CH149 CSS listed");
assert(files.some(([name]) => name === "src/ch149-interface-refinement.js"), "CH149 JS listed");
for (const [name, digest] of files) assert.equal(sha(read(name)), digest, "hash " + name);
const html = read("index.html").toString();
assert(html.includes('<link rel="stylesheet" href="src/ch149-interface-refinement.css">'), "CH149 CSS linked after CH146");
assert(html.indexOf('src/ch149-interface-refinement.css') > html.indexOf('src/ch146-desktop-polish.css'), "CH149 CSS is loaded last");
assert(html.includes('<script src="src/ch149-interface-refinement.js"></script>'), "CH149 focus script linked");
assert(html.indexOf('src/ch149-interface-refinement.js') > html.indexOf('src/graphics-data.js'), "CH149 script loads after app scripts");
const receipt = JSON.parse(fs.readFileSync(receiptFile, "utf8"));
assert.equal(receipt.base, "cdcc6398bcffa3f654b541c5768222a759f802dd");
assert.deepEqual(receipt.configs, [
  "1280x720-sc100-ts100", "1280x720-sc100-ts125",
  "1440x900-sc100-ts100", "1440x900-sc100-ts125",
  "1920x1080-sc100-ts100", "1920x1080-sc100-ts125",
  "2560x1440-sc100-ts100", "2560x1440-sc100-ts125",
  "1280x720-sc125-ts125", "1440x900-sc125-ts125"
]);
assert.equal(receipt.failureCount, 0, "receipt has no failures");
assert.equal(receipt.failures.length, 0);
assert(receipt.checkCount >= 1200, "receipt check count");
const shotsDir = path.join(path.dirname(receiptFile), "shots");
assert(receipt.screenshots.length >= 30, "before/after screenshots recorded");
for (const s of receipt.screenshots) assert(fs.existsSync(path.join(shotsDir, s.file)), "missing screenshot " + s.file);
console.log(`Verified all 2086 runtime files, launcher pin, CH149 links, and ${receipt.checkCount} checks / ${receipt.screenshots.length} screenshots in the receipt.`);
