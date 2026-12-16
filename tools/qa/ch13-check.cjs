"use strict";
// Focused independent checks for CH13 evidence. Run explicitly:
//   node --test tools/qa/ch13-check.cjs
// These tests validate the published independent evidence and negative controls without replaying careers.
const { test } = require("node:test"), assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const ROOT = path.resolve(__dirname, "../..");
const { gateHashes, diffJson } = require("./ch13-lib.cjs");
const results = require(path.join(ROOT, "docs/ch13/results.json"));
const work = require(path.join(ROOT, "docs/ch12/results.json"));

const get = (o, p) => p.split(".").reduce((x, k) => x == null ? undefined : x[k], o);
function validate(r) {
  assert.equal(r.chamber, 13);
  assert.equal(r.base, "289f388e8ce697a27a31bb7e36d9696362cd54df");
  assert.equal(r.gateHashes.matchesWorkLf, true);
  assert.equal(r.gateHashes.lf, work.gate);

  // Initialization causal site and platform-sensitive count.
  assert.equal(r.init.powers, 3094);
  assert.equal(Object.keys(r.init.sites).length, 15);
  assert.equal(r.init.saveHashesMatchWork, true);
  assert.equal(r.init.ledgerMatchesWork, true);
  assert.equal(r.init.firstUnequalIndex, 1);
  assert.equal(r.init.firstUnequal22[0], "economy.js:3");
  assert.equal(r.init.unequalResults.windows22vs26, 373);
  assert.equal(r.init.unequalResults.workLinuxPublished, 375);
  assert.equal(r.init.targetIndex2608Site, "justice.js:22");
  assert.deepEqual(r.init.swaps.map(s => [s.index, s.matchesNode22, s.matchesNode26]), [[1, false, true], [2606, false, true], [2608, true, false]]);
  assert.equal(r.init.hashes["24"], r.init.hashes["26"]);
  assert.notEqual(r.init.hashes["22"], r.init.hashes["26"]);

  // Q15 decision traces and legacy/power separation.
  const d22 = r.oh.decisions15["22"], d26 = r.oh.decisions15["26"], d24 = r.oh.decisions15["24"], dOld = r.oh.decisions15.old26;
  assert.equal(d22.state, -125957658); assert.equal(d26.state, d22.state);
  assert.deepEqual(d22.roster, d26.roster);
  assert.equal(d22.pairs.length, 11); assert.equal(d26.pairs.length, 12);
  assert.deepEqual(d22.pairs[0], d26.pairs[0]);
  assert.deepEqual(d22.pairs[1].slice(2, 4), d26.pairs[1].slice(2, 4));
  assert.equal(d22.pairs[1][1], "J2"); assert.equal(d26.pairs[1][1], "J1");
  assert.deepEqual([d22.order[0], d26.order[0]], ["J4", "J3"]);
  assert.deepEqual([d22.postR, d26.postR], [1513784564, 881948894]);
  assert.deepEqual([d24.order[0], d24.pairs.length, d24.postR], ["J4", 11, 1513784564]);
  assert.deepEqual([dOld.order[0], dOld.pairs.length, dOld.postR], ["J3", 12, 881948894]);
  assert.equal(r.oh.compare.node22DecisionsEqualWork, true);
  assert.equal(r.oh.compare.node26WindowsDecisionsEqualWork, true);
  assert.equal(r.oh.compare.q15TitlesMatchWork.node22, true);
  assert.equal(r.oh.compare.q15TitlesMatchWork.node26, true);
  assert.equal(r.oh.compare.node22HashEqualCount, 32);
  assert.deepEqual(r.oh.compare.old26VsWorkOldHashMismatches, []);
  assert.equal(r.oh.compare.old26VsNode22FirstHashDiff, 15);
  assert.equal(r.oh.compare.node22vs26FirstRDiff, 31);
  assert.equal(r.oh.compare.node22vs24FirstRDiff, -1); // Node 24 main R equals Node 22 at all 32 quarter ends; its bytes still differ
  assert.equal(r.oh.compare.node26vs24FirstHashDiff, 15);
  assert.deepEqual(r.oh.compare.node26WindowsHashEqualQuarters, [0, 1, 2, 3, 13, 14]);
  assert.equal(r.oh.compare.node26WindowsRMatchesWorkAllQuarters, true);
  assert.deepEqual(r.oh.compare.q30LuisMatchesWork, { node22: true, node26: true });
  assert.deepEqual(r.oh.q30Luis["22"], { nm: "Luis Nguyen", lv: "USH", out: { q: 23, how: "retired" } });
  assert.deepEqual(r.oh.q30Luis["26"], { nm: "Luis Nguyen", lv: "SH", out: null });
  assert.deepEqual(r.oh.compare.q31RaceMatchesWorkPool, { node22: true, node26: true });
  assert.deepEqual(r.oh.q31RaceAtFirstMainDiffR["22"].ids, [50146]);
  assert.deepEqual(r.oh.q31RaceAtFirstMainDiffR["26"].ids, []);
  assert.deepEqual(r.oh.q31RaceAtFirstMainDiffR["24"].ids, [50146]);

  // Call-stream evidence: same main R draw pre-state/value, different call path.
  const cs = r.oh.callStream;
  assert.equal(cs.firstMainStreamDiffIndex, cs.rMinus1757600245.index22);
  assert.equal(cs.rMinus1757600245.index22, cs.rMinus1757600245.index26);
  assert.equal(cs.rMinus1757600245.node22[1].preR, -1757600245);
  assert.equal(cs.rMinus1757600245.node26[1].preR, -1757600245);
  assert.equal(cs.rMinus1757600245.node22[1].value, cs.rMinus1757600245.node26[1].value);
  assert.match(cs.rMinus1757600245.node22[1].stack[0], /challenger \(campaign\.js:/);
  assert.match(cs.rMinus1757600245.node26[1].stack[0], /freshFor \(campaign\.js:/);
  assert.equal(cs.q15StoryDraws.node22, 1383);
  assert.equal(cs.q15StoryDraws.node26, 1385);

  // Experimental controls and compatibility arms.
  assert.equal(r.controls.identity.matchesWork, true);
  assert.equal(r.controls.count.matchesWork, true);
  assert.deepEqual([r.controls.identity.first, r.controls.identity.comparisons, r.controls.identity.mainQ31], ["J4", 12, 434227796]);
  assert.deepEqual([r.controls.count.first, r.controls.count.comparisons, r.controls.count.mainQ31], ["J3", 11, -2014021087]);
  assert.equal(r.panels.compare.p22VsWork.saveMatches, 5);
  assert.equal(r.panels.compare.poldVsWork.saveMatches, 5);
  assert.equal(r.panels.compare.pbothVsP22.saveMatches, 5);
  assert.equal(r.panels.compare.preverseVsPold.saveMatches, 5);
  assert.equal(r.panels.compare.p22VsWork.outcomeMatches, 5);
  assert.equal(r.panels.compare.p26WindowsVsWorkLinux.outcomeMatches, 5);
  assert.equal(r.panels.compare.p26WindowsVsWorkLinux.RMatches, 5);
  assert.equal(r.panels.compare.p26WindowsVsWorkLinux.saveMatches, 0);
  assert.equal(r.panels.compare.p24VsP22.outcomeMatches, 5);
  assert.equal(r.panels.compare.p24VsP22.RMatches, 5);
  assert.equal(r.panels.compare.p24VsP22.saveMatches, 0);
  assert.equal(r.panels.compare.heldPatterns.p22, "00001");
  assert.equal(r.panels.compare.heldPatterns.p26, "11011");
  assert.equal(r.panels.compare.heldPatterns.p24, "00001");
  assert.equal(r.panels.compare.heldPatterns.pold, "11011");
  assert.equal(r.panels.compare.heldPatterns.pboth, "00001");
  assert.equal(r.panels.compare.heldPatterns.preverse, "11011");
  assert.deepEqual(r.panels.keysHoldout.k22VsK26RDriftSeeds, [12304, 12305]);
  assert.deepEqual(r.panels.keysHoldout.workDriftExpected, [12304, 12305]);
  assert.deepEqual(r.panels.keysHoldout.k22R.map(x => x[2]), r.panels.keysHoldout.workK22RowsForSelectedSeeds.map(x => x[2]));
  assert.notDeepEqual(r.panels.keysHoldout.k26R.map(x => x[2]), r.panels.keysHoldout.workK26RowsForSelectedSeeds.map(x => x[2]));
  assert.equal(r.cost.countsMatchWork, true);
  assert.equal(r.node20.matchesNode22, true);

  // Node resume, packing and cross-runtime continuation.
  assert.deepEqual(r.resume.inputsMatchWork, { node22q14: true, node26q14: true, node22q30: true, node26q30Windows: false });
  for (const node of ["node22", "node24", "node26"]) {
    for (const o of r.resume.nodes[node].out) {
      assert.equal(o.packed, true); assert.equal(o.restoredHash, o.inputHash); assert.equal(o.decodedMatches, true); assert.equal(o.reloadedPackedHash, o.inputHash);
    }
  }
  assert.deepEqual(r.resume.workComparison.node22DirectTickMatches, [true, true, true]);
  assert.deepEqual(r.resume.workComparison.storyRvsWork.byteDifferentFromWorkNode26, [true, true, true, true]);
  assert.deepEqual(r.resume.workComparison.storyRvsWork.node22, r.resume.workComparison.storyRvsWork.work22);
  assert.deepEqual(r.resume.workComparison.storyRvsWork.node26, r.resume.workComparison.storyRvsWork.work26);
  assert.notEqual(r.resume.nodes.node22.out[0].uiNextHash, r.resume.nodes.node24.out[0].uiNextHash);
  assert.notEqual(r.resume.nodes.node24.out[0].uiNextHash, r.resume.nodes.node26.out[0].uiNextHash);
  assert.equal(r.resume.nodes.node24.out[2].tickNextHash, r.resume.nodes.node26.out[2].tickNextHash);
  assert.notEqual(r.resume.nodes.node22.out[2].tickNextHash, r.resume.nodes.node24.out[2].tickNextHash);

  // Real browser flows, both installed Chromium versions.
  for (const v of ["159", "160"]) {
    const b = r.browser[v];
    assert.deepEqual(b.consoleErrors, []); assert.deepEqual(b.pageErrors, []); assert.deepEqual(b.requestsFailed, []);
    assert.equal(b.q0.hash, "24f1184579f9151bf73cffa9b17adad083c9a22ac512027eab889e347e0250b8");
    assert.equal(b.q0DiffVsNode26.leafCount, 19);
    assert.equal(b.q0DiffVsNode22.leafCount, 22);
    assert.ok(b.q0DiffVsNode26.byPath["/G/S/*/ec/hard"] >= 1);
    assert.ok(b.q0DiffVsNode26.byPath["/G/S/*/hd"] >= 1);
    assert.equal(b.mathDiffVsNode26.length > 0, true);
    assert.equal(b.browserVsNodeVerdict.q1RMatchesNode, true);
    assert.equal(b.browserVsNodeVerdict.firstMainRDivergenceQuarter, 2);
    assert.equal(b.q15.press.j, "J1");
    assert.match(b.q15.press.title, /Imani Jablonski/);
    assert.deepEqual([b.q15.R, b.q15.storyR], [-620688468, -576876834]);
    assert.equal(b.slot1.packed, true);
    assert.equal(b.slot1.decodedEqualsCurrent, true);
    assert.equal(b.slot1.loadTextAccepted, true);
    assert.equal(b.slot1.restoredHash, b.q15.hash);
    assert.equal(b.q14.export.exactCopy, true); assert.equal(b.q14.export.matchesPageState, true);
    assert.equal(b.q15.export.exactCopy, true); assert.equal(b.q15.export.matchesPageState, true);
    for (const k of ["importNode22Q14", "importNode26Q14", "importNode22Q30"]) {
      assert.equal(b[k].exactRestored, true);
      assert.equal(b[k].after.hash, b[k].inputHash);
    }
    assert.equal(b.importNode22Q14.next.R, 372065484);
    assert.equal(b.importNode22Q14.next.storyR, 881948894);
    assert.equal(b.importNode22Q14.next.press.j, "J3");
    assert.equal(b.importNode26Q14.next.storyR, 881948894);
    assert.equal(b.importNode22Q30.next.R, 795146078);
    assert.equal(b.importNode22Q30.next.storyR, 2044056189);
    assert.equal(b.importOwnQ14.exactRestored, true);
    assert.equal(b.importOwnQ14.replaysOriginalQ15, true);
    assert.deepEqual(b.badImports.map(x => x.unchanged), [true, true]);
    assert.match(b.badImports[0].error, /could not be read/i);
    assert.match(b.badImports[1].error, /damaged/i);
    assert.notEqual(b.importNode22Q14.next.hash, r.resume.nodes.node22.out[0].uiNextHash);
    assert.notEqual(b.importNode22Q14.next.hash, r.resume.nodes.node24.out[0].uiNextHash);
    assert.notEqual(b.importNode22Q14.next.hash, r.resume.nodes.node26.out[0].uiNextHash);
    assert.notEqual(b.importNode22Q30.next.hash, r.resume.nodes.node22.out[2].uiNextHash);
  }
  assert.deepEqual(r.browser.compare.versionsIdentical, { q0: true, traceAll: true, math: true, q14q15Exports: true });
  assert.equal(r.browserResumeInNodes.restoredExactlyInAllNodes, true);
  assert.deepEqual(r.browserResumeInNodes.continuationDiffersFromBrowser, { q1: [true, true, true], q15: [true, true, true] });
  assert.deepEqual(r.checks.ch12CheckOnWindows.failedGateHashOnly, true);
}

test("frozen base, gate hash and Windows CRLF portability", () => {
  const gh = gateHashes();
  assert.equal(gh.lf, work.gate);
  assert.equal(gh.crlf, true);
  assert.notEqual(gh.raw, gh.lf);
  const log = fs.readFileSync(path.join(ROOT, "docs/ch13/ch12-check-windows.log"), "utf8");
  assert.match(log, /923189ea2f7ef4c82c4110e7a7f472b53373a510198b5422745d2e3f19e32a33/);
  assert.match(log, /742abca313e10fab4176002765be823a78c455075d105b5d35b8ebe657856550/);
  assert.match(log, /EXIT:1/);
});

test("published independent evidence passes all causal and negative-control invariants", () => {
  validate(results);
});

test("gate and inherited executive logs are counted separately", () => {
  assert.deepEqual(Object.fromEntries(Object.entries(results.checks.gateLogs).map(([v, x]) => [v, [x.pass, x.fail, x.exit]])), {
    "20": ["3", "1", 1], "22": ["3", "1", 1], "24": ["3", "1", 1], "26": ["4", "0", 0]
  });
  assert.equal(results.checks.executiveInherited.pass, "20");
  assert.equal(results.checks.executiveInherited.fail, "2");
  assert.equal(results.checks.executiveInherited.exit, 1);
  assert.equal(results.checks.executiveInherited.failures.length, 2);
  const ex = fs.readFileSync(path.join(ROOT, "docs/ch13/executive-inherited.log"), "utf8");
  assert.match(ex, /src\/menu\.js is not the file this evidence measured/);
  assert.doesNotMatch(ex, /career-holdout/);
});

test("incomplete, mislabeled, altered and browser-upgraded evidence fails validation", () => {
  const mutations = [
    p => p.init.firstUnequalIndex = 2,
    p => p.init.swaps.pop(),
    p => p.init.unequalResults.windows22vs26 = 375,
    p => p.oh.decisions15["22"].pairs[1][1] = "J1",
    p => p.oh.decisions15["26"].pairs.pop(),
    p => p.oh.callStream.rMinus1757600245.node26[1].value = 0,
    p => p.oh.compare.q30LuisMatchesWork.node26 = false,
    p => p.controls.identity.matchesWork = false,
    p => p.panels.compare.p22VsWork.saveMatches = 4,
    p => p.panels.compare.p26WindowsVsWorkLinux.saveMatches = 5,
    p => p.panels.compare.p24VsP22.saveMatches = 5,
    p => p.panels.keysHoldout.k22VsK26RDriftSeeds = [],
    p => p.resume.workComparison.node22DirectTickMatches[0] = false,
    p => p.resume.nodes.node26.out[0].packed = false,
    p => p.browser["160"].q0DiffVsNode26.leafCount = 18,
    p => p.browser["160"].q15.press.j = "J3",
    p => p.browser["160"].importNode22Q14.next.hash = p.resume.nodes.node26.out[0].uiNextHash,
    p => p.browser["160"].badImports[0].unchanged = false,
    p => p.browser.compare.versionsIdentical.traceAll = false,
    p => p.browserResumeInNodes.continuationDiffersFromBrowser.q1 = [false, true, true],
    p => p.checks.ch12CheckOnWindows.failedGateHashOnly = false
  ];
  for (const mutate of mutations) {
    const copy = structuredClone(results);
    mutate(copy);
    assert.throws(() => validate(copy));
  }
});
