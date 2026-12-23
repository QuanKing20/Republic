"use strict";
// CH151 verifier: package inventory/launcher pins, CH151 links in index.html,
// and the evidence receipt + screenshots under docs/ch151-draft-laws-legislature.
// Usage: node candidate-qa/verify-ch151.cjs [desktop-preview] [receipt.json]
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const root = path.resolve(process.argv[2] || "desktop-preview");
const receiptFile = path.resolve(process.argv[3] || "docs/ch151-draft-laws-legislature/receipt.json");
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
const pin = (launch.match(/const INVENTORY_SHA="([a-f0-9]{64})"/) || [])[1];
assert(pin, "launcher INVENTORY_SHA present");
assert.equal(sha(raw), pin, "inventory pin");
const files = Object.entries(JSON.parse(raw));
assert.equal(files.length, 2088, "inventory entries");
assert(files.some(([name]) => name === "src/ch151-focus.css"), "CH151 CSS listed");
assert(files.some(([name]) => name === "src/ch151-focus.js"), "CH151 JS listed");
for (const [name, digest] of files) assert.equal(sha(read(name)), digest, "hash " + name);
const html = read("index.html").toString();
assert(html.includes('<link rel="stylesheet" href="src/ch151-focus.css">'), "CH151 CSS linked");
assert(html.indexOf('src/ch151-focus.css') > html.indexOf('src/ch149-interface-refinement.css'), "CH151 CSS is loaded last");
assert(html.includes('<script src="src/ch151-focus.js"></script>'), "CH151 focus script linked");
assert(html.indexOf('src/ch151-focus.js') > html.indexOf('src/ch149-interface-refinement.js'), "CH151 script loads last");
const receipt = JSON.parse(fs.readFileSync(receiptFile, "utf8"));
assert.equal(receipt.base, "b2e7df0482694631cc87c12320ae9c01d3ae0cd9");
assert.deepEqual(receipt.configs, ["1280x720-ts100", "1280x720-ts125", "1440x900-ts100", "1440x900-ts125"]);
assert.equal(receipt.failureCount, 0, "receipt has no failures");
assert.equal(receipt.failures.length, 0);
assert(receipt.checkCount >= 240, "receipt check count");
const shotsDir = path.join(path.dirname(receiptFile), "shots");
assert.equal(receipt.screenshots.length, 40, "before/after screenshots recorded");
for (const s of receipt.screenshots) assert(fs.existsSync(path.join(shotsDir, s.file)), "missing screenshot " + s.file);
// Defects proven on the base and closed in the build (measured in the receipt itself).
const focusActions = ["draftAnalyze", "draftReview", "draftReturn", "draftSave", "draftOpen", "draftDelete", "draftNew", "draftAccept", "projectVote", "campaignOpen", "campaignClose", "filterTrust", "drawerCloseEsc", "drawerCloseX"];
for (const k of receipt.configs) {
  const { before, after } = receipt.results[k];
  assert.equal(before.errors.length, 0, k + " before errors");
  assert.equal(after.errors.length, 0, k + " after errors");
  for (const n of focusActions) {
    assert.equal(before.focus[n].tag, "BODY", `${k} base ${n} loses focus`);
    assert.notEqual(after.focus[n].tag, "BODY", `${k} after ${n} restores focus`);
    assert(after.focus[n].inMain && after.focus[n].fv && after.focus[n].ring && after.focus[n].inVp, `${k} after ${n} visible focus`);
  }
  assert(before.stg.clipped.length >= 2, k + " base stage labels clipped");
  assert.equal(after.stg.clipped.length, 0, k + " stage labels visible");
  assert.equal(after.stg.overlap, 0, k + " stage labels do not overlap");
  assert(!after.lawsGeom.top.innerScroll && after.lawsGeom.top.clippedInWrap.length === 0 && after.lawsGeom.visibleAtBottom, k + " Laws buttons visible");
  const openRow = after.savedRows.find(r => r.openNow);
  assert(openRow && openRow.sameLine && openRow.insideRow, k + " saved draft actions on one line");
  assert(before.sig.length === after.sig.length, k + " parity checkpoints");
  for (let i = 0; i < after.sig.length; i++) {
    assert.equal(before.sig[i].saveHash, after.sig[i].saveHash, `${k} save parity ${after.sig[i].label}`);
    assert.equal(before.sig[i].saveLen, after.sig[i].saveLen, `${k} save length ${after.sig[i].label}`);
    assert.equal(before.sig[i].rng, after.sig[i].rng, `${k} RNG parity ${after.sig[i].label}`);
    assert.equal(before.sig[i].viewHash, after.sig[i].viewHash, `${k} view text parity ${after.sig[i].label}`);
  }
  for (const [name, w] of Object.entries(after.walks)) assert(w.stops >= 5 && w.badCount === 0, `${k} walk ${name}`);
  assert(after.clips.draftEditor && after.clips.draftEditor.mainOver <= 1 && after.clips.draftEditor.own.length === 0 && after.clips.draftEditor.anc.length === 0, `${k} Draft editor clips`);
  assert(after.clips.draftLongSaved && after.clips.draftLongSaved.mainOver <= 1 && after.clips.draftLongSaved.own.length === 0, `${k} Draft long saved clips`);
  assert(after.lawsNoMatch && after.lawsNoMatch.count === 0 && after.lawsNoMatch.active === true, `${k} Laws no-match search`);
  assert(after.clips.lawsNoMatch && after.clips.lawsNoMatch.own.length === 0 && after.clips.lawsNoMatch.anc.length === 0, `${k} Laws no-match clips`);
  assert(after.deleteSteps && after.deleteSteps.length >= 1 && after.deleteSteps[after.deleteSteps.length - 1].left === 0 && after.deleteSteps[after.deleteSteps.length - 1].focus.txt === "New draft", `${k} delete last saved draft focus`);
  assert(Array.isArray(after.stgAll) && after.stgAll.length >= 1 && after.stgAll.every(c => c.spans === 5 && c.clipped.length === 0 && c.overlap === 0 && c.inCard), `${k} all stage trackers`);
}
const lawsB = receipt.results["1280x720-ts125"].before.lawsGeom;
assert(lawsB.top.innerScroll && lawsB.top.clippedInWrap.includes("Open the Legislature"), "base 1280x720 125% Laws inner-scroll clip proven");
assert.equal(receipt.results["1280x720-ts125"].before.savedRows.find(r => r.openNow).sameLine, false, "base 1280x720 125% saved-draft stack proven");
console.log(`Verified all 2088 runtime files, launcher pin, CH151 links, and ${receipt.checkCount} checks / ${receipt.screenshots.length} screenshots in the receipt.`);
