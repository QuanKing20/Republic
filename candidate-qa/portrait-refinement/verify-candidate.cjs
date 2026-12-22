"use strict";
// Candidate preservation is separate from, and does not relax, the frozen #574 verifier.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { sourceManifest, SOURCE_COMMIT, INVENTORY_SHA256 } = require("./package.cjs");

const INVENTORY = "tools/runtime-profile/inventory.json";
const LAUNCHER = "tools/runtime-profile/launch.cjs";
const DOCS = "docs/portrait-refinement";
const BASELINE_LAUNCHER_SHA256 = "55c6d7d7d8cf5a4f212007365d079f23078281db7937cf59dace69d44b1590ce";
const sha = bytes => crypto.createHash("sha256").update(bytes).digest("hex");
const digest = value => typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
const own = (object, key) => Object.prototype.hasOwnProperty.call(object, key);

function safeRelative(relative) {
  assert(typeof relative === "string" && relative && !relative.includes("\\") && !relative.includes("\0") && !path.isAbsolute(relative), "Unsafe relative path");
  assert(relative.split("/").every(part => part && part !== "." && part !== ".." && !part.startsWith(".")), "Unsafe relative path: " + relative);
  return relative;
}
function read(root, relative) {
  safeRelative(relative);
  let target = root;
  for (const part of relative.split("/")) {
    target = path.join(target, part);
    assert(!fs.lstatSync(target).isSymbolicLink(), "Symlink rejected: " + relative);
  }
  assert(fs.statSync(target).isFile(), "Not a regular file: " + relative);
  return fs.readFileSync(target);
}
function filesIn(root) {
  const files = [];
  function visit(directory, prefix) {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const relative = prefix + entry.name;
      safeRelative(relative);
      assert(!entry.isSymbolicLink(), "Symlink rejected: " + relative);
      if (entry.isDirectory()) visit(path.join(directory, entry.name), relative + "/");
      else { assert(entry.isFile(), "Non-regular runtime entry: " + relative); files.push(relative); }
    }
  }
  visit(root, "");
  return files.sort();
}

// Dimensions are parsed without native dependencies. This is not a pixel decoder;
// exact hash binding and independent browser decoding remain separate evidence.
function imageDimensions(bytes, format) {
  let result;
  if (format === "png") {
    assert(bytes.length >= 33 && bytes.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex")), "Invalid PNG signature");
    assert.equal(bytes.readUInt32BE(8), 13, "Invalid PNG IHDR length");
    assert.equal(bytes.toString("ascii", 12, 16), "IHDR", "Missing PNG IHDR");
    result = [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
  } else {
    assert.equal(format, "webp", "Unsupported image format");
    assert(bytes.length >= 20 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP", "Invalid WebP signature");
    assert.equal(bytes.readUInt32LE(4) + 8, bytes.length, "Invalid WebP container size");
    let offset = 12, canvas, imageCount = 0;
    while (offset < bytes.length) {
      assert(offset + 8 <= bytes.length, "Truncated WebP chunk header");
      const type = bytes.toString("ascii", offset, offset + 4), size = bytes.readUInt32LE(offset + 4);
      const start = offset + 8, end = start + size;
      assert(end <= bytes.length, "Truncated WebP chunk");
      if (type === "VP8X") {
        assert(size === 10 && !canvas, "Invalid WebP extended header");
        assert(!(bytes[start] & 2), "Animated WebP is not a portrait candidate");
        canvas = [bytes.readUIntLE(start + 4, 3) + 1, bytes.readUIntLE(start + 7, 3) + 1];
      } else if (type === "VP8 ") {
        assert(size >= 10 && !(bytes[start] & 1) && bytes.subarray(start + 3, start + 6).equals(Buffer.from([0x9d, 1, 0x2a])), "Invalid WebP VP8 frame");
        result = [bytes.readUInt16LE(start + 6) & 0x3fff, bytes.readUInt16LE(start + 8) & 0x3fff];
        imageCount++;
      } else if (type === "VP8L") {
        assert(size >= 5 && bytes[start] === 0x2f, "Invalid WebP lossless frame");
        const bits = bytes.readUInt32LE(start + 1);
        result = [(bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1];
        imageCount++;
      } else assert(!["ANIM", "ANMF"].includes(type), "Animated WebP is not a portrait candidate");
      offset = end + (size & 1);
    }
    assert.equal(offset, bytes.length, "Invalid WebP chunk padding");
    assert.equal(imageCount, 1, "WebP must have exactly one static image");
    if (canvas) assert.deepEqual(result, canvas, "WebP canvas/frame dimension mismatch");
  }
  assert(result && result.every(n => Number.isSafeInteger(n) && n > 0), "Invalid image dimensions");
  return result;
}

function replaceInventoryDigest(text, file, before, after) {
  const needle = JSON.stringify(file) + ": " + JSON.stringify(before);
  assert.equal(text.split(needle).length, 2, "Inventory entry is not unique: " + file);
  return text.replace(needle, JSON.stringify(file) + ": " + JSON.stringify(after));
}
function currentPin(text) {
  const matches = [...text.matchAll(/\bconst INVENTORY_SHA="([a-f0-9]{64})";/g)];
  assert.equal(matches.length, 1, "Launcher must contain one current inventory pin");
  return matches[0];
}

// Internal tree checker accepts a previously trusted manifest. The production
// entry point below always establishes the immutable #574 anchors first.
function checkPreservation({ sourceRoot, baselineRoot, pngRoot, frozen }) {
  const candidateRoot = path.join(sourceRoot, "desktop-preview");
  assert.notEqual(fs.realpathSync(candidateRoot), fs.realpathSync(baselineRoot), "Candidate and baseline must be separate trees");
  const repairBytes = read(sourceRoot, DOCS + "/repairs.json"), repairs = JSON.parse(repairBytes);
  assert.equal(repairs.schema, "republic.portrait-refinement-candidates/1", "Unsupported repair manifest schema");
  assert.equal(repairs.baseCommit, frozen.sourceCommit, "Repair base commit differs from frozen source");
  assert.equal(repairs.originalInventorySha256, frozen.inventorySha256, "Repair original inventory pin differs from frozen source");
  assert(digest(repairs.candidateInventorySha256), "Invalid candidate inventory digest");
  assert(Array.isArray(repairs.changes) && repairs.changes.length, "Missing repair changes");
  const originalInventoryBytes = read(baselineRoot, INVENTORY);
  assert.equal(sha(originalInventoryBytes), frozen.inventorySha256, "Baseline inventory bytes changed");
  const originalInventory = JSON.parse(originalInventoryBytes);
  const candidateInventoryBytes = read(candidateRoot, INVENTORY), candidateInventory = JSON.parse(candidateInventoryBytes);
  assert.equal(sha(candidateInventoryBytes), repairs.candidateInventorySha256, "Candidate inventory pin/hash mismatch");
  assert.deepEqual(Object.keys(candidateInventory), Object.keys(originalInventory), "Runtime inventory path list/order changed");
  assert(Object.values(originalInventory).every(digest), "Invalid baseline inventory digest");
  assert(Object.values(candidateInventory).every(digest), "Invalid candidate inventory digest");
  const baselineFiles = filesIn(baselineRoot), candidateFiles = filesIn(candidateRoot);
  const baselineFileSet = new Set(baselineFiles);
  assert(Object.keys(originalInventory).every(file => baselineFileSet.has(file)), "Frozen inventory references a missing baseline path");
  assert.deepEqual(candidateFiles, baselineFiles, "Runtime file path set changed (addition/removal)");
  const stages = new Map(frozen.families.flatMap(f => f.stages.map(s => [s.file, { id: f.id, ...s }])));
  const changes = new Map();
  for (const change of repairs.changes) {
    assert(change && typeof change.id === "string" && /^[A-Za-z0-9_]+$/.test(change.id) && /^[a-g]$/.test(change.stage), "Invalid repair identity/stage");
    assert.equal(change.path, "assets/portraits/" + change.id + change.stage + ".webp", "Repair path does not match identity/stage");
    assert(!changes.has(change.path), "Duplicate repair path: " + change.path);
    const stage = stages.get(change.path);
    assert(stage && stage.id === change.id && stage.suffix === change.stage, "Repair is not a frozen portrait stage: " + change.path);
    assert.equal(change.ageBand, stage.ageBand, "Repair age mapping differs from frozen source: " + change.path);
    assert.equal(change.originalSha256, stage.sha256, "Repair original digest differs from frozen stage: " + change.path);
    assert(digest(change.candidateSha256) && change.candidateSha256 !== change.originalSha256, "Repair candidate must have a distinct valid digest: " + change.path);
    assert.equal(originalInventory[change.path], change.originalSha256, "Repair original does not match baseline inventory: " + change.path);
    assert.equal(candidateInventory[change.path], change.candidateSha256, "Candidate inventory repair digest mismatch: " + change.path);
    changes.set(change.path, change);
  }
  let expectedInventoryText = originalInventoryBytes.toString("utf8");
  for (const [file, change] of changes) expectedInventoryText = replaceInventoryDigest(expectedInventoryText, file, change.originalSha256, change.candidateSha256);
  assert(candidateInventoryBytes.equals(Buffer.from(expectedInventoryText)), "Inventory changed beyond the listed portrait digests");
  const baselineLauncher = read(baselineRoot, LAUNCHER), candidateLauncher = read(candidateRoot, LAUNCHER);
  const baselineLauncherText = baselineLauncher.toString("utf8"), candidateLauncherText = candidateLauncher.toString("utf8");
  const oldPin = currentPin(baselineLauncherText), newPin = currentPin(candidateLauncherText);
  assert.equal(oldPin[1], frozen.inventorySha256, "Baseline launcher current pin mismatch");
  assert.equal(newPin[1], repairs.candidateInventorySha256, "Candidate launcher current pin mismatch");
  const expectedLauncher = baselineLauncherText.replace(oldPin[0], oldPin[0].replace(oldPin[1], repairs.candidateInventorySha256));
  assert(candidateLauncher.equals(Buffer.from(expectedLauncher)), "Unauthorized launcher code or historical pin drift");

  const changedFiles = [];
  for (const file of baselineFiles) {
    const baselineBytes = read(baselineRoot, file), candidateBytes = read(candidateRoot, file);
    if (own(originalInventory, file)) {
      assert.equal(sha(baselineBytes), originalInventory[file], "Baseline payload differs from frozen inventory: " + file);
      assert.equal(sha(candidateBytes), candidateInventory[file], "Candidate payload differs from inventory: " + file);
    }
    if (!candidateBytes.equals(baselineBytes)) {
      assert(changes.has(file) || file === INVENTORY || file === LAUNCHER, "Unlisted runtime payload/code drift: " + file);
      changedFiles.push(file);
    }
  }
  assert.deepEqual(changedFiles.sort(), [...changes.keys(), INVENTORY, LAUNCHER].sort(), "Changed file set does not exactly match the repair manifest plus inventory/pin");

  const artifacts = [];
  for (const [file, change] of changes) {
    const name = path.posix.basename(file), original = read(baselineRoot, file), active = read(candidateRoot, file);
    const archivePath = DOCS + "/originals/" + name, candidatePath = DOCS + "/candidates/" + name;
    const archive = read(sourceRoot, archivePath), candidate = read(sourceRoot, candidatePath);
    assert(archive.equals(original), "Original archive differs from immutable baseline: " + file);
    assert(candidate.equals(active), "Candidate artifact differs from active runtime: " + file);
    assert.equal(sha(archive), change.originalSha256, "Original archive digest mismatch: " + file);
    assert.equal(sha(candidate), change.candidateSha256, "Candidate WebP digest mismatch: " + file);
    assert(Number.isSafeInteger(change.candidateBytes) && change.candidateBytes > 0, "Missing candidate byte count: " + file);
    assert.equal(candidate.length, change.candidateBytes, "Candidate WebP byte count mismatch: " + file);
    assert.deepEqual(imageDimensions(original, "webp"), change.originalDimensions, "Original dimensions mismatch: " + file);
    assert.deepEqual(imageDimensions(archive, "webp"), change.originalDimensions, "Archived original dimensions mismatch: " + file);
    assert.deepEqual(imageDimensions(candidate, "webp"), change.candidateDimensions, "Candidate WebP dimensions mismatch: " + file);
    assert(typeof change.sourcePng === "string" && /^[A-Za-z0-9_-]+\.png$/.test(change.sourcePng), "Source PNG must be a plain PNG filename");
    assert(digest(change.sourcePngSha256), "Missing source PNG digest: " + file);
    const png = read(pngRoot, change.sourcePng);
    assert.equal(sha(png), change.sourcePngSha256, "Source PNG digest mismatch: " + file);
    const pngDimensions = imageDimensions(png, "png");
    assert.deepEqual(pngDimensions, change.candidateDimensions, "Source PNG/WebP dimension mismatch: " + file);
    if (change.sourcePngBytes !== undefined) assert.equal(png.length, change.sourcePngBytes, "Source PNG byte count mismatch: " + file);
    assert(Array.isArray(change.references) && change.references.length, "Missing source references: " + file);
    for (const reference of change.references) {
      safeRelative(reference.path);
      assert(stages.has(reference.path) && !changes.has(reference.path), "Reference must be an unchanged frozen portrait: " + reference.path);
      assert.equal(reference.sha256, originalInventory[reference.path], "Reference digest differs from baseline: " + reference.path);
      assert.equal(sha(read(candidateRoot, reference.path)), reference.sha256, "Reference bytes changed: " + reference.path);
    }
    artifacts.push({ file, originalSha256: sha(archive), candidateSha256: sha(candidate), sourcePng: change.sourcePng, sourcePngSha256: sha(png), originalDimensions: change.originalDimensions, candidateDimensions: pngDimensions, candidateBytes: candidate.length });
  }
  return {
    schema: "republic.portrait-candidate-preservation/1", status: "passed", baselineAnchorsVerified: false,
    baseCommit: frozen.sourceCommit, baselineInventorySha256: frozen.inventorySha256,
    candidateInventorySha256: repairs.candidateInventorySha256, repairManifestSha256: sha(repairBytes),
    runtimeInventoryPathsPreserved: Object.keys(originalInventory).length, completeRuntimeFilePathsPreserved: baselineFiles.length,
    portraitPayloadsChanged: changes.size, otherInventoryPayloadsByteIdentical: Object.keys(originalInventory).length - changes.size,
    changedFiles, launcherChange: "Only the current INVENTORY_SHA value; every other launcher byte, including historical pins, is unchanged.",
    catalogsAllocationsChronologyAndGameplay: "All unlisted runtime files are byte-identical to the frozen baseline.",
    artifacts, artisticApproval: false, gameplayApproval: false, productionApproval: false,
    limits: ["Image header dimensions and exact artifact hashes are checked; browser image decoding and independent visual review remain separate.", "Manifest inclusion is an allowlist, not an artistic or production approval."]
  };
}

function verifyCandidate({ sourceRoot, baselineRoot, pngRoot }) {
  assert(sourceRoot && baselineRoot, "Both sourceRoot and baselineRoot are required");
  sourceRoot = fs.realpathSync(path.resolve(sourceRoot));
  baselineRoot = fs.realpathSync(path.resolve(baselineRoot));
  pngRoot = fs.realpathSync(path.resolve(pngRoot || path.join(sourceRoot, DOCS, "source-pngs")));
  assert.equal(sha(read(baselineRoot, INVENTORY)), INVENTORY_SHA256, "Not the frozen #574 baseline inventory");
  assert.equal(sha(read(baselineRoot, LAUNCHER)), BASELINE_LAUNCHER_SHA256, "Not the frozen #574 baseline launcher");
  assert.equal(Object.keys(JSON.parse(read(baselineRoot, INVENTORY))).length, 1807, "Frozen runtime inventory must contain 1807 paths");
  assert.equal(filesIn(baselineRoot).length, 1813, "Frozen runtime tree must contain 1813 files including launcher helpers");
  // The existing frozen verifier derives the 230-family, seven-stage mappings.
  const frozen = sourceManifest(baselineRoot);
  assert.equal(frozen.sourceCommit, SOURCE_COMMIT);
  const report = checkPreservation({ sourceRoot, baselineRoot, pngRoot, frozen });
  return { ...report, baselineAnchorsVerified: true, sourceRoot, baselineRoot, pngRoot, checkedAt: new Date().toISOString() };
}

function options(argv) {
  const result = {};
  for (let i = 0; i < argv.length; i++) {
    const key = { "--source-root": "sourceRoot", "--baseline-root": "baselineRoot", "--png-root": "pngRoot", "--receipt": "receipt" }[argv[i]];
    assert(key && argv[i + 1] && !argv[i + 1].startsWith("--") && !own(result, key), "Unknown, duplicate, or missing CLI option: " + argv[i]);
    result[key] = argv[++i];
  }
  assert(result.sourceRoot && result.baselineRoot, "Usage: node verify-candidate.cjs --source-root <candidate repository> --baseline-root <frozen desktop-preview> [--png-root <PNG archive>] [--receipt <JSON file>]");
  return result;
}
if (require.main === module) {
  let args, report;
  try { args = options(process.argv.slice(2)); report = verifyCandidate(args); }
  catch (error) { report = { schema: "republic.portrait-candidate-preservation/1", status: "failed", error: error.message, checkedAt: new Date().toISOString() }; process.exitCode = 1; }
  if (args?.receipt) { const output = path.resolve(args.receipt); fs.mkdirSync(path.dirname(output), { recursive: true }); fs.writeFileSync(output, JSON.stringify(report, null, 2) + "\n"); }
  console.log(JSON.stringify(report, null, 2));
}
module.exports = { verifyCandidate, _test: { checkPreservation, imageDimensions, sha } };
