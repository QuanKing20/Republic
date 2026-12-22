"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { sourceManifest } = require("./package.cjs");
const { CRITERIA, verifyManifest, emptyReviews, evaluateReviews } = require("./verify.cjs");
const { reviewTemplate } = require("./init-reviews.cjs");
// A repair branch may intentionally have changed active images. Tests must still
// use the immutable #574 fixture; selecting its directory does not relax hashes.
const sourceRoot = process.env.PORTRAIT_AUDIT_SOURCE_ROOT || path.resolve(__dirname, "../../desktop-preview");
const source = sourceManifest(path.resolve(sourceRoot));
const clone = value => JSON.parse(JSON.stringify(value));
function reviewedFamily() {
  const reviews = emptyReviews(source), family = source.families[0];
  const common = { verdict: "accept", reviewer: "Regression fixture reviewer", reviewedAt: "2026-12-22T12:00:00Z", evidence: ["test-fixture-only; not an actual artistic approval"], notes: "Synthetic review record used only to exercise audit rejection and aggregation.", criteria: Object.fromEntries(CRITERIA.map(k => [k, "pass"])) };
  reviews.reviews = family.stages.map(stage => ({ id: family.id, ...clone(stage), ...clone(common), views: {
    contact: { status: "accepted", evidence: ["synthetic-contact-fixture"] },
    native: { status: "accepted", evidence: ["synthetic-native-fixture"], sourceDimensions: { width: 640, height: 800 } },
    game: { status: "accepted", evidence: ["synthetic-game-fixture"], route: "People roster and dossier fixture", viewport: { width: 1440, height: 900 }, renderedDimensions: { width: 80, height: 100 }, browserZoom: 1, devicePixelRatio: 1, runtimeAssetPath: stage.file }
  } }));
  reviews.familyReviews = [{ id: family.id, order: family.order, stageSha256: family.stages.map(s => s.sha256), ...clone(common) }];
  return reviews;
}

test("source-derived frozen manifest covers all 230 identities and 1610 unique chronological paths", () => {
  assert.deepEqual(verifyManifest(source, source), { families: 230, stages: 1610, sourceCommit: source.sourceCommit, artisticStatus: "unreviewed" });
  assert.equal(source.families[0].order, "fagbcde");
  assert.equal(source.families[0].stages[0].suffix, "f");
});
test("a missing stage cannot disappear from review coverage", () => {
  const candidate = clone(source); candidate.families[0].stages.pop();
  assert.throws(() => verifyManifest(candidate, source), /Missing or extra stage/);
});
test("alphabetic filename order cannot substitute for actual age order", () => {
  const candidate = clone(source); candidate.families[0].order = "abcdefg";
  assert.throws(() => verifyManifest(candidate, source), /Suffix-order mismatch/);
});
test("relabeling a real image with a different age band is rejected", () => {
  const candidate = clone(source); candidate.families[0].stages[0].ageBand = "75+";
  assert.throws(() => verifyManifest(candidate, source), /Stage\/source mismatch/);
});
test("approval for different bytes is stale even when identity and filename match", () => {
  const reviews = reviewedFamily(); reviews.reviews[0].sha256 = "0".repeat(64);
  assert.throws(() => evaluateReviews(source, reviews), /Stale image hash/);
});
test("a review tied to an older source commit is rejected", () => {
  const reviews = reviewedFamily(); reviews.sourceCommit = "f".repeat(40);
  assert.throws(() => evaluateReviews(source, reviews), /Stale review source commit/);
});
test("a seven-stage review cannot survive a changed sibling hash", () => {
  const reviews = reviewedFamily(); reviews.familyReviews[0].stageSha256[6] = "1".repeat(64);
  assert.throws(() => evaluateReviews(source, reviews), /Stale seven-stage family hashes/);
});
test("one held stage blocks the complete family despite perfect numeric scores or claimed family acceptance", () => {
  const reviews = reviewedFamily(); reviews.reviews[3].verdict = "hold";
  for (const record of [...reviews.reviews, ...reviews.familyReviews]) { record.score = 100; record.average = 100; }
  const report = evaluateReviews(source, reviews), first = report.artistic.families[0];
  assert.equal(first.verdict, "held"); assert.equal(first.heldStages.length, 1);
  assert.equal(report.artistic.counts.accepted, 0); assert.equal(report.artistic.complete, false);
});
test("a held criterion blocks acceptance even if the verdict field says accept", () => {
  const reviews = reviewedFamily(); reviews.reviews[0].criteria.identity = "hold";
  assert.equal(evaluateReviews(source, reviews).artistic.families[0].verdict, "held");
});
test("an unreviewed verdict cannot hide an explicitly held criterion", () => {
  const reviews = reviewedFamily(); reviews.reviews[0].verdict = "unreviewed";
  reviews.reviews[0].criteria.anatomy = "hold";
  assert.equal(evaluateReviews(source, reviews).artistic.families[0].verdict, "held");
});
test("seven accepted stage reviews still require a complete-family sequence review", () => {
  const reviews = reviewedFamily(); reviews.familyReviews = [];
  assert.equal(evaluateReviews(source, reviews).artistic.families[0].verdict, "unreviewed");
});
test("technical verification never grants artistic approval", () => {
  const candidate = clone(source); candidate.technicalStatus = "all bytes verified; browser decode passed";
  const report = evaluateReviews(candidate, emptyReviews(candidate));
  assert.equal(report.artistic.counts.unreviewed, 230); assert.equal(report.artistic.counts.accepted, 0);
});
test("complete correctly bound family review accepts only that reviewed family", () => {
  const report = evaluateReviews(source, reviewedFamily());
  assert.equal(report.artistic.counts.accepted, 1); assert.equal(report.artistic.counts.unreviewed, 229);
  assert.equal(report.artistic.complete, false);
});
test("unreviewed criteria cannot be hidden inside an accepted record", () => {
  const reviews = reviewedFamily(); reviews.reviews[0].criteria.desktopReadability = "unreviewed";
  assert.equal(evaluateReviews(source, reviews).artistic.families[0].verdict, "unreviewed");
});
test("duplicate review rows cannot inflate accepted stage counts", () => {
  const reviews = reviewedFamily(); reviews.reviews.push(clone(reviews.reviews[0]));
  assert.throws(() => evaluateReviews(source, reviews), /Duplicate stage review/);
});
test("a manifest cannot smuggle artistic approval into its generated defaults", () => {
  const candidate = clone(source); candidate.families[0].artisticStatus = "accepted";
  assert.throws(() => verifyManifest(candidate, source), /Manifest family cannot grant approval/);
});
test("complete starter records retain all 1610 stages and 230 family reviews as unreviewed", () => {
  const reviews = reviewTemplate(source);
  assert.equal(reviews.reviews.length, 1610); assert.equal(reviews.familyReviews.length, 230);
  const report = evaluateReviews(source, reviews);
  assert.deepEqual(report.artistic.counts, { accepted: 0, advisory: 0, held: 0, unreviewed: 230 });
});
test("contact-only screening cannot grant final stage or family artistic acceptance", () => {
  const reviews = reviewedFamily();
  for (const record of reviews.reviews) { record.views.native.status = "unreviewed"; record.views.game.status = "unreviewed"; }
  const result = evaluateReviews(source, reviews);
  assert.equal(result.artistic.families[0].verdict, "unreviewed");
  assert.deepEqual(result.artistic.coverage, { inventoried: 1610, contactScreened: 7, nativeReviewed: 0, gameReviewed: 0, accepted: 0, held: 0 });
});
test("missing native or game view records cannot be accepted", () => {
  for (const view of ["native", "game"]) {
    const reviews = reviewedFamily(); delete reviews.reviews[0].views[view];
    assert.throws(() => evaluateReviews(source, reviews), /Missing\/invalid .* view/);
  }
});
test("game review without real viewport or rendered dimensions cannot be accepted", () => {
  const reviews = reviewedFamily(); delete reviews.reviews[0].views.game.viewport; delete reviews.reviews[0].views.game.renderedDimensions;
  assert.throws(() => evaluateReviews(source, reviews), /viewport or rendered dimensions/);
});
test("native plus actual-game evidence grants acceptance only with the contact and sequence reviews", () => {
  const result = evaluateReviews(source, reviewedFamily());
  assert.equal(result.artistic.families[0].verdict, "accepted");
  assert.deepEqual(result.artistic.coverage, { inventoried: 1610, contactScreened: 7, nativeReviewed: 7, gameReviewed: 7, accepted: 7, held: 0 });
});
test("contact-only screening may still hold a suspected defect without implying native/game review", () => {
  const reviews = reviewedFamily(), record = reviews.reviews[0];
  record.views.contact.status = "held"; record.views.native.status = "unreviewed"; record.views.game.status = "unreviewed";
  const result = evaluateReviews(source, reviews);
  assert.equal(result.artistic.families[0].verdict, "held");
  assert.equal(result.artistic.families[0].stages[0].views.native, "unreviewed");
});
