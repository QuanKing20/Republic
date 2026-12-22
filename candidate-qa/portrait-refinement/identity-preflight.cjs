"use strict";
// Read-only portrait integration preflight. This does not replace historical,
// full-runtime, artistic, save-compatibility, or actual-game acceptance gates.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const crypto = require("node:crypto");

const INVENTORY = "tools/runtime-profile/inventory.json";
const SOURCES = ["assets/portraits/index.js", "src/chamber-ch57-catalog.js", "src/ch102-art-catalog.js", "assets/portraits/overlay-catalog.js", "src/pface.js"];
const IDENTITY_FIELDS = ["g", "sk", "hc", "fh", "gl"];
const BANDS = ["18–24", "25–34", "35–44", "45–54", "55–64", "65–74", "75+"];
const sha = bytes => crypto.createHash("sha256").update(bytes).digest("hex");
const digest = value => typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
const own = (object, key) => Object.prototype.hasOwnProperty.call(object, key);

function explicitRoot(value, label) {
  assert(typeof value === "string" && value.trim(), label + " runtime root must be explicit");
  const root = path.resolve(value);
  assert(!fs.lstatSync(root).isSymbolicLink(), label + " root cannot be a symlink");
  assert(fs.statSync(root).isDirectory(), label + " root is not a directory");
  return fs.realpathSync(root);
}
function read(root, relative) {
  assert(typeof relative === "string" && relative && !relative.includes("\\") && !relative.includes("\0") && !path.isAbsolute(relative), "Unsafe source path");
  assert(relative.split("/").every(p => p && p !== "." && p !== ".."), "Unsafe source path: " + relative);
  let target = root;
  for (const part of relative.split("/")) {
    target = path.join(target, part);
    assert(!fs.lstatSync(target).isSymbolicLink(), "Symlink source rejected: " + relative);
  }
  assert(fs.statSync(target).isFile(), "Not a regular source file: " + relative);
  return fs.readFileSync(target);
}

function runtimeSnapshot(runtimeRoot, label = "Runtime") {
  const root = explicitRoot(runtimeRoot, label);
  const inventoryBytes = read(root, INVENTORY), inventory = JSON.parse(inventoryBytes);
  assert(inventory && typeof inventory === "object" && !Array.isArray(inventory), label + " inventory must be a path/hash object");
  assert(Object.values(inventory).every(digest), label + " inventory contains an invalid SHA-256");

  // Verify every consumed source before executing any of the catalog/pface
  // declarations. Only this inventory's bytes are evaluated, with no host I/O.
  const sourceBytes = new Map(), sourceBindings = {};
  for (const file of SOURCES) {
    assert(own(inventory, file), label + " inventory omits source: " + file);
    const bytes = read(root, file), actual = sha(bytes);
    assert.equal(actual, inventory[file], label + " source inventory hash mismatch: " + file);
    sourceBytes.set(file, bytes);
    sourceBindings[file] = actual;
  }
  const context = vm.createContext(Object.create(null), { codeGeneration: { strings: false, wasm: false } });
  for (const [file, bytes] of sourceBytes) vm.runInContext(bytes.toString("utf8"), context, { filename: file, timeout: 1000 });
  const raw = JSON.parse(vm.runInContext(`JSON.stringify((()=>{
    const groups=[["PLIB",PLIB],["CH57_CATALOG.added",CH57_CATALOG.added],["CH102_ART",CH102_ART],["PF_OVERLAY_CATALOG",PF_OVERLAY_CATALOG]];
    if(groups.some(([,entries])=>!Array.isArray(entries))) throw new Error("Portrait catalog must contain arrays");
    return {
      boundaries:[18,24,25,34,35,44,45,54,55,64,65,74,75].map(a=>pfBandOf(a)),
      families:groups.flatMap(([catalog,entries])=>entries.map(entry=>{
        if(!entry||typeof entry!=="object"||typeof entry.i!=="string") throw new Error("Invalid portrait catalog entry");
        return {catalog,entry,order:pfStages(entry),explicit:pfChronology.has(entry.i),selected:[18,24,25,34,35,44,45,54,55,64,65,74,75].map(a=>pfBand(a,entry))};
      }))
    };
  })())`, context, { filename: "identity-preflight-extract", timeout: 1000 }));
  assert.deepEqual(raw.boundaries, [0,0,1,1,2,2,3,3,4,4,5,5,6], label + " age-band boundaries changed");

  const families = new Map();
  for (const family of raw.families) {
    const entry = family.entry, id = entry.i;
    assert(/^[A-Za-z][A-Za-z0-9_-]*$/.test(id), label + " unsafe portrait ID: " + id);
    assert(!families.has(id), label + " duplicate portrait ID: " + id);
    const metadata = {};
    for (const field of IDENTITY_FIELDS) {
      assert(own(entry, field), label + " missing identity metadata " + field + ": " + id);
      if (field === "sk") {
        assert(Array.isArray(entry.sk) && entry.sk.length && entry.sk.every(x => Number.isSafeInteger(x) && x >= 0) && new Set(entry.sk).size === entry.sk.length, label + " invalid sk metadata: " + id);
        metadata.sk = entry.sk.slice();
      } else {
        assert(Number.isSafeInteger(entry[field]) && entry[field] >= 0, label + " invalid " + field + " metadata: " + id);
        metadata[field] = entry[field];
      }
    }
    assert(family.explicit, label + " missing explicit chronology: " + id);
    assert(typeof family.order === "string" && /^[a-g]{7}$/.test(family.order) && new Set(family.order).size === 7, label + " invalid seven-stage chronology: " + id);
    assert.deepEqual(family.selected, [0,0,1,1,2,2,3,3,4,4,5,5,6].map(bandIndex => family.order[bandIndex]), label + " runtime stage selection disagrees with chronology: " + id);
    const stages = [...family.order].map((suffix, bandIndex) => {
      const file = "assets/portraits/" + id + suffix + ".webp";
      assert(own(inventory, file), label + " inventory omits portrait stage: " + file);
      const actual = sha(read(root, file));
      assert.equal(actual, inventory[file], label + " stage inventory hash mismatch: " + file);
      return { id, suffix, file, bandIndex, ageBand: BANDS[bandIndex], sha256: actual };
    });
    families.set(id, { id, catalog: family.catalog, metadata, order: family.order, stages });
  }
  return { root, inventorySha256: sha(inventoryBytes), sourceBindings, families };
}

function approvedChanges(repairsPath, baseline, candidate) {
  if (repairsPath === undefined) return { changes: new Map(), receipt: null };
  assert(typeof repairsPath === "string" && repairsPath.trim(), "Repairs path must be explicit");
  const absolute = path.resolve(repairsPath);
  assert(!fs.lstatSync(absolute).isSymbolicLink() && fs.statSync(absolute).isFile(), "Repairs must be a regular non-symlink file");
  const bytes = fs.readFileSync(absolute), repairs = JSON.parse(bytes);
  assert.equal(repairs.schema, "republic.portrait-refinement-candidates/1", "Unsupported repairs schema");
  assert(digest(repairs.originalInventorySha256) && digest(repairs.candidateInventorySha256), "Repairs must bind both inventory hashes");
  assert.equal(repairs.originalInventorySha256, baseline.inventorySha256, "Stale repairs baseline inventory hash");
  assert.equal(repairs.candidateInventorySha256, candidate.inventorySha256, "Stale repairs candidate inventory hash");
  assert(Array.isArray(repairs.changes), "Repairs changes must be an array");
  const changes = new Map();
  for (const change of repairs.changes) {
    assert(change && typeof change.id === "string" && /^[a-g]$/.test(change.stage), "Invalid repair identity/stage");
    const family = baseline.families.get(change.id);
    assert(family, "Repair must target an existing baseline identity: " + change.id);
    const stage = family.stages.find(s => s.suffix === change.stage);
    assert.equal(change.path, stage.file, "Repair path differs from identity/stage: " + change.id);
    assert(!changes.has(change.path), "Duplicate repair path: " + change.path);
    assert.equal(change.ageBand, stage.ageBand, "Repair age band differs from baseline chronology: " + change.path);
    assert(digest(change.originalSha256) && digest(change.candidateSha256), "Invalid repair payload hash: " + change.path);
    assert.notEqual(change.originalSha256, change.candidateSha256, "Stale/no-op repair must have distinct original and candidate hashes: " + change.path);
    assert.equal(change.originalSha256, stage.sha256, "Stale repair original hash: " + change.path);
    const next = candidate.families.get(change.id).stages.find(s => s.suffix === change.stage);
    assert.equal(change.candidateSha256, next.sha256, "Stale repair candidate hash: " + change.path);
    changes.set(change.path, { id: change.id, stage: change.stage, path: change.path, ageBand: stage.ageBand, originalSha256: stage.sha256, candidateSha256: next.sha256 });
  }
  return { changes, receipt: { path: absolute, sha256: sha(bytes), originalInventorySha256: baseline.inventorySha256, candidateInventorySha256: candidate.inventorySha256 } };
}

function identityPreflight({ baselineRoot, candidateRoot, repairsPath } = {}) {
  const baseline = runtimeSnapshot(baselineRoot, "Baseline");
  const candidate = runtimeSnapshot(candidateRoot, "Candidate");
  assert.notEqual(baseline.root, candidate.root, "Baseline and candidate must be distinct runtime trees");
  for (const [id, old] of baseline.families) {
    const next = candidate.families.get(id);
    assert(next, "Removed existing portrait ID: " + id);
    for (const field of IDENTITY_FIELDS) assert.deepEqual(next.metadata[field], old.metadata[field], "Identity metadata changed for " + id + ": " + field);
    assert.equal(next.order, old.order, "Chronology changed for existing portrait ID: " + id);
  }
  // Art allowlists are considered only after identity and chronology pass.
  // They cannot authorize remapping a saved face or relabeling its ages.
  const approved = approvedChanges(repairsPath, baseline, candidate);
  const used = new Set(), changedStages = [];
  let preservedStages = 0;
  for (const [id, old] of baseline.families) {
    const nextStages = new Map(candidate.families.get(id).stages.map(s => [s.file, s]));
    for (const before of old.stages) {
      const after = nextStages.get(before.file);
      if (before.sha256 === after.sha256) { preservedStages++; continue; }
      assert(approved.changes.has(before.file), "Unapproved portrait payload change: " + before.file);
      used.add(before.file);
      changedStages.push(approved.changes.get(before.file));
    }
  }
  for (const file of approved.changes.keys()) assert(used.has(file), "Stale/unused repair approval: " + file);
  const additions = [...candidate.families.values()].filter(f => !baseline.families.has(f.id));
  const summary = snapshot => ({ root: snapshot.root, inventorySha256: snapshot.inventorySha256, sourceBindings: snapshot.sourceBindings, families: snapshot.families.size, stages: [...snapshot.families.values()].reduce((n, f) => n + f.stages.length, 0) });
  return {
    schema: "republic.portrait-identity-preflight/1", ok: true, readOnly: true,
    scope: "Consumed portrait catalogs, chronology, age boundaries and stage bytes only; not full runtime qualification",
    baseline: summary(baseline), candidate: summary(candidate),
    existingIdentitiesPreserved: baseline.families.size, unchangedExistingStages: preservedStages,
    approvedStageRepairs: changedStages, addedFamilies: additions.map(f => ({ id: f.id, metadata: f.metadata, chronology: f.order, stages: f.stages })),
    repairs: approved.receipt, artisticApproval: false, gameplayApproval: false, productionApproval: false
  };
}

const USAGE = "Usage: node identity-preflight.cjs <baseline-desktop-root> <candidate-desktop-root> [--repairs <explicit-repairs.json>]";
if (require.main === module) {
  try {
    const args = process.argv.slice(2);
    if (args.length === 1 && args[0] === "--help") process.stdout.write(USAGE + "\n");
    else {
      assert(args.length === 2 || (args.length === 4 && args[2] === "--repairs"), USAGE);
      assert(!args[0].startsWith("--") && !args[1].startsWith("--"), USAGE);
      const result = identityPreflight({ baselineRoot: args[0], candidateRoot: args[1], ...(args.length === 4 ? { repairsPath: args[3] } : {}) });
      process.stdout.write(JSON.stringify(result, null, 2) + "\n");
    }
  } catch (error) {
    process.stderr.write(JSON.stringify({ schema: "republic.portrait-identity-preflight/1", ok: false, readOnly: true, error: error.message }) + "\n");
    process.exitCode = 1;
  }
}
module.exports = { identityPreflight, runtimeSnapshot, SOURCES, BANDS, IDENTITY_FIELDS };
