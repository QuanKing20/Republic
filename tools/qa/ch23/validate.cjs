"use strict";
const assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const { root, gateHashes, hashFile } = require("../ch20-lib.cjs");
function validate(r) {
  assert.equal(r.report, "CH23 isolated portable simulation corrections");
  assert.equal(r.branch, "freebuff/portable-simulation-corrections-1217");
  assert.equal(r.base, "f3e66b6a2978db147be4f3102128b3c028ed85ee");
  assert.equal(r.sourceBase, "289f388e8ce697a27a31bb7e36d9696362cd54df");
  assert.equal(r.claim, "ff9c9f8aa891cbc363e5b64ddc5e3c1b1170a277");
  assert.deepEqual(r.preregistration.seeds, [91733, 104729]);
  assert.equal(r.preregistration.q, 32);
  assert.deepEqual(r.preregistration.referencePrecision, [100, 160]);
  // Meta, protected files and runtime identities.
  assert.equal(r.meta.sourceUnchanged, true);
  assert.deepEqual(r.meta.protectedPaths, ["src", "tests", "tools/qa/ch14", "tools/qa/ch20", "docs/ch14", "docs/ch20", "tools/career-bench.js"]);
  assert.notEqual(r.meta.gate.raw, r.meta.gate.lf);
  assert.equal(r.meta.gate.raw, gateHashes().raw);
  assert.equal(r.meta.gate.lf, gateHashes().lf);
  for (const f of ["rules.cjs", "adapter.cjs", "probe.cjs", "vectors.cjs"]) {
    const key = { "rules.cjs": "rulesSha256", "adapter.cjs": "adapterSha256", "probe.cjs": "probeSha256", "vectors.cjs": "vectorsSha256" }[f];
    assert.equal(r.meta.candidate[key], hashFile(path.join(root, "tools/qa/ch23", f)), f);
  }
  assert.equal(r.meta.candidate.implementationSha256, r.continuation.make.from22.implementation);
  assert.equal(r.meta.nodes["22"].version, "v22.24.0");
  assert.equal(r.meta.nodes["22"].sha256, "f691be7921d1e32d13307f3ed4ef16958d2ea36b69586c5a51043cbd220ca825");
  assert.equal(r.meta.nodes["24"].version, "v24.24.0");
  assert.equal(r.meta.nodes["24"].sha256, "48d1892809ac34d21aed7b21b3fbf6d6a4273b34a6637215e02f2d8fcefcb38e");
  assert.equal(r.meta.nodes["26"].version, "v26.14.0");
  assert.equal(r.meta.nodes["26"].sha256, "14c768f33959dd5678c37be4d8c31784f6821dedd3b7fe49831858d6d1345623");
  assert.equal(r.meta.chromium["159"].version, "159.0.8154.6");
  assert.equal(r.meta.chromium["159"].sha256, "9b5b0b9d91b08bc432f53ddf9946aaec7ab100b3f887819656c2ee63cde1757e");
  assert.equal(r.meta.chromium["160"].version, "160.0.8195.19");
  assert.equal(r.meta.chromium["160"].sha256, "3afe8d8c797bff8a5de8135086d3380504c6846c64ed61664289d4b0f1e373d1");
  assert.match(r.meta.python, /^Python 3\.15\./);
  // Arithmetic: independent reference bounds and domain.
  const a = r.arithmetic.accuracy22;
  assert.equal(r.arithmetic.cross.ch23DigestSame, true);
  assert.equal(r.arithmetic.cross.ch14DigestSame, true);
  assert.equal(r.arithmetic.cross.hostDigestSame, false);
  assert.notEqual(r.arithmetic.cross.hostDigests["22"], r.arithmetic.cross.hostDigests["24"]);
  assert.equal(r.arithmetic.cross.hostDigests["24"], r.arithmetic.cross.hostDigests["26"]);
  assert.equal(r.arithmetic.cross.candidateDigest, "606976c92e1030055f45c76569aa3ca8f41035a7a5052b3da538a55fcf8bc566");
  assert.equal(r.arithmetic.cross.ch14Digest, "48ea29f74fae619512addffec99ce63774ee6d84b3bd7a4c50c1da4349c43e04");
  assert.equal(r.arithmetic.cross.statsSame, true);
  assert.equal(a.generated.ch20Pairs, 3892);
  assert.equal(a.generated.corpusPairs, 3905);
  assert.equal(a.generated.ch14Supported, 3673);
  assert.equal(a.generated.ch23Supported, 3685);
  assert.deepEqual(a.edgeFailures, []);
  const s = a.stats.ch20Subset;
  assert.equal(s.ch14.n, 3667);
  assert.equal(s.ch14.max, 265.0628548072015);
  assert.ok(Math.abs(s.ch14.p95 - 11.947024252649632) < 1e-12);
  assert.equal(s.ch14.gtHalf, 1004);
  assert.equal(s.ch14.gtOne, 505);
  assert.equal(s.ch23.n, 3672);
  assert.equal(s.ch23.max, 0.9082941135121398);
  assert.ok(Math.abs(s.ch23.p95 - 0.479364) < 1e-12);
  assert.equal(s.ch23.gtHalf, 20);
  assert.equal(s.ch23.gtOne, 0);
  assert.ok(s.ch23.max < 1);
  assert.ok(s.ch23.p95 <= 0.5 + 1e-15);
  assert.equal(s.host.n, 3783);
  assert.equal(s.host.max, 0.9082941135121398);
  assert.equal(s.host.gtOne, 0);
  assert.equal(a.stats.ch23.all.n, 3685);
  assert.equal(a.stats.ch23.all.max, 0.9082941135121398);
  assert.equal(a.stats.ch23.all.gtOne, 0);
  assert.equal(a.stats.referenceStability.prec100max, a.stats.ch23.all.max);
  assert.equal(a.stats.referenceStability.prec160max, a.stats.ch23.all.max);
  assert.equal(a.stats.referenceStability.prec100gtOne, 0);
  assert.equal(a.stats.referenceStability.prec160gtOne, 0);
  const dom = Object.fromEntries(a.domain.map(d => [d.name, d]));
  const val = (name, v) => { assert.equal(dom[name].ch23.ok, true, name); assert.equal(dom[name].ch23.value, v, name); };
  const err = (name, e) => { assert.equal(dom[name].ch23.ok, false, name); assert.equal(dom[name].ch23.error, e, name); };
  val("neg-zero-odd", "-0"); val("neg-zero-even", "+0"); val("neg-zero-frac", "+0");
  assert.equal(dom["neg-zero-odd"].host.value, "-0");
  val("max-normal-one", 1.7976931348623157e308); val("min-normal-one", 2.2250738585072014e-308);
  val("two-1023", 8.98846567431158e307); val("two-neg1022", 2.2250738585072014e-308);
  val("one-huge", 1); val("zero-zero", 1); val("neg-one-huge", 1);
  val("neg-two-three", -8); val("neg-two-two", 4);
  val("min-normal-half", 1.4916681462400413e-154);
  for (const n of ["string-base", "string-exp", "bool-base", "null-exp", "bigint-base", "bigint-exp"]) err(n, "TypeError");
  for (const n of ["nan-base", "nan-exp", "inf-base", "inf-exp", "zero-neg", "two-neg1023", "half-1023", "two-1024", "max-normal-two", "max-normal-10001", "min-normal-10001", "subnormal-base", "neg-two-frac", "nan-zero"]) err(n, "RangeError");
  assert.equal(dom["max-normal-sqrt"].ch23.ok, true);
  const thr = a.threshold;
  assert.equal(thr.ch23Scale, 5.4e-10);
  assert.equal(thr.hostScale, 5.4e-10);
  assert.equal(thr.ch14Scale, 5.400000000000001e-10);
  assert.equal(thr.ch23DiffersFromHost, false);
  assert.equal(thr.ch14DiffersFromHost, true);
  // Selection and event identity.
  const sel = r.selection, p = sel.probe;
  assert.deepEqual(sel.cross, { probeDigestSame: true, keyDigestChecksAll: true, ticketChecksAll: true, probeDigest: "2c40d7667f13f18752d19aabf684426893b620d577b3e0695fc8bdbc59b12372" });
  for (const v of ["22", "24", "26"]) assert.deepEqual(sel.nodeChecks[v], { keyDigestChecks: true, hashStringChecks: true, ticketMatchAll: true });
  assert.equal(p.canonical.same, true);
  assert.deepEqual(p.eventIdentity, { repeatSameEvent: true, distinctEventsSameQuarter: true, delayNoEffect: true });
  assert.ok(Object.values(p.validation).every(list => list.every(x => !x.ok)));
  assert.deepEqual(p.zeroWeight.allZero, { ok: true, value: [] });
  assert.deepEqual(p.zeroWeight.empty, { ok: true, value: [] });
  assert.deepEqual(p.zeroWeight.onePositiveCount2, { ok: true, value: ["b"] });
  assert.equal(p.zeroWeight.allZeroPress.ok, true);
  assert.equal(p.immutable, true);
  assert.deepEqual(p.boundaries, [{ target: 0, picked: "a", expected: "a" }, { target: 1, picked: "b", expected: "b" }, { target: 2, picked: "c", expected: "c" }]);
  assert.equal(p.invalidTotals.every(x => !x.ok), true);
  assert.equal(p.rejection.matches, true);
  assert.equal(p.rejection.firstWord, 2212818109);
  assert.equal(p.rejection.limit, 2147483649);
  assert.equal(p.rejection.rejectedCounter, 0);
  assert.equal(p.rejection.acceptedCounter, 2);
  assert.equal(p.rejection.got, 260488166);
  assert.equal(p.rejection.expected, 260488166);
  const tBig = sel.ticketChecks.find(t => t.total === 2147483649);
  assert.equal(tBig.samplesMatch, true);
  assert.equal(tBig.got, tBig.independent);
  assert.equal(tBig.rejection.got, tBig.rejection.expected);
  assert.equal(tBig.rejection.acceptedCounter, 2);
  assert.equal(tBig.rejection.rejectedCounter, 0);
  assert.equal(p.keys.find(k => k.name === "press-ascii").word, 1878160041);
  assert.equal(p.keys.find(k => k.name === "press-accent-cjk-emoji").word, 2527775359);
  assert.equal(p.hashStrings.find(h => h.name === "abc").digest, "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  // Browser compatibility and exact Node match.
  for (const v of ["159", "160"]) {
    const b = r.browser[v];
    assert.equal(b.oldLoad.ok, false);
    assert.match(b.oldLoad.error, /require is not defined/);
    assert.equal(b.secureContext, true); assert.equal(b.subtle, true);
    assert.equal(b.requireType, "undefined"); assert.equal(b.moduleType, "undefined");
    assert.deepEqual(b.consoleErrors, []); assert.deepEqual(b.pageErrors, []);
    assert.equal(b.webCryptoAllMatch, true);
    assert.equal(b.matchesNodeProbe, true);
    assert.equal(b.probeDigest, "2c40d7667f13f18752d19aabf684426893b620d577b3e0695fc8bdbc59b12372");
    assert.equal(b.validationErrorsAllExpected, true);
    assert.equal(b.canonical.same, true);
    assert.deepEqual(b.eventIdentity, { repeatSameEvent: true, distinctEventsSameQuarter: true, delayNoEffect: true });
    assert.deepEqual(b.keys, p.keys);
    assert.deepEqual(b.hashStrings, p.hashStrings);
    assert.equal(b.selection.press.length, p.selection.press.length);
    assert.equal(b.selection.press.every((x, i) => JSON.stringify(x) === JSON.stringify(p.selection.press[i])), true);
    assert.equal(b.selection.shift.every((x, i) => JSON.stringify(x) === JSON.stringify(p.selection.shift[i])), true);
    assert.deepEqual(b.boundaries, p.boundaries);
    assert.equal(b.rejection.matches, true);
    assert.deepEqual(b.zeroWeight, p.zeroWeight);
    assert.equal(b.immutable, true);
    assert.equal(b.schedule.slice(-2).every(x => x.result.ok === false && x.result.error === "RangeError"), true);
  }
  assert.deepEqual(r.browserCross, { identicalKeyDigests: true, identicalHashStrings: true, identicalSelections: true, bothMatchNode: true, oldBothFail: true, zeroErrors: true });
  // Careers: full-state equality across runtimes, measured changes against CH20.
  const runs = r.career.runs, cmp = r.career.comparisons;
  for (const v of [22, 24, 26]) {
    const run = runs["portable" + v];
    assert.equal(run.rule, "portable/2");
    assert.deepEqual(run.inventory, { powFiles: 8, powSites: 30, expFiles: 4, expSites: 7 });
    assert.deepEqual(run.rows.map(x => x.job.sd), [91733, 104729]);
    assert.ok(run.rows.every(x => x.job.q === 32 && /^[a-f0-9]{64}$/.test(x.digest) && x.ms > 0 && x.saveText === undefined));
  }
  assert.deepEqual(runs.portable22.rows.map(x => [x.digest, x.held, x.won, x.main, x.story]), [
    ["a74cca275ae7010750f6efeec18e3607af6787af9a21fcb1f6af35da78c3be65", 0, 1, -203263330, -1336227424],
    ["5c9203d5dae37a79f2ae9a122f1fd3b397bcc87e88fc1612e9df9a8d26ea5e2e", 1, 4, 1372809343, 1237993593]
  ]);
  const baseRows = runs.portable22.rows.map(x => [x.digest, x.held, x.won, x.lost, x.wonOffices, x.lostOffices, x.cash, x.main, x.story]);
  for (const v of [24, 26]) assert.deepEqual(runs["portable" + v].rows.map(x => [x.digest, x.held, x.won, x.lost, x.wonOffices, x.lostOffices, x.cash, x.main, x.story]), baseRows);
  for (const k of ["node22vs24", "node22vs26", "node24vs26"]) {
    assert.equal(cmp[k].digestsSame, true, k);
    assert.equal(cmp[k].outcomesSame, true, k);
    assert.ok(cmp[k].fields.every(f => f.digestSame && f.outcomeSame && f.mainSame && f.storySame), k);
  }
  for (const k of ["corrected22vsCh20Portable22", "corrected26vsCh20Portable26"]) {
    assert.equal(cmp[k].digestsSame, false, k);
    assert.equal(cmp[k].outcomesSame, true, k);
    assert.deepEqual(cmp[k].fields.map(f => [f.seed, f.digestSame, f.outcomeSame, f.mainSame, f.storySame]), [[91733, false, true, true, true], [104729, false, true, false, true]], k);
  }
  // Continuation/import exactness and tamper refusal.
  const cont = r.continuation;
  assert.equal(cont.make.from22.saveHash, "1ddffaf41a2c307b80a0527529d6f6d7a344caded3ba5a88aac697abbd460712");
  assert.equal(cont.make.from22.saveLength, 1882937);
  assert.equal(cont.make.from26.saveHash, cont.make.from22.saveHash);
  assert.equal(cont.make.from22.runtime, null);
  assert.equal(cont.make.from26.runtime, null);
  assert.deepEqual(cont.make.from22.direct.map(x => x.hash), ["a40b6120fc4788cb185e43f0390757d4acbdc353ed3c543b5987f2fc624f68d5", "1810041a1029359bb2c09822dc8f478ba7c52cc19b0c3300cefb89d2b54f9820", "6bb526bb27db212716a259f7e20d7ed75b992a4ac220c95bfb84f559dab93c1f"]);
  for (const pair of ["r22-22", "r26-26", "r22-26", "r26-22"]) {
    const row = cont.resume[pair];
    assert.equal(row.saveHash, cont.make.from22.saveHash, pair);
    assert.equal(row.loadedExact, true, pair);
    assert.equal(row.tamperRefused, true, pair);
    assert.equal(row.matchesDirect, true, pair);
  }
  assert.deepEqual(cont.crossHost, { makeHashesIdentical: true, sameImplementation: true, allExact: true });
  // Performance diagnostic structure and checksum stability.
  const arms = ["power_ch23", "power_ch14", "power_host", "select_ch23", "select_ch14_schedule"];
  for (const v of ["22", "24", "26"]) {
    const sm = r.performance.runs[v].summary;
    assert.deepEqual(Object.keys(sm.arms), arms);
    for (const k of arms) {
      assert.equal(sm.arms[k].samples.length, 5);
      assert.equal(sm.arms[k].samples.length, sm.repeats);
      assert.ok(sm.arms[k].median > 0 && sm.arms[k].min <= sm.arms[k].median && sm.arms[k].median <= sm.arms[k].max);
    }
    assert.equal(sm.pairs, 120000); assert.equal(sm.selectionEvents, 5000); assert.equal(sm.repeats, 5);
  }
  const cs0 = JSON.stringify(r.performance.runs["22"].summary.checksums);
  for (const v of ["24", "26"]) assert.equal(JSON.stringify(r.performance.runs[v].summary.checksums), cs0);
  assert.equal(r.performance.cross.checksumsSame, true);
  // Baseline separation and Windows line ending record.
  assert.deepEqual({ exit: r.baseline.gate22.exit, pass: r.baseline.gate22.pass, fail: r.baseline.gate22.fail }, { exit: 1, pass: 3, fail: 1 });
  assert.deepEqual({ exit: r.baseline.gate26.exit, pass: r.baseline.gate26.pass, fail: r.baseline.gate26.fail }, { exit: 0, pass: 4, fail: 0 });
  assert.ok(Array.isArray(r.caveats) && r.caveats.length >= 5);
}
module.exports = { validate };
