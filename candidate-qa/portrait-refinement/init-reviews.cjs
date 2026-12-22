"use strict";
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { sourceManifest } = require("./package.cjs");
const { CRITERIA, VIEW_NAMES, verifyManifest, emptyReviews } = require("./verify.cjs");
function reviewTemplate(manifest) {
  const out = emptyReviews(manifest);
  const fields = () => ({ verdict: "unreviewed", reviewer: "", reviewedAt: "", evidence: [], notes: "", criteria: Object.fromEntries(CRITERIA.map(k => [k, "unreviewed"])) });
  for (const family of manifest.families) {
    out.familyReviews.push({ id: family.id, order: family.order, stageSha256: family.stages.map(s => s.sha256), ...fields() });
    for (const stage of family.stages) out.reviews.push({ id: family.id, file: stage.file, sha256: stage.sha256, bandIndex: stage.bandIndex, ageBand: stage.ageBand, suffix: stage.suffix, ...fields(), views: Object.fromEntries(VIEW_NAMES.map(name => [name, { status: "unreviewed", evidence: [], ...(name === "native" ? { sourceDimensions: null } : {}), ...(name === "game" ? { route: "", viewport: null, renderedDimensions: null, browserZoom: null, devicePixelRatio: null, runtimeAssetPath: stage.file } : {}) }])) });
  }
  return out;
}
if (require.main === module) {
  const [root, manifestFile, output] = process.argv.slice(2);
  assert(root && manifestFile && output, "Usage: node init-reviews.cjs <desktop-root> <manifest.json> <new-reviews.json>");
  const manifest = JSON.parse(fs.readFileSync(path.resolve(manifestFile), "utf8"));
  verifyManifest(manifest, sourceManifest(path.resolve(root)));
  const reviews = reviewTemplate(manifest);
  fs.writeFileSync(path.resolve(output), JSON.stringify(reviews, null, 2) + "\n", { flag: "wx" });
  console.log(JSON.stringify({ file: path.resolve(output), stageRecords: reviews.reviews.length, familyRecords: reviews.familyReviews.length, artisticStatus: "unreviewed" }));
}
module.exports = { reviewTemplate };
