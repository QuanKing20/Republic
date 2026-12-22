"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { sourceManifest } = require("./package.cjs");

const CRITERIA = ["identity", "ageProgression", "anatomy", "framing", "styleAndLighting", "background", "desktopReadability"];
const VERDICTS = new Set(["accept", "advisory", "hold", "reject", "unreviewed"]);
const CRITERION_VALUES = new Set(["pass", "advisory", "hold", "unreviewed"]);
const VIEW_NAMES = ["contact", "native", "game"];
const VIEW_STATUSES = new Set(["accepted", "held", "rejected", "unreviewed"]);
const dimensions = value => value && Number.isFinite(value.width) && value.width > 0 && Number.isFinite(value.height) && value.height > 0;
function verifyManifest(manifest, expected) {
  assert.equal(manifest.schema, "republic.portrait-refinement/1", "Unsupported manifest schema");
  assert.equal(manifest.sourceCommit, expected.sourceCommit, "Stale source commit");
  assert.equal(manifest.inventorySha256, expected.inventorySha256, "Stale inventory hash");
  assert.deepEqual(manifest.sourceBindings, expected.sourceBindings, "Stale catalog or chronology source hash");
  assert.deepEqual(manifest.ageBands, expected.ageBands, "Age-band mismatch");
  assert.equal(manifest.artisticStatus, "unreviewed", "Generated manifest cannot grant artistic approval");
  assert(Array.isArray(manifest.families), "Missing families");
  assert.equal(manifest.families.length, expected.families.length, "Missing or extra family");
  assert.equal(new Set(manifest.families.map(f => f.id)).size, expected.families.length, "Duplicate family");
  const known = new Map(expected.families.map(f => [f.id, f]));
  const seenFiles = new Set();
  for (const family of manifest.families) {
    const reference = known.get(family.id);
    assert(reference, "Unknown family: " + family.id);
    assert.equal(family.order, reference.order, "Suffix-order mismatch: " + family.id);
    assert.equal(family.artisticStatus, "unreviewed", "Manifest family cannot grant approval: " + family.id);
    assert(Array.isArray(family.stages), "Missing stages: " + family.id);
    assert.equal(family.stages.length, 7, "Missing or extra stage: " + family.id);
    for (let i = 0; i < 7; i++) {
      const stage = family.stages[i], original = reference.stages[i];
      for (const key of ["bandIndex", "ageBand", "suffix", "file", "sha256"]) {
        assert.equal(stage[key], original[key], "Stage/source mismatch for " + family.id + " at " + i + ": " + key);
      }
      assert.equal(stage.artisticStatus, "unreviewed", "Manifest stage cannot grant approval: " + stage.file);
      assert(!seenFiles.has(stage.file), "Duplicate stage path: " + stage.file);
      seenFiles.add(stage.file);
    }
  }
  return { families: manifest.families.length, stages: seenFiles.size, sourceCommit: manifest.sourceCommit, artisticStatus: "unreviewed" };
}

function emptyReviews(manifest) {
  return { schema: "republic.portrait-artistic-reviews/1", sourceCommit: manifest.sourceCommit, inventorySha256: manifest.inventorySha256, reviews: [], familyReviews: [] };
}

function checkViews(record, label) {
  assert(record.views && typeof record.views === "object", "Missing contact/native/game view records: " + label);
  for (const name of VIEW_NAMES) {
    const view = record.views[name];
    assert(view && VIEW_STATUSES.has(view.status), "Missing/invalid " + name + " view: " + label);
    assert(Array.isArray(view.evidence), "Missing " + name + " evidence array: " + label);
    if (view.status !== "unreviewed") assert(view.evidence.length && view.evidence.every(e => typeof e === "string" && e.trim()), "Missing " + name + " visual evidence: " + label);
    if (name === "native" && view.status === "accepted") assert(dimensions(view.sourceDimensions), "Native review needs source dimensions: " + label);
    if (name === "game" && view.status === "accepted") {
      assert(typeof view.route === "string" && view.route.trim(), "Game review needs actual route/view: " + label);
      assert(dimensions(view.viewport) || dimensions(view.renderedDimensions), "Game review needs viewport or rendered dimensions: " + label);
      assert.equal(view.runtimeAssetPath, record.file, "Game review asset mismatch: " + label);
    }
  }
}
function checkRecord(record, label, requireViews = true) {
  assert(VERDICTS.has(record.verdict), "Unknown artistic verdict: " + label);
  if (requireViews && (record.verdict !== "unreviewed" || record.views)) checkViews(record, label);
  if (record.verdict === "unreviewed") return;
  assert(typeof record.reviewer === "string" && record.reviewer.trim(), "Missing reviewer: " + label);
  assert(typeof record.reviewedAt === "string" && /^\d{4}-\d\d-\d\dT/.test(record.reviewedAt) && Number.isFinite(Date.parse(record.reviewedAt)), "Missing review timestamp: " + label);
  assert(Array.isArray(record.evidence) && record.evidence.length && record.evidence.every(e => typeof e === "string" && e.trim()), "Missing visual evidence: " + label);
  assert(typeof record.notes === "string" && record.notes.trim(), "Missing review notes: " + label);
  assert(record.criteria && typeof record.criteria === "object", "Missing criteria: " + label);
  for (const criterion of CRITERIA) assert(CRITERION_VALUES.has(record.criteria[criterion]), "Missing/invalid criterion " + criterion + ": " + label);
}

function recordVerdict(record, requireViews = true) {
  if (!record) return "unreviewed";
  // Hard holds always win. Optional numeric scores and claimed averages have no authority.
  if (record.verdict === "hold" || record.verdict === "reject" || CRITERIA.some(k => record.criteria?.[k] === "hold") || (requireViews && VIEW_NAMES.some(k => ["held", "rejected"].includes(record.views?.[k]?.status)))) return "held";
  if (record.verdict === "unreviewed") return "unreviewed";
  if (requireViews && VIEW_NAMES.some(k => record.views?.[k]?.status !== "accepted")) return "unreviewed";
  if (CRITERIA.some(k => record.criteria[k] === "unreviewed")) return "unreviewed";
  return record.verdict === "advisory" || CRITERIA.some(k => record.criteria[k] === "advisory") ? "advisory" : "accepted";
}

function evaluateReviews(manifest, reviews) {
  assert.equal(reviews.schema, "republic.portrait-artistic-reviews/1", "Unsupported review schema");
  assert.equal(reviews.sourceCommit, manifest.sourceCommit, "Stale review source commit");
  assert.equal(reviews.inventorySha256, manifest.inventorySha256, "Stale review inventory hash");
  assert(Array.isArray(reviews.reviews) && Array.isArray(reviews.familyReviews), "Missing review arrays");
  const known = new Map(manifest.families.map(f => [f.id, f]));
  const files = new Map(manifest.families.flatMap(f => f.stages.map(s => [s.file, { family: f, stage: s }])));
  const stageRecords = new Map(), familyRecords = new Map();
  for (const record of reviews.reviews) {
    const entry = files.get(record.file);
    assert(entry, "Review references unknown stage: " + record.file);
    assert(!stageRecords.has(record.file), "Duplicate stage review: " + record.file);
    assert.equal(record.id, entry.family.id, "Review family mismatch");
    assert.equal(record.sha256, entry.stage.sha256, "Stale image hash: " + record.file);
    for (const key of ["ageBand", "bandIndex", "suffix"]) assert.equal(record[key], entry.stage[key], "Review chronology mismatch: " + record.file);
    checkRecord(record, record.file);
    stageRecords.set(record.file, record);
  }
  for (const record of reviews.familyReviews) {
    const family = known.get(record.id);
    assert(family, "Review references unknown family: " + record.id);
    assert(!familyRecords.has(record.id), "Duplicate family review: " + record.id);
    assert.equal(record.order, family.order, "Family review chronology mismatch: " + record.id);
    assert.deepEqual(record.stageSha256, family.stages.map(s => s.sha256), "Stale seven-stage family hashes: " + record.id);
    // A family sequence approval depends on every stage's three view approvals below.
    checkRecord(record, record.id, false);
    familyRecords.set(record.id, record);
  }
  const rows = manifest.families.map(family => {
    const stages = family.stages.map(stage => {
      const record = stageRecords.get(stage.file);
      return { file: stage.file, sha256: stage.sha256, verdict: recordVerdict(record), views: Object.fromEntries(VIEW_NAMES.map(name => [name, record?.views?.[name]?.status || "unreviewed"])) };
    });
    const familyVerdict = recordVerdict(familyRecords.get(family.id), false);
    const heldStages = stages.filter(s => s.verdict === "held").map(s => s.file);
    let verdict;
    if (heldStages.length || familyVerdict === "held") verdict = "held";
    else if (familyVerdict === "unreviewed" || stages.some(s => s.verdict === "unreviewed")) verdict = "unreviewed";
    else verdict = familyVerdict === "advisory" || stages.some(s => s.verdict === "advisory") ? "advisory" : "accepted";
    return { id: family.id, verdict, heldStages, familyReview: familyVerdict, stages };
  });
  const counts = { accepted: 0, advisory: 0, held: 0, unreviewed: 0 };
  for (const row of rows) counts[row.verdict]++;
  const allStages = rows.flatMap(row => row.stages);
  const coverage = {
    inventoried: allStages.length,
    contactScreened: allStages.filter(s => s.views.contact !== "unreviewed").length,
    nativeReviewed: allStages.filter(s => s.views.native !== "unreviewed").length,
    gameReviewed: allStages.filter(s => s.views.game !== "unreviewed").length,
    accepted: allStages.filter(s => ["accepted", "advisory"].includes(s.verdict)).length,
    held: allStages.filter(s => s.verdict === "held").length
  };
  return {
    sourceCommit: manifest.sourceCommit,
    inventorySha256: manifest.inventorySha256,
    technicalStatus: manifest.technicalStatus,
    artistic: { counts, coverage, complete: counts.held === 0 && counts.unreviewed === 0, families: rows },
    integrationStatus: "Not granted by this audit; runtime, saves, browser tests, independent review and merge gates remain separate."
  };
}

if (require.main === module) {
  const [rootArg, manifestArg, reviewsArg, ...flags] = process.argv.slice(2);
  assert(rootArg && manifestArg, "Usage: node verify.cjs <desktop-root> <manifest.json> [reviews.json] [--require-approved]");
  const manifest = JSON.parse(fs.readFileSync(path.resolve(manifestArg), "utf8"));
  const verified = verifyManifest(manifest, sourceManifest(path.resolve(rootArg)));
  const reviews = reviewsArg && !reviewsArg.startsWith("--") ? JSON.parse(fs.readFileSync(path.resolve(reviewsArg), "utf8")) : emptyReviews(manifest);
  const report = evaluateReviews(manifest, reviews);
  console.log(JSON.stringify({ ...verified, technicalStatus: report.technicalStatus, artisticCounts: report.artistic.counts, viewCoverage: report.artistic.coverage, artisticComplete: report.artistic.complete, integrationStatus: report.integrationStatus }, null, 2));
  if ((reviewsArg === "--require-approved" || flags.includes("--require-approved")) && !report.artistic.complete) process.exitCode = 2;
}
module.exports = { CRITERIA, VIEW_NAMES, verifyManifest, emptyReviews, evaluateReviews };
