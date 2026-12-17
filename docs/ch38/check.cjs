"use strict";
// CH38 controls and evidence checks. Run with node --test docs/ch38/check.cjs.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), { createHash } = require("node:crypto");
const { root } = require("../../tools/qa/ch20-lib.cjs");
const A = require("./analyze.cjs");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
const hash = x => createHash("sha256").update(x).digest("hex");
let analyzed = null;

test("routing controls pass in Node and browser realms and match router hash", () => {
  const c = JSON.parse(read("docs/ch38/controls.json")), b = JSON.parse(read("docs/ch38/browser-controls.json"));
  assert.equal(c.passedCount, c.caseCount); assert(c.caseCount >= 50);
  assert(c.dispatcher.rejectsWithoutBackendCalls); assert.equal(c.dispatcher.legacyCalls, 1); assert.equal(c.dispatcher.portableCalls, 1);
  assert(c.dispatcher.legacyExactPayload && c.dispatcher.portableExactPayload);
  assert.equal(c.dispatcher.legacySha256, c.dispatcher.portableSha256); assert.equal(c.dispatcher.portableSha256, c.dispatcher.exactPayloadSha256);
  assert(c.activeCareer.allUntouched && c.activeCareer.backendCallsOnRejects === 0 && c.activeCareer.legacySameImportAccepted);
  assert.equal(c.activeCareer.beforeSha256, c.activeCareer.afterSha256);
  assert.equal(c.routerLfSha256, A.CURRENT_HASHES["docs/ch38/router.cjs"]);
  assert.equal(b.passedCount, b.caseCount); assert(b.caseCount >= 15);
  assert.equal(b.backendRejectCalls, 0); assert(b.validDispatch.legacyOk && b.validDispatch.portableOk);
  assert.equal(b.callsAfterValid.legacy, 2); assert.equal(b.callsAfterValid.portable, 2);
  assert(b.activeUnchanged && b.saveLegacyExact && b.savePortableRoundtrip);
  assert.equal(b.routerLfSha256, A.CURRENT_HASHES["docs/ch38/router.cjs"]);
});

test("raw CH38 receipts validate across runtimes, routes, jobs and repeats", () => {
  analyzed = A.analyze();
  assert.deepEqual(analyzed.validation, { trials: 48, node26: 32, node22: 16, jobs: 8 });
  assert.equal(analyzed.identity.protectedDiff, "");
  assert.equal(analyzed.identity.files["docs/ch38/router.cjs"], A.CURRENT_HASHES["docs/ch38/router.cjs"]);
  assert.equal(analyzed.meta.recommendation.startsWith("HOLD production enablement"), true);
  for (const tag of ["node26", "node22"]) for (const route of ["L", "P"]) for (const host of ["node", "chrome"]) {
    const r = analyzed.runtimes[tag][route][host];
    assert(r.quarters === (tag === "node26" ? 608 : 304)); assert(r.stepMs.n === r.quarters);
    if (route === "P") assert(r.cache && r.cache.calls > 0 && r.cache.hits > 0 && r.cache.evicted >= 0);
    else assert.equal(r.cache, null);
  }
});

test("tampered or incomplete CH38 receipts fail at intended controls", () => {
  const baseTrials = [...A.loadDir("docs/ch38/raw/node26"), ...A.loadDir("docs/ch38/raw/node22")];
  const mutations = [
    ["drop trial", ts => ts.pop(), /expected 48/],
    ["swap trial order", ts => {
      const jt = ts.filter(t => t.runtime === "v26.14.0" && t.job === "PA").sort((a, b) => a.at.localeCompare(b.at));
      [jt[0].at, jt[1].at] = [jt[1].at, jt[0].at];
    }, /order mismatch/],
    ["tamper P direct trace hash", ts => { const t = ts.find(t => t.route === "P"); t.node.traceHash = "0".repeat(64); }, /trace hash/],
    ["break P cross-host trace", ts => { const t = ts.find(t => t.route === "P"); t.chrome.trace[0][2] = "f".repeat(64); }, /trace hash|cross-host/],
    ["break P envelope payload binding", ts => { const t = ts.find(t => t.route === "P"); t.node.envelopes[0].payloadSha256 = "f".repeat(64); }, /payload hash/],
    ["break P continuation", ts => { const t = ts.find(t => t.route === "P"); t.toNode.trace[1][2] = "f".repeat(64); }, /trace hash/],
    ["break P reference flag", ts => { const t = ts.find(t => t.route === "P"); t.reference.crossHostEqual = false; }, /reference/],
    ["break L default plain flag", ts => { const t = ts.find(t => t.route === "L"); t.defaultSavePlain = false; }, /default save not plain/],
    ["break L baseline trace", ts => { const t = ts.find(t => t.route === "L" && t.baselineGenerated); t.baseline.node.trace[0][2] = "f".repeat(64); }, /baseline/],
    ["spoof failed trial as passed", ts => { ts[0].pass = false; }, /did not pass/],
    ["alter source identity", ts => { ts[0].identity["docs/ch33/cache.cjs"].lf = "0".repeat(64); }, /identity differs/],
    ["add cache stats to legacy", ts => { const t = ts.find(t => t.route === "L"); t.node.stats = { sin: { calls: 1 } }; }, /cache stats/],
    ["unknown job", ts => { ts[0].job = "ZZ"; }, /unknown job/],
    ["wrong browser", ts => { ts[0].browser = "159.0.0.0"; }, /unexpected browser/],
    ["missing continuation", ts => { const t = ts.find(t => t.route === "P"); t.toBrowser.trace.pop(); }, /trace length/]
  ];
  for (const [name, mutate, expect] of mutations) {
    const copy = JSON.parse(JSON.stringify(baseTrials));
    mutate(copy);
    assert.throws(() => A.validateTrials(copy, { requireComplete: true, currentIdentity: true }), expect, name);
  }
});

test("protected production, test, workflow and prior evidence paths are unchanged", () => {
  assert.equal(A.protectedDiff(), "");
  const raw = fs.readFileSync(path.join(root, "tests/career-holdout.test.js"));
  assert.equal(hash(raw), "923189ea2f7ef4c82c4110e7a7f472b53373a510198b5422745d2e3f19e32a33");
});
