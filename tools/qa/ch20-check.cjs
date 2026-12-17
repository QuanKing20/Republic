"use strict";
const { test } = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const { hashFile, gateHashes, root } = require("./ch20-lib.cjs");
const resultsPath = process.env.CH20_RESULTS || path.join(__dirname, "../../docs/ch20/results.json");
const base = JSON.parse(fs.readFileSync(resultsPath, "utf8"));
function validate(r) {
  assert.equal(r.report, "CH20 independent portable simulation ruleset qualification");
  assert.equal(r.base, "47532bf6b85f32ad98b27a8c618c9e0f8f332d93");
  assert.equal(r.sourceBase, "289f388e8ce697a27a31bb7e36d9696362cd54df");
  assert.equal(r.claim, "25f9519e6d3b8802c1d4f17a5a1d590059df2b62");
  assert.deepEqual(r.preregistration.seeds, [91733, 104729]);
  assert.equal(r.preregistration.q, 32);
  // Runtime, source and line-ending isolation.
  assert.equal(r.meta.sourceUnchanged, true);
  assert.equal(r.meta.nodes["22"].version, "v22.24.0");
  assert.equal(r.meta.nodes["24"].version, "v24.24.0");
  assert.equal(r.meta.nodes["26"].version, "v26.14.0");
  assert.equal(r.meta.nodes["22"].sha256, "f691be7921d1e32d13307f3ed4ef16958d2ea36b69586c5a51043cbd220ca825");
  assert.equal(r.meta.nodes["24"].sha256, "48d1892809ac34d21aed7b21b3fbf6d6a4273b34a6637215e02f2d8fcefcb38e");
  assert.equal(r.meta.nodes["26"].sha256, "14c768f33959dd5678c37be4d8c31784f6821dedd3b7fe49831858d6d1345623");
  assert.equal(r.meta.chromium["159"].sha256, "9b5b0b9d91b08bc432f53ddf9946aaec7ab100b3f887819656c2ee63cde1757e");
  assert.equal(r.meta.chromium["160"].sha256, "3afe8d8c797bff8a5de8135086d3380504c6846c64ed61664289d4b0f1e373d1");
  assert.match(r.meta.python, /^Python 3\.15\./);
  assert.notEqual(r.meta.gate.raw, r.meta.gate.lf);
  assert.equal(r.meta.gate.raw, gateHashes().raw);
  assert.equal(r.meta.gate.lf, gateHashes().lf);
  assert.equal(r.meta.candidate.rulesSha256, hashFile(path.join(root, "tools/qa/ch14/rules.cjs")));
  assert.equal(r.meta.candidate.adapterSha256, hashFile(path.join(root, "tools/qa/ch14/adapter.cjs")));
  assert.equal(r.meta.candidate.contractSha256, hashFile(path.join(root, "tools/qa/ch14/contract.cjs")));
  assert.equal(r.sourceInventory.mathPowCount, 30);
  assert.equal(r.sourceInventory.exponentOperatorCount, 7);
  assert.deepEqual(r.sourceInventory.exponentOperatorByFile, { "econ.js": 2, "economy.js": 1, "policy.js": 3, "sim.js": 1 });
  assert.deepEqual(r.sourceInventory.mathPowByFile, { "alliance.js": 1, "art.js": 1, "courts.js": 1, "energy.js": 3, "justice.js": 19, "office.js": 2, "politics.js": 2, "stories.js": 1 });
  assert.ok(r.sourceInventory.remainingMathInAdapterScope.includes("Math.log"));
  assert.ok(r.sourceInventory.remainingMathInAdapterScope.includes("Math.exp"));
  assert.ok(r.sourceInventory.remainingMathInAdapterScope.includes("Math.sin"));
  assert.ok(r.sourceInventory.remainingMathInAdapterScope.includes("Math.cos"));
  // Arithmetic accuracy and unsupported inputs.
  const a = r.arithmetic["22"];
  assert.deepEqual(r.arithmeticCross.resultDigestSame, true);
  assert.deepEqual(r.arithmeticCross.corpusDigestSame, true);
  assert.equal(a.generated.corpusPairs, 3892);
  assert.equal(a.generated.supported, 3667);
  assert.equal(a.generated.randomAdded, 1200);
  assert.equal(r.arithmeticCross.maxPortable, 265.0628548072015);
  assert.ok(r.arithmeticCross.p95Portable > 10);
  assert.equal(r.arithmeticCross.gtHalf, 1004);
  assert.equal(r.arithmeticCross.gtOne, 505);
  assert.equal(r.arithmeticCross.worstPortable.label, "boundary");
  assert.ok(r.arithmeticCross.maxHost < 1);
  assert.ok(a.stats.byLabel.portable["policy-qa"].max > 20);
  assert.ok(a.stats.byLabel.portable["sim-risk"].max > 2);
  assert.ok(a.stats.byLabel.portable.random.max > 1);
  assert.equal(a.threshold.flips, true);
  assert.equal(a.threshold.kind, "disaster-threshold");
  const byName = Object.fromEntries(a.domain.map(x => [x.name, x]));
  assert.equal(byName["negative-frac"].portable.ok, false);
  assert.equal(byName["zero-neg"].portable.ok, false);
  assert.equal(byName["min-normal"].portable.ok, false);
  assert.equal(byName["two-1023"].portable.ok, false);
  assert.equal(byName["string-base"].portable.ok, false);
  assert.equal(byName["bigint"].portable.ok, false);
  assert.equal(byName["neg-zero-odd"].signedZeroDiff, true);
  for (const v of ["22", "24", "26"]) {
    assert.equal(r.selection[v].canonical.canonical, true);
    assert.equal(r.selection[v].immutable, true);
    assert.ok(Object.values(r.selection[v].duplicates).every(x => x.ok === false));
    assert.ok(r.selection[v].invalidWeights.every(x => x.ok === false));
    assert.equal(r.selection[v].zeroWeight.allZero.ok, false);
    assert.deepEqual(r.selection[v].zeroWeight.onePositiveCount1Unique, ["b"]);
    assert.equal(r.selection[v].zeroWeight.onePositiveCount2.ok, false);
    assert.equal(r.selection[v].zeroWeight.twoPositiveOneZeroUsesZero, false);
    assert.equal(r.selection[v].zeroWeight.twoPositiveOneZeroAllPairs, true);
    assert.ok(r.selection[v].ticketChecks.every(t => t.samplesMatch === true));
    assert.ok(r.selection[v].schedule.scheduleSizes.filter(x => x.n < 64).every(x => x.ascendingOk && x.equalOk && x.equalStable && x.copyUnchanged));
    assert.ok(r.selection[v].schedule.scheduleSizes.filter(x => x.n >= 64).every(x => !x.ascendingOk && x.ascendingError === "AssertionError"));
  }
  const sc = r.selectionCross;
  assert.deepEqual(sc, { canonicalAll: true, keyVectorsStable: true, scheduleResultsStable: true, node22NativeSortMatchesSchedule: true, node22NativeLegacyAllMatch: true, node24NativeLegacyAllMatch: true, node26NativeLegacyMismatchCount: 10, node26NativeScheduleCaseMismatchCount: 3, scheduleMatchesNode22RawAcrossRuntimes: true });
  const s = r.selection["22"];
  const tBig = s.ticketChecks.find(t => t.total === 2147483649);
  assert.equal(tBig.rejectionProbability, .5);
  assert.ok(tBig.rejectionFound && tBig.rejectionFound.got === tBig.rejectionFound.expected);
  assert.deepEqual(tBig.rejectionFound.rejectedCounter, 0);
  assert.ok(tBig.rejectionFound.acceptedCounter >= 1);
  assert.deepEqual(s.boundaryTargets.map(b => [b.target, b.expected, b.picked]), [[0, "a", "a"], [1, "b", "b"], [2, "c", "c"]]);
  assert.equal(s.eventIdentity.colony.qResults.undefined.key, "[\"lottery1\",91733,\"press\",null]");
  assert.equal(s.eventIdentity.colony.qResults.null.key, "[\"lottery1\",91733,\"press\",null]");
  assert.equal(s.eventIdentity.colony.qResults.NaN.key, "[\"lottery1\",91733,\"press\",null]");
  assert.equal(s.eventIdentity.colony.levelResults.undefined.key, "[\"lottery1\",91733,\"staff\",0,null,0,\"edu\"]");
  assert.equal(s.eventIdentity.colony.levelResults.null.key, "[\"lottery1\",91733,\"staff\",0,null,0,\"edu\"]");
  assert.equal(s.eventIdentity.seedAndRuleValidation.zeroSeed.ok, true);
  assert.equal(s.eventIdentity.seedAndRuleValidation.negativeSeed.ok, true);
  assert.equal(s.eventIdentity.seedAndRuleValidation.floatSeed.ok, false);
  assert.equal(s.eventIdentity.seedAndRuleValidation.unknownRule.ok, false);
  assert.equal(s.eventIdentity.sameQuarterDuplicatePress.every(([x, y]) => x === y), true);
  assert.equal(s.eventIdentity.staffSameEvent[0].join() === s.eventIdentity.staffSameEvent[1].join(), true);
  assert.equal(s.eventIdentity.unrelatedPressDoesNotPerturbShift.expected.join(), s.eventIdentity.unrelatedPressDoesNotPerturbShift.got.join());
  assert.ok(Object.values(s.eventIdentity.invalidShiftKeys).slice(0, 5).every(x => x.ok === false));
  assert.equal(s.eventIdentity.invalidShiftKeys.emptyAgencies.ok, true);
  assert.equal(s.countCases.find(x => x.count === "1.5").result.value.length, 2);
  assert.deepEqual(s.countCases.find(x => x.count === "-1").result.value, []);
  // Careers: full saves, outcomes and fields.
  const cmp = r.career.comparisons;
  assert.equal(cmp.schedule22vs26.count, 2);
  assert.equal(cmp.portable22vs26.count, 2);
  assert.equal(cmp.portable22vs24.count, 2);
  assert.equal(cmp.portable24vs26.count, 2);
  assert.equal(cmp.schedule22vs24.count, 2);
  assert.equal(cmp.schedule24vs26.count, 2);
  assert.equal(cmp.native22vs26.count, 0);
  assert.equal(cmp.weighted22vs26.count, 0);
  for (const k of ["schedule22vs26", "portable22vs26", "portable22vs24", "portable24vs26", "schedule22vs24", "schedule24vs26"]) assert.ok(cmp[k].fields.every(f => f.outcomeSame && f.mainSame && f.storySame));
  assert.equal(cmp.native22vs26.fields[1].outcomeSame, false);
  assert.equal(cmp.native22vs26.fields[0].mainSame, false);
  assert.equal(cmp.native22vs26.fields[0].storySame, false);
  assert.equal(cmp.weighted22vs26.fields[0].outcomeSame, true);
  assert.equal(cmp.weighted22vs26.fields[0].mainSame, true);
  assert.equal(cmp.weighted22vs26.fields[0].storySame, true);
  assert.equal(cmp.weighted22vs26.fields[1].outcomeSame, true);
  assert.equal(cmp.weighted22vs26.fields[1].mainSame, false);
  assert.equal(cmp.weighted22vs26.fields[1].storySame, true);
  assert.ok(cmp.weighted22vs26.diffs.every(d => d.count > 1000));
  assert.ok(cmp.native22vs26.diffs.every(d => d.count > 10000));
  for (const [k, c] of Object.entries(cmp)) {
    const m = /^(native|schedule|weighted|portable)(\d+)vs(\d+)$/.exec(k);
    assert.ok(m, k);
    const ra = r.career.runs[m[1] + m[2]], rb = r.career.runs[m[1] + m[3]];
    assert.ok(ra && rb, k);
    const same = ra.rows.map((x, i) => x.digest === rb.rows[i].digest);
    assert.deepEqual(c.same, same);
    assert.equal(c.count, same.filter(Boolean).length);
    const fields = ra.rows.map((x, i) => {
      const y = rb.rows[i];
      return { seed: x.job.sd, outcomeSame: JSON.stringify([x.held, x.won, x.lost, x.wonOffices, x.lostOffices, x.cash]) === JSON.stringify([y.held, y.won, y.lost, y.wonOffices, y.lostOffices, y.cash]), mainSame: x.main === y.main, storySame: x.story === y.story };
    });
    assert.deepEqual(c.fields, fields);
  }
  for (const key of Object.keys(r.career.runs)) {
    const run = r.career.runs[key];
    assert.deepEqual(run.rows.map(x => x.job.sd), [91733, 104729]);
    assert.ok(run.rows.every(x => x.job.q === 32 && /^[a-f0-9]{64}$/.test(x.digest) && x.ms > 0 && x.held >= 0 && x.held <= 1));
    assert.equal(run.gate.lf, r.meta.gate.lf);
  }
  // Continuation and provenance.
  const cont = r.continuation;
  assert.deepEqual(cont.crossSource.map(x => [x.rule, x.q14SaveSame, x.directSame]), [["native", false, false], ["portable", true, true], ["schedule", true, true], ["weighted", false, false]]);
  assert.equal(cont.implementationSameAcrossHosts, true);
  for (const pair of ["r22-22", "r26-26"]) for (const row of cont.resume[pair].rows) { assert.equal(row.refused, false); assert.equal(row.packed, true); assert.equal(row.bytesExact, true); assert.equal(row.matchesDirect, true); }
  for (const pair of ["r22-26", "r26-22"]) for (const row of cont.resume[pair].rows) {
    if (row.rule === "native" || row.rule === "weighted") { assert.equal(row.refused, true); assert.match(row.message, /wrong bytes, version, or runtime/); }
    else { assert.equal(row.refused, false); assert.equal(row.packed, true); assert.equal(row.matchesDirect, true); }
  }
  const v = cont.tamper.variants;
  assert.equal(v.valid.ok, true);
  assert.equal(v.bytesTampered.ok, false); assert.match(v.bytesTampered.message, /wrong bytes, version, or runtime/);
  assert.equal(v.sidecarTamperedOldReceipt.ok, false);
  assert.equal(v.unknownRuleNewReceipt.ok, false);
  assert.equal(v.futureVersionNewReceipt.ok, false);
  assert.equal(v.wrongSeedTrustedReceipt.ok, false);
  assert.equal(v.forgedSelfConsistentPair.ok, true); // explicit trust-model limitation, not authentication
  assert.equal(v.changedReceipt.ok, false);
  assert.equal(cont.tamper.immutable, true);
  assert.equal(cont.tamper.portable.implementationMatchesSource, true);
  assert.equal(cont.tamper.runtimeFields.portable, null);
  assert.equal(cont.tamper.runtimeFields.schedule, null);
  assert.ok(Array.isArray(cont.tamper.runtimeFields.native));
  assert.ok(Array.isArray(cont.tamper.runtimeFields.weighted));
  for (const k of ["validPortable", "validSchedule", "validNative", "validWeighted"]) assert.equal(cont.tamper.metaCases[k].ok, true);
  for (const k of ["zeroSeed", "negativeSeed", "floatSeed", "stringSeed", "unknownRule", "nullBytes"]) assert.equal(cont.tamper.metaCases[k].ok, false);
  // Browser probe.
  for (const v2 of ["159", "160"]) {
    const b = r.browser[v2];
    assert.equal(b.chromium.version, v2 === "159" ? "159.0.8154.6" : "160.0.8195.19");
    assert.deepEqual(b.consoleErrors, []); assert.deepEqual(b.pageErrors, []);
    assert.equal(b.secureContext, true); assert.equal(b.subtle, true);
    assert.equal(b.shaNodeChecks, true);
    assert.equal(b.power.matchesNode, true);
    assert.equal(b.keys.matchesNode, true);
    assert.equal(b.selection.matchesNode, true);
    assert.equal(b.schedule.matchesNode, true);
    assert.equal(b.schedule.size64.ok, false);
    assert.equal(b.nativeRulesImportAttempt.ok, false);
    assert.match(b.nativeRulesImportAttempt.error, /no require/);
    assert.equal(b.keys.results.find(k => k.name === "press-lone-surrogate").word, 2858190869);
    assert.equal(b.keys.results.find(k => k.name === "press-number-edges").word, 1127402262);
    assert.equal(b.remainingMath.comparisons.log.diffCount > 0, true);
    assert.equal(b.remainingMath.comparisons.cos.diffCount > 0, true);
    assert.equal(b.remainingMath.comparisons.sinh.diffCount > 0, true);
    assert.equal(b.remainingMath.comparisons.cosh.diffCount > 0, true);
    assert.equal(b.remainingMath.comparisons.log10.diffCount > 0, true);
    assert.equal(b.remainingMath.comparisons.log1p.diffCount > 0, true);
    assert.equal(b.remainingMath.comparisons.atan2.diffCount > 0, true);
  }
  assert.deepEqual(r.browserCross, { identicalKeyDigests: true, identicalSelections: true, identicalShaVectors: true, identicalDomain: true, identicalRemainingMath: true });
  // Performance diagnostic.
  const perfChecksums = { power: null, host: null, sel: null, sched: null };
  for (const v2 of ["22", "24", "26"]) {
    const p = r.performance[v2].summary;
    assert.ok(p.power.portable.median > p.power.host.median);
    assert.ok(p.select.portable.median > p.select.schedule.median);
    if (v2 === "22") { perfChecksums.power = p.power.checksums.portable; perfChecksums.host = p.power.checksums.host; perfChecksums.sel = p.select.hashes.portable; perfChecksums.sched = p.select.hashes.schedule; }
    else { assert.equal(p.power.checksums.portable, perfChecksums.power); assert.equal(p.power.checksums.host, perfChecksums.host); assert.equal(p.select.hashes.portable, perfChecksums.sel); assert.equal(p.select.hashes.schedule, perfChecksums.sched); }
    assert.equal(p.select.hashes.ids, 7500);
  }
  // Baseline separation and Windows line-ending issue.
  const bl = r.baseline;
  assert.deepEqual({ exit: bl.gate22.exit, pass: bl.gate22.pass, fail: bl.gate22.fail }, { exit: 1, pass: 3, fail: 1 });
  assert.deepEqual({ exit: bl.gate26.exit, pass: bl.gate26.pass, fail: bl.gate26.fail }, { exit: 0, pass: 4, fail: 0 });
  assert.deepEqual({ exit: bl["executive-inherited"].exit, pass: bl["executive-inherited"].pass, fail: bl["executive-inherited"].fail }, { exit: 1, pass: 20, fail: 2 });
  assert.deepEqual({ exit: bl["ch14-check-win22"].exit, pass: bl["ch14-check-win22"].pass, fail: bl["ch14-check-win22"].fail }, { exit: 1, pass: 5, fail: 1 });
  assert.deepEqual({ exit: bl["ch14-check-win26"].exit, pass: bl["ch14-check-win26"].pass, fail: bl["ch14-check-win26"].fail }, { exit: 1, pass: 5, fail: 1 });
  assert.equal(r.baseline === null, false);
  assert.ok(Array.isArray(r.caveats) && r.caveats.length >= 5);
}
test("frozen source, candidate hashes, gate line endings and inventory", () => {
  assert.equal(base.meta.sourceUnchanged, true);
  assert.equal(base.meta.gate.raw, gateHashes().raw);
  assert.equal(base.meta.gate.lf, gateHashes().lf);
  assert.notEqual(base.meta.gate.raw, base.meta.gate.lf);
  assert.equal(base.meta.candidate.rulesSha256, hashFile(path.join(root, "tools/qa/ch14/rules.cjs")));
});
test("published independent CH20 evidence passes causal and compatibility invariants", () => { validate(base); });
test("baseline and inherited logs stay separate from simulation evidence", () => {
  assert.equal(base.baseline.gate22.pass + base.baseline.gate22.fail, 4);
  assert.equal(base.baseline.gate26.pass, 4);
  assert.equal(base.baseline["executive-inherited"].fail, 2);
  assert.equal(base.baseline["ch14-check-win22"].fail, 1);
  const docs = path.join(__dirname, "../../docs/ch20");
  for (const f of ["gate22.log", "gate26.log", "executive-inherited.log", "ch14-check-win22.log", "ch14-check-win26.log"]) assert.ok(fs.existsSync(path.join(docs, f)), f);
  const ex = fs.readFileSync(path.join(docs, "executive-inherited.log"), "utf8");
  assert.match(ex, /src\/menu\.js is not the file this evidence measured/);
  const c14 = fs.readFileSync(path.join(docs, "ch14-check-win22.log"), "utf8");
  assert.match(c14, /742abca313e10fab4176002765be823a78c455075d105b5d35b8ebe657856550/);
  assert.match(c14, /923189ea2f7ef4c82c4110e7a7f472b53373a510198b5422745d2e3f19e32a33/);
});
test("negative controls reject altered, mislabeled and relaxed evidence", () => {
  const damages = [
    r => { r.meta.sourceUnchanged = false; },
    r => { r.meta.gate.raw = r.meta.gate.lf; },
    r => { r.sourceInventory.mathPowCount = 7; },
    r => { r.arithmeticCross.resultDigestSame = false; },
    r => { r.arithmeticCross.maxPortable = 2.103; },
    r => { r.arithmeticCross.corpusDigestSame = false; },
    r => { r.arithmetic["22"].threshold.flips = false; },
    r => { r.arithmetic["22"].domain.find(x => x.name === "neg-zero-odd").signedZeroDiff = false; },
    r => { r.selection["22"].canonical.canonical = false; },
    r => { r.selection["22"].duplicates.sameObject.ok = true; },
    r => { r.selection["22"].invalidWeights[0].ok = true; },
    r => { r.selection["22"].zeroWeight.allZero.ok = true; },
    r => { r.selection["22"].zeroWeight.onePositiveCount1Unique = ["a", "b"]; },
    r => { r.selection["22"].ticketChecks[0].samplesMatch = false; },
    r => { r.selection["22"].boundaryTargets[0].picked = "b"; },
    r => { r.selection["22"].eventIdentity.colony.qResults.null.key = "[\"lottery1\",91733,\"press\",null]x"; },
    r => { r.selection["22"].schedule.scheduleSizes.find(x => x.n === 64).ascendingOk = true; },
    r => { r.selectionCross.node22NativeSortMatchesSchedule = false; },
    r => { r.selectionCross.node26NativeLegacyMismatchCount = 0; },
    r => { r.career.comparisons.schedule22vs26.count = 1; },
    r => { r.career.comparisons.portable22vs26.fields[0].mainSame = false; },
    r => { r.career.comparisons.weighted22vs26.fields[1].mainSame = true; },
    r => { r.career.comparisons.native22vs26.fields[1].outcomeSame = true; },
    r => { r.career.runs.portable26.rows[0].digest = "0".repeat(64); },
    r => { r.continuation.crossSource[1].q14SaveSame = false; },
    r => { r.continuation.resume["r22-26"].rows[0].refused = false; },
    r => { r.continuation.resume["r22-26"].rows[1].refused = true; },
    r => { r.continuation.tamper.variants.bytesTampered.ok = true; },
    r => { r.continuation.tamper.variants.forgedSelfConsistentPair.ok = false; },
    r => { r.continuation.tamper.immutable = false; },
    r => { r.browser["160"].power.matchesNode = false; },
    r => { r.browser["160"].keys.matchesNode = false; },
    r => { r.browser["160"].consoleErrors.push("error"); },
    r => { r.browser["160"].remainingMath.comparisons.log.diffCount = 0; },
    r => { r.browserCross.identicalSelections = false; },
    r => { r.performance["26"].summary.power.portable.median = 0.1; },
    r => { r.performance["24"].summary.power.checksums.portable += 1; },
    r => { r.baseline.gate26.exit = 1; },
    r => { r.baseline["executive-inherited"].pass = 22; },
    r => { r.baseline = null; }
  ];
  for (const damage of damages) {
    const d = JSON.parse(JSON.stringify(base));
    damage(d);
    assert.throws(() => validate(d), `mutation was not rejected: ${damage.toString()}`);
  }
  assert.equal(damages.length, 40);
});
