"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { verifyCandidate, _test: { checkPreservation, sha } } = require("./verify-candidate.cjs");

// Real PNG/WebP encoder output for tiny synthetic solid-color fixtures.
// These are test data, never game portraits or evidence of artistic approval.
const original = Buffer.from("UklGRjQAAABXRUJQVlA4ICgAAACQAQCdASoCAAMAAUAmJYgCdLoAA5gA/vfEX+tTIx9GL9H5lyc5wAAA", "base64");
const candidate = Buffer.from("UklGRjQAAABXRUJQVlA4ICgAAACQAQCdASoEAAUAAUAmJYgCdLoAA5gA/vWJH+N5vNa1v7U2KqeTgAAA", "base64");
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAQAAAAFCAIAAADtz9qMAAAAFElEQVR4nGNMsZFjgAEmBiRAJAcAMI4AyBs2aDEAAAAASUVORK5CYII=", "base64");
const docs = "docs/portrait-refinement", inventoryPath = "tools/runtime-profile/inventory.json", launcherPath = "tools/runtime-profile/launch.cjs";
function write(root, name, bytes) { const file = path.join(root, name); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, bytes); }
function json(value) { return JSON.stringify(value, null, 2) + "\n"; }

function fixture(t, count = 2) {
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), "republic-preservation-test-"));
  t.after(() => fs.rmSync(temporary, { recursive: true, force: true }));
  const baselineRoot = path.join(temporary, "baseline"), sourceRoot = path.join(temporary, "candidate");
  const runtimeRoot = path.join(sourceRoot, "desktop-preview"), pngRoot = path.join(sourceRoot, docs, "source-pngs");
  const inventory = {}, families = [], changes = [];
  const bands = ["18–24", "25–34", "35–44", "45–54", "55–64", "65–74", "75+"];
  for (let index = 0; index < count; index++) {
    const id = "fixture" + index;
    const stages = [..."fagbcde"].map((suffix, bandIndex) => {
      const file = "assets/portraits/" + id + suffix + ".webp";
      write(baselineRoot, file, original); inventory[file] = sha(original);
      return { suffix, ageBand: bands[bandIndex], bandIndex, file, sha256: sha(original) };
    });
    families.push({ id, order: "fagbcde", stages });
    changes.push({ id, stage: "g", ageBand: bands[2], path: "assets/portraits/" + id + "g.webp", originalSha256: sha(original), candidateSha256: sha(candidate), originalDimensions: [2, 3], candidateDimensions: [4, 5], candidateBytes: candidate.length, sourcePng: id + ".png", sourcePngSha256: sha(png), references: ["a", "b"].map(suffix => ({ path: "assets/portraits/" + id + suffix + ".webp", sha256: sha(original) })) });
  }
  for (const [name, bytes] of [["src/game.js", "const economy = 42;\n"], ["src/pface.js", "const order = 'fagbcde';\n"], ["assets/portraits/index.js", "const allocations = [];\n"]]) {
    write(baselineRoot, name, bytes); inventory[name] = sha(Buffer.from(bytes));
  }
  const inventoryText = json(inventory), originalPin = sha(Buffer.from(inventoryText));
  write(baselineRoot, inventoryPath, inventoryText);
  const baselineLauncher = 'const MANIFEST_PIN="' + "1".repeat(64) + '";\nconst IMPORT_PIN="' + "2".repeat(64) + '";\nconst INVENTORY_SHA="' + originalPin + '";\nconst unchangedBehavior = true;\n';
  write(baselineRoot, launcherPath, baselineLauncher);
  fs.cpSync(baselineRoot, runtimeRoot, { recursive: true });
  const candidateInventory = { ...inventory };
  for (const change of changes) {
    write(runtimeRoot, change.path, candidate);
    write(sourceRoot, docs + "/originals/" + path.posix.basename(change.path), original);
    write(sourceRoot, docs + "/candidates/" + path.posix.basename(change.path), candidate);
    write(pngRoot, change.sourcePng, png);
    candidateInventory[change.path] = change.candidateSha256;
  }
  const candidatePin = sha(Buffer.from(json(candidateInventory)));
  write(runtimeRoot, inventoryPath, json(candidateInventory));
  write(runtimeRoot, launcherPath, baselineLauncher.replace(originalPin, candidatePin));
  const repairs = { schema: "republic.portrait-refinement-candidates/1", baseCommit: "0".repeat(40), originalInventorySha256: originalPin, candidateInventorySha256: candidatePin, changes };
  write(sourceRoot, docs + "/repairs.json", json(repairs));
  const frozen = { sourceCommit: repairs.baseCommit, inventorySha256: originalPin, families };
  function saveRepairs() { write(sourceRoot, docs + "/repairs.json", json(repairs)); }
  function repinInventory(next) {
    const old = repairs.candidateInventorySha256, text = json(next);
    repairs.candidateInventorySha256 = sha(Buffer.from(text));
    write(runtimeRoot, inventoryPath, text);
    write(runtimeRoot, launcherPath, fs.readFileSync(path.join(runtimeRoot, launcherPath), "utf8").replace(old, repairs.candidateInventorySha256));
    saveRepairs();
  }
  return { baselineRoot, sourceRoot, runtimeRoot, pngRoot, frozen, repairs, candidateInventory, saveRepairs, repinInventory, run: () => checkPreservation({ baselineRoot, sourceRoot, pngRoot, frozen }) };
}

test("exactly listed changes pass without granting artistic, gameplay, or production approval", t => {
  const f = fixture(t), r = f.run();
  assert.equal(r.portraitPayloadsChanged, 2);
  assert.equal(r.runtimeInventoryPathsPreserved, 17);
  assert.equal(r.completeRuntimeFilePathsPreserved, 19);
  assert.equal(r.otherInventoryPayloadsByteIdentical, 15);
  assert.equal(r.baselineAnchorsVerified, false); // Synthetic core fixture is not a #574 receipt.
  assert.equal(r.artisticApproval, false); assert.equal(r.gameplayApproval, false); assert.equal(r.productionApproval, false);
});
test("change count is dynamic and accepts seven independently listed payloads", t => {
  const f = fixture(t, 7); assert.equal(f.run().portraitPayloadsChanged, 7);
});
test("an unlisted portrait edit is rejected even after its inventory and current pin are recomputed", t => {
  const f = fixture(t), file = "assets/portraits/fixture0a.webp";
  write(f.runtimeRoot, file, candidate); f.candidateInventory[file] = sha(candidate); f.repinInventory(f.candidateInventory);
  assert.throws(f.run, /Inventory changed beyond/);
});
test("removing an original runtime path is rejected", t => {
  const f = fixture(t); fs.unlinkSync(path.join(f.runtimeRoot, "assets/portraits/fixture0e.webp"));
  assert.throws(f.run, /Runtime file path set changed/);
});
test("deleting both the file and its inventory entry cannot hide a removal", t => {
  const f = fixture(t), file = "src/game.js";
  fs.unlinkSync(path.join(f.runtimeRoot, file)); delete f.candidateInventory[file]; f.repinInventory(f.candidateInventory);
  assert.throws(f.run, /Runtime inventory path list/);
});
test("an incorrect original archive is rejected", t => {
  const f = fixture(t); write(f.sourceRoot, docs + "/originals/fixture0g.webp", candidate);
  assert.throws(f.run, /Original archive differs/);
});
test("unauthorized gameplay code drift is rejected even with a recomputed inventory", t => {
  const f = fixture(t), file = "src/game.js", bytes = Buffer.from("const economy = 999;\n");
  write(f.runtimeRoot, file, bytes); f.candidateInventory[file] = sha(bytes); f.repinInventory(f.candidateInventory);
  assert.throws(f.run, /Inventory changed beyond/);
});
test("a wrong current launcher pin is rejected", t => {
  const f = fixture(t), p = path.join(f.runtimeRoot, launcherPath);
  fs.writeFileSync(p, fs.readFileSync(p, "utf8").replace(f.repairs.candidateInventorySha256, "a".repeat(64)));
  assert.throws(f.run, /Candidate launcher current pin mismatch/);
});
test("changing a historical pin is rejected while the current pin remains correct", t => {
  const f = fixture(t), p = path.join(f.runtimeRoot, launcherPath);
  fs.writeFileSync(p, fs.readFileSync(p, "utf8").replace("1".repeat(64), "3".repeat(64)));
  assert.throws(f.run, /Unauthorized launcher code or historical pin drift/);
});
test("launcher behavior edits cannot accompany an otherwise legitimate pin update", t => {
  const f = fixture(t), p = path.join(f.runtimeRoot, launcherPath);
  fs.writeFileSync(p, fs.readFileSync(p, "utf8").replace("unchangedBehavior = true", "unchangedBehavior = false"));
  assert.throws(f.run, /Unauthorized launcher code or historical pin drift/);
});
test("the source PNG must be the exact manifest-bound original", t => {
  const f = fixture(t); write(f.pngRoot, "fixture0.png", Buffer.concat([png, Buffer.from("different")]));
  assert.throws(f.run, /Source PNG digest mismatch/);
});
test("incorrect declared dimensions are rejected independently of a matching asset hash", t => {
  const f = fixture(t); f.repairs.changes[0].candidateDimensions = [400, 500]; f.saveRepairs();
  assert.throws(f.run, /Candidate WebP dimensions mismatch/);
});
test("the archived candidate WebP must equal the active runtime bytes", t => {
  const f = fixture(t); write(f.sourceRoot, docs + "/candidates/fixture0g.webp", original);
  assert.throws(f.run, /Candidate artifact differs/);
});
test("a portrait cannot be relabeled into a different age band", t => {
  const f = fixture(t); f.repairs.changes[0].ageBand = "55–64"; f.saveRepairs();
  assert.throws(f.run, /Repair age mapping differs/);
});
test("duplicate change records cannot inflate approved payload counts", t => {
  const f = fixture(t); f.repairs.changes.push({ ...f.repairs.changes[0] }); f.saveRepairs();
  assert.throws(f.run, /Duplicate repair path/);
});
test("an extra runtime file is rejected even when absent from the inventory", t => {
  const f = fixture(t); write(f.runtimeRoot, "src/unlisted.js", "unexpected\n");
  assert.throws(f.run, /Runtime file path set changed/);
});
test("a symbolic link cannot substitute for an approved payload", t => {
  const f = fixture(t), relative = f.repairs.changes[0].path, p = path.join(f.runtimeRoot, relative);
  fs.unlinkSync(p); fs.symlinkSync(path.join(f.sourceRoot, docs, "candidates", path.posix.basename(relative)), p);
  assert.throws(f.run, /Symlink rejected/);
});
test("production entry point refuses a synthetic baseline; no CLI pin override exists", t => {
  const f = fixture(t);
  assert.throws(() => verifyCandidate(f), /Not the frozen #574 baseline inventory/);
});
