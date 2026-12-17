"use strict";
// CH30 study: build docs/ch30/results.json and docs/ch30/scorecard.json from committed raw measurements.
const fs = require("fs"), path = require("path");
const root = path.resolve(__dirname, "../../.."), raw = f => JSON.parse(fs.readFileSync(path.join(root, "docs/ch30/raw", f), "utf8"));
const pkgV7 = raw("pkg-v7.json"), pkgV8 = raw("pkg-v8.json"), offV7 = raw("offline-v7.json"), offV8 = raw("offline-v8.json");
const testsV7 = raw("tests-v7.json"), testsV8 = raw("tests-v8.json"), panelV7 = raw("panel-v7.json"), panelV8 = raw("panel-v8.json"), hosted = raw("hosted.json");

const BUILD = { V7: 0, V8: 1 };
const W = { G1: 8, G2: 7, G3: 6, S1: 6, R1: 6, R2: 5, D1: 3, D2: 2 };
const definitions = {
  G1: { grade: 2, rationale: "Usable progression: 189/190 (V7) and 190/190 common tests pass, career-progression/gate/coverage/continuity/dual-office/endurance-200 pass, natural panel 30/30 invariants and late paths reach President/U.S. Senate. Required frozen holdout fails on Node 22 (3/4, line 43: 1 of 5 hold one); Node 26 4/4. Grade 3 target requires all frozen gates, so capped at 2." },
  G2: { grade: 3, rationale: "Representative campaign/legislation/executive/personal decisions pass: election-consequence 3, record-term 4, office-decisions 7, e2e-legislation-slice 3, governor-approval-integration 2, courts-jurisdiction-decisions 2; shipped verify.cjs exercises real Carry Keep, Sign/Veto act records, bill analysis, dossiers and options with save purity. Grade 4 multi-quarter counterfactual/independent panel not demonstrated." },
  G3: { grade: 2, rationale: "Distinct trajectories (21/30), zero crashes/errors, no softlock (30/30 reach Q64, invariants 30/30, save roundtrip 30/30); strategic 11/12 vs passive/noisy 9/18 held. Material challenge shortfall: idle holds office 3/6 and chaos 5/6 (CH26 diagnosis: weak approval weight and declared-by-default auto-candidacy); no independent playtest variety for grade 4." },
  S1: { grade: 3, rationale: "All preregistered invariant files pass on both builds: election-integrity 2, seat-integrity 5, bill-integrity 8, sim-lane-fiscal 40, govlimits 8, govterms 3, courts-justice-state 2, courts-justice-lifecycle 5, courts-jurisdiction-decisions 2, justice-baselines 1; holdout world-consistency and panel invariants 30/30 pass. No independent mutation/expanded edge controls for grade 4." },
  R1: { grade: 3, rationale: "All save/recovery files pass: autosave 4, save-gov-integrity 10, release-import 4, import-confirmation 3, nominee-save 7, desktop-security-closure 5; package verify save purity; offline save/load exact at start and after a quarter; legacy legacy-264.json loads and reloads offline; panel Q64 roundtrip 30/30 per build. No repeated cross-host/adversarial recovery holdouts for grade 4." },
  R2: { grade: 2, rationale: "Most required checks green (V7 7/13 workflows success, V8 5/11; package verify exit 0; 29/30 and 34/35 local files exit 0; no crash/broken action/state corruption found), but required exact-head gates are red on both (frozen Node 22 holdout). V7 also has a second hosted failure: source-pin assertion src/lg-paper.css expected 2d27f4c6 actual 9dcf9d89 (Windows CRLF local pass; Linux hosted fail). Grade 3 requires all applicable required checks pass." },
  D1: { grade: 3, rationale: "Fresh single extraction into a clean temp directory; offline Chromium file:// START HERE gallery loaded 43/43 (V7) and 49/49 (V8) images with src (1 empty lightbox placeholder each), 0 HTTP requests, 0 errors; Game save/load exact; shipped verify.cjs exit 0 including packaged controls; legacy import verified offline. Grade 4 independent clean-machine/path edge cases not run." },
  D2: { gradeByBuild: { V7: 2, V8: 3 }, rationaleByBuild: { V7: "ZIP size/SHA-256 match published, 769/769 manifest hashes match, revision exists, shipped verify.cjs exit 0 and rejects corrupt payload. Source pins are not platform-reproducible: hosted Linux exact-head source-integrity assertion fails (src/lg-paper.css expected CRLF hash 2d27f4c6, LF checkout actual 9dcf9d89); Windows local passes only because of CRLF checkout. Material shortfall against grade 3 source pins reproducible.", V8: "ZIP size/SHA-256 match published, 783/783 manifest hashes match, revision exists, shipped verify.cjs exit 0 and rejects corrupt payload, source-integrity accepts LF/CRLF and hosted exact-head source-integrity failure cleared; build patches and generated files match documented build.py. Grade 4 independent rebuild/path controls not run." } },
};
const builds = { V7: { pkg: pkgV7, off: offV7, tests: testsV7, panel: panelV7 }, V8: { pkg: pkgV8, off: offV8, tests: testsV8, panel: panelV8 } };
const evidence = {
  G1: ["raw/tests-v7.json", "raw/tests-v8.json", "raw/panel-v7.json", "raw/panel-v8.json", "logs/holdout-node22-v7.log", "logs/holdout-node22-v8.log"],
  G2: ["raw/tests-v7.json", "raw/tests-v8.json", "logs/verify-v7.log", "logs/verify-v8.log"],
  G3: ["raw/panel-v7.json", "raw/panel-v8.json"],
  S1: ["raw/tests-v7.json", "raw/tests-v8.json", "raw/panel-v7.json", "raw/panel-v8.json"],
  R1: ["raw/tests-v7.json", "raw/tests-v8.json", "raw/offline-v7.json", "raw/offline-v8.json", "raw/panel-v7.json", "raw/panel-v8.json", "logs/verify-v7.log", "logs/verify-v8.log"],
  R2: ["raw/hosted.json", "raw/tests-v7.json", "raw/tests-v8.json", "logs/holdout-node22-v7.log", "logs/holdout-node22-v8.log", "logs/verify-v7.log", "logs/verify-v8.log"],
  D1: ["raw/offline-v7.json", "raw/offline-v8.json", "raw/pkg-v7.json", "raw/pkg-v8.json", "logs/verify-v7.log", "logs/verify-v8.log"],
  D2: ["raw/pkg-v7.json", "raw/pkg-v8.json", "logs/verify-v7.log", "logs/verify-v8.log", "logs/verify-v7-neg.log", "logs/verify-v8-neg.log", "raw/hosted.json"],
};
function scorecardFor(name) {
  const b = builds[name], grades = {}, categories = {};
  let earned = 0, rated = 0;
  for (const id of Object.keys(W)) {
    const d = definitions[id], grade = d.gradeByBuild ? d.gradeByBuild[name] : d.grade;
    const pts = W[id] * grade / 4; earned += pts; rated += W[id];
    grades[id] = { weight: W[id], grade, earned: pts, status: "provisional (author-reported; not independently verified)", rationale: d.rationaleByBuild ? d.rationaleByBuild[name] : d.rationale, evidence: evidence[id] };
  }
  const cats = { Gameplay: { criteria: ["G1", "G2", "G3", "G4"], totalWeight: 25 }, Simulation: { criteria: ["S1", "S2", "S3"], totalWeight: 15 }, ReliabilitySecurity: { criteria: ["R1", "R2", "R3"], totalWeight: 15 }, Distribution: { criteria: ["D1", "D2"], totalWeight: 5 }, Visuals: { criteria: ["V1", "V2", "V3", "V4"], totalWeight: 25 }, UXAccessibility: { criteria: ["U1", "U2"], totalWeight: 10 }, Performance: { criteria: ["P1", "P2"], totalWeight: 5 } };
  for (const [cat, c] of Object.entries(cats)) {
    const ratedCriteria = c.criteria.filter(id => grades[id]), wRated = ratedCriteria.reduce((a, id) => a + W[id], 0), eRated = ratedCriteria.reduce((a, id) => a + grades[id].earned, 0);
    categories[cat] = { totalWeight: c.totalWeight, ratedWeight: wRated, earned: eRated, earnedPossible: wRated ? `${eRated}/${wRated} rated` : undefined, ratingOnRated: wRated ? eRated / wRated : null, complete: ratedCriteria.length === c.criteria.length, unrated: c.criteria.filter(id => !grades[id]) };
  }
  return {
    build: name, release: name === "V7" ? "e1c3474e8ccd2aa9b0cd01934afe8762ad8e9f5b" : "156f6d1efd98c27453448afc173e7e9ff5dcf71f", manifest: b.pkg.manifest.revision,
    zip: { size: b.pkg.zip.size, sha256: b.pkg.zip.sha256, publishedMatch: b.pkg.zip.match },
    grades, totals: { totalWeight: 100, ratedWeight: rated, earned, observedPercentOfRated: rated ? earned / rated * 100 : null, possibleWholeIndexInterval: [earned, earned + 100 - rated], independentlyVerifiedCoverage: 0, ratedCoverage: rated, unratedWeight: 100 - rated },
    categories,
    knownFailures: name === "V7" ? ["Node 22 frozen career-holdout.test.js:43 fails 1 of 5 hold one (local and hosted shard 4/4)", "Hosted shard 3/4 source-pin assertion src/lg-paper.css expected 2d27f4c6 actual 9dcf9d89"] : ["Node 22 frozen career-holdout.test.js:43 fails 1 of 5 hold one (local and hosted shard 1/4)"],
    releaseGate: "BLOCKED / internal review only: frozen holdout red, rubric coverage 43/100 provisional, independent review and owner approval absent",
  };
}
const scV7 = scorecardFor("V7"), scV8 = scorecardFor("V8");
const common = Object.keys(W).filter(id => scV7.grades[id] && scV8.grades[id]);
const delta = { commonRatedCriteria: common, commonRatedWeight: common.reduce((a, id) => a + W[id], 0), gradeDeltas: Object.fromEntries(common.map(id => [id, scV8.grades[id].grade - scV7.grades[id].grade])), earnedDelta: common.reduce((a, id) => a + scV8.grades[id].earned - scV7.grades[id].earned, 0), observedPercentOfRatedDelta: (scV8.totals.earned - scV7.totals.earned) / scV8.totals.ratedWeight * 100 };
const results = {
  schema: "republic-rubric-v1-ch30-technical-baseline", when: new Date().toISOString(), branch: "freebuff/rubric-gameplay-baseline-1217", base: "156f6d1efd98c27453448afc173e7e9ff5dcf71f", rubricVersion: "v1.0", scope: "Technical gameplay/reliability/distribution baseline (G1-G3, S1, R1-R2, D1-D2); visuals/UX/performance are other lanes and U here",
  authorshipConflict: "FB2 authored the CH26 career diagnosis (probe only) and this CH30 bench; FB2 did not author the V7/V8 packages, verify tools or inherited tests. All grades are provisional author-reported evidence, independentlyVerifiedCoverage 0/100.",
  packages: { V7: pkgV7, V8: pkgV8 }, offline: { V7: offV7, V8: offV8 }, tests: { V7: { totals: testsV7.totals, meta: testsV7.meta, failed: testsV7.results.filter(r => r.exit !== 0).map(r => ({ label: r.label, notOk: r.notOk, tail: r.tail })), files: testsV7.results.map(r => ({ label: r.label, node: r.node, tests: r.tests, pass: r.pass, fail: r.fail, skipped: r.skipped, exit: r.exit, ms: r.ms })) }, V8: { totals: testsV8.totals, meta: testsV8.meta, failed: testsV8.results.filter(r => r.exit !== 0).map(r => ({ label: r.label, notOk: r.notOk, tail: r.tail })), files: testsV8.results.map(r => ({ label: r.label, node: r.node, tests: r.tests, pass: r.pass, fail: r.fail, skipped: r.skipped, exit: r.exit, ms: r.ms })) } },
  panel: { V7: panelV7.summary, V8: panelV8.summary },
  hosted: hosted.builds,
  scorecards: { V7: scV7, V8: scV8 }, delta,
};
fs.writeFileSync(path.join(root, "docs/ch30/results.json"), JSON.stringify(results, null, 1));
fs.writeFileSync(path.join(root, "docs/ch30/scorecard.json"), JSON.stringify({ schema: "republic-rubric-v1-scorecard-ch30", rubricVersion: "v1.0", reviewer: results.authorshipConflict, builds: { V7: scV7, V8: scV8 }, delta }, null, 1));
console.log(JSON.stringify({ V7: scV7.totals, V8: scV8.totals, delta }, null, 1));
