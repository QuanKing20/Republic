"use strict";
// Held-out discipline, enforced by code instead of by promise.
//  * A split is a manifest: ids, content hashes, label hash and the generator that made it. Sealing records the label hash BEFORE any detector sees the cases.
//  * Development and held-out sets must be disjoint by id, by rendered-content hash and by near-duplicate text.
//  * A held-out set can inform exactly one detector revision. A ledger records every evaluation (set, detector hash); scoring a DIFFERENT detector
//    revision on a set that has already been scored means the set may have shaped the change, so the set is "burned" and the run is refused.
//    Re-scoring the same detector revision (repeatability) is allowed.
const fs = require("node:fs");
const { createHash } = require("node:crypto");
const sha256 = text => createHash("sha256").update(text).digest("hex");
const canonical = value => JSON.stringify(value, (k, v) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(key => [key, v[key]])) : v));

/** cases: [{id, contentSha256, text?, label}], label = whatever the ground truth is (never detector output). */
function seal(cases, { split, generator, generatorSha256, version = 1, createdAt = new Date().toISOString() }) {
  if (!["dev", "heldout"].includes(split)) throw Error("split must be dev or heldout");
  if (!generator || !/^[0-9a-f]{64}$/.test(generatorSha256 || "")) throw Error("A sealed split names its generator and the generator's sha256");
  const ids = cases.map(c => c.id);
  if (new Set(ids).size !== ids.length) throw Error("Duplicate case ids");
  for (const c of cases) if (!/^[0-9a-f]{64}$/.test(c.contentSha256 || "") || c.label === undefined) throw Error("Every case needs contentSha256 and a label: " + c.id);
  const labelsSha256 = sha256(canonical(cases.map(c => [c.id, c.label]).sort((a, b) => (a[0] < b[0] ? -1 : 1))));
  const body = { schema: "republic.eval.split/1", split, generator, generatorSha256, version, createdAt, count: cases.length, ids: ids.slice().sort(),
    contentHashes: cases.map(c => c.contentSha256).sort(), labelsSha256 };
  return { ...body, id: sha256(canonical({ ...body, createdAt: undefined })).slice(0, 16) };
}
/** A manifest must describe exactly these cases; anything else (edited labels, swapped cases) is refused. */
function verifySeal(manifest, cases) {
  const problems = [];
  if (!manifest || manifest.schema !== "republic.eval.split/1") return ["not a split manifest"];
  const again = seal(cases, { split: manifest.split, generator: manifest.generator, generatorSha256: manifest.generatorSha256, version: manifest.version, createdAt: manifest.createdAt });
  if (again.labelsSha256 !== manifest.labelsSha256) problems.push("labels changed since sealing");
  if (JSON.stringify(again.ids) !== JSON.stringify(manifest.ids)) problems.push("case ids changed since sealing");
  if (JSON.stringify(again.contentHashes) !== JSON.stringify(manifest.contentHashes)) problems.push("rendered content changed since sealing");
  if (again.id !== manifest.id) problems.push("manifest id does not match its content");
  return problems;
}
const words = text => new Set(String(text || "").toLowerCase().replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).filter(w => w.length > 3));
const jaccard = (a, b) => { if (!a.size || !b.size) return 0; let i = 0; for (const x of a) if (b.has(x)) i++; return i / (a.size + b.size - i); };
/** Development and held-out must not share ids, rendered content, or near-duplicate text (a re-skinned dev case is still a dev case). */
function assertDisjoint(dev, held, { nearDuplicate = 0.8 } = {}) {
  const problems = [], devIds = new Set(dev.map(c => c.id)), devHash = new Set(dev.map(c => c.contentSha256));
  for (const c of held) {
    if (devIds.has(c.id)) problems.push("shared id " + c.id);
    if (devHash.has(c.contentSha256)) problems.push("identical rendered content " + c.id);
  }
  const devWords = dev.map(c => words(c.text));
  for (const c of held) { const w = words(c.text); if (w.size && devWords.some(d => jaccard(w, d) >= nearDuplicate)) problems.push("near-duplicate text " + c.id); }
  if (problems.length) throw Error("Held-out set is not independent of development data: " + problems.slice(0, 6).join("; "));
  return true;
}
function readLedger(file) { if (!fs.existsSync(file)) return []; return fs.readFileSync(file, "utf8").split("\n").filter(Boolean).map(line => JSON.parse(line)); }
/** Throws when the set is burned for this detector. Returns the ledger entry to append (append only after the run actually scored). */
function admit(ledgerFile, manifest, detectorSha256, { role = "evaluation" } = {}) {
  if (manifest.split !== "heldout") throw Error("Only a held-out split is admitted for evaluation");
  if (!/^[0-9a-f]{64}$/.test(detectorSha256 || "")) throw Error("The detector revision must be identified by sha256");
  const earlier = readLedger(ledgerFile).filter(e => e.setId === manifest.id && e.role === "evaluation");
  const other = earlier.find(e => e.detectorSha256 !== detectorSha256);
  if (other) throw Error("Held-out set " + manifest.id + " was already scored against detector " + other.detectorSha256.slice(0, 12) + "; it may have informed the change to " + detectorSha256.slice(0, 12) + ". Generate a fresh held-out version.");
  return { setId: manifest.id, labelsSha256: manifest.labelsSha256, detectorSha256, role, at: new Date().toISOString() };
}
function record(ledgerFile, entry) { fs.appendFileSync(ledgerFile, JSON.stringify(entry) + "\n"); }
module.exports = { seal, verifySeal, assertDisjoint, admit, record, readLedger, sha256, canonical, jaccard };
