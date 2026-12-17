"use strict";
const { test } = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const { root, gateHashes, hashFile } = require("./ch20-lib.cjs");
const api = require("./ch23/rules.cjs"), ch14 = require("./ch14/rules.cjs"), vectors = require("./ch23/vectors.cjs"), probe = require("./ch23/probe.cjs");
const resultsPath = process.env.CH23_RESULTS || path.join(root, "docs/ch23/results.json");
const nodeHash = x => crypto.createHash("sha256").update(x).digest("hex");
const rulesSrc = fs.readFileSync(path.join(__dirname, "ch23/rules.cjs"), "utf8");

test("corrected rules module is self-contained UMD and synchronous for browser use", () => {
  assert.equal(api.version, "ch23-rules/2");
  assert.equal(api.keyDomain, "republic-portable-lottery/2");
  const codeOnly = rulesSrc.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  for (const banned of ["require(", "node:", "process.", "crypto.subtle", "TextEncoder", "WebCrypto"]) {
    assert.equal(codeOnly.includes(banned), false, "unexpected Node/browser dependency: " + banned);
  }
  assert.match(rulesSrc, /root\.RepublicPortableRules = api/);
  assert.match(rulesSrc, /function hash\(str\)/);
  for (const h of vectors.hashStrings) assert.equal(api.hash(h.value), nodeHash(h.value), h.name);
  for (const k of vectors.keyVectors) assert.equal(api.hash(api.encodeKey(k.key)), nodeHash(api.encodeKey(k.key)), k.name);
  // Typed encoding cannot collide between strings and integers or delimiter-bearing strings.
  assert.notEqual(api.encodeKey([2, 1]), api.encodeKey([2, "1"]));
  assert.notEqual(api.encodeKey([2, "a|s1:b"]), api.encodeKey([2, "a", "b"]));
  assert.equal(api.encodeKey([2, -0]), api.encodeKey([2, 0]));
});

test("corrected arithmetic handles confirmed domain and accuracy weaknesses", () => {
  const p = api.power;
  assert.equal(p(2, 10), 1024); assert.equal(p(10, 3), 1000); assert.equal(p(27, 1 / 3), 3);
  assert.equal(p(0, 0), 1); assert.equal(p(1, 1e308), 1); assert.equal(p(0, 2), 0); assert.equal(p(1e-150, 2), 1e-300);
  assert.equal(p(2 ** -1022, 1), 2 ** -1022); assert.equal(p(2, -1022), 2 ** -1022); assert.equal(p(2, 1023), 2 ** 1023);
  const max = (2 - 2 ** -52) * 2 ** 1023, min = 2 ** -1022;
  assert.equal(p(max, 1), max); assert.equal(p(min, 1), min);
  assert.ok(Object.is(p(-0, 3), -0)); assert.ok(Object.is(p(-0, 2), 0)); assert.ok(Object.is(p(-0, .5), 0));
  assert.equal(p(-2, 3), -8); assert.equal(p(-2, 2), 4); assert.equal(p(-.5, -3), -8); assert.equal(p(-1, 1e308), 1);
  const hostWorst = Math.pow(3.1779025153841164e307, .6);
  assert.equal(p(3.1779025153841164e307, .6), hostWorst);
  assert.equal(p(.4, 72), Math.pow(.4, 72));
  // Close boundary case from CH20 is now equal to host, unlike CH14.
  assert.equal(p(.003, 3) * .02, Math.pow(.003, 3) * .02);
  assert.notEqual(ch14.power(.003, 3) * .02, Math.pow(.003, 3) * .02);
  // Invalid types and values fail explicitly.
  for (const [args, err] of [
    [["2", 2], "TypeError"], [[2, "2"], "TypeError"], [[true, 2], "TypeError"], [[2, null], "TypeError"],
    [[2n, 2], "TypeError"], [[NaN, 2], "RangeError"], [[2, NaN], "RangeError"], [[Infinity, 2], "RangeError"],
    [[2, Infinity], "RangeError"], [[0, -1], "RangeError"], [[-2, .5], "RangeError"], [[min / 2, 1], "RangeError"],
    [[2, -1023], "RangeError"], [[.5, 1023], "RangeError"], [[2, 1024], "RangeError"], [[max, 2], "RangeError"],
    [[max, 1.0001], "RangeError"], [[NaN, 0], "RangeError"]
  ]) assert.throws(() => p(...args), e => e.name === err, String(args.map(String)));
  // Schedule remains bounded and stable.
  const items = [{ id: "b" }, { id: "a" }, { id: "c" }];
  assert.deepEqual(api.schedule(items, () => 0).map(x => x.id), ["b", "a", "c"]);
  assert.deepEqual(items.map(x => x.id), ["b", "a", "c"]);
  assert.equal(api.schedule(Array.from({ length: 63 }, (_, i) => i), (a, b) => a - b).length, 63);
  assert.throws(() => api.schedule(Array.from({ length: 64 }, (_, i) => i), (a, b) => a - b), RangeError);
  assert.throws(() => api.schedule(Array.from({ length: 65 }, (_, i) => i), (a, b) => a - b), RangeError);
});

test("event identity and selection validation fail closed with canonical typed keys", () => {
  const p = probe.run(api, vectors);
  assert.equal(p.canonical.same, true);
  assert.deepEqual(p.eventIdentity, { repeatSameEvent: true, distinctEventsSameQuarter: true, delayNoEffect: true });
  assert.ok(Object.values(p.validation).every(list => list.every(x => !x.ok)), "all invalid inputs must throw");
  for (const x of p.validation.invalidSeeds) assert.equal(x.ok, false);
  for (const x of p.validation.invalidRules) assert.equal(x.ok, false);
  for (const x of p.validation.invalidPress) assert.equal(x.ok, false);
  for (const x of p.validation.invalidShift) assert.equal(x.ok, false);
  assert.deepEqual(p.zeroWeight.allZero, { ok: true, value: [] });
  assert.deepEqual(p.zeroWeight.empty, { ok: true, value: [] });
  assert.deepEqual(p.zeroWeight.onePositiveCount2, { ok: true, value: ["b"] });
  assert.equal(p.zeroWeight.allZeroPress.ok, true);
  assert.equal(p.immutable, true);
  assert.deepEqual(p.boundaries, [{ target: 0, picked: "a", expected: "a" }, { target: 1, picked: "b", expected: "b" }, { target: 2, picked: "c", expected: "c" }]);
  assert.equal(p.invalidTotals.every(x => !x.ok), true);
  assert.equal(p.rejection.matches, true); assert.equal(p.rejection.firstWord >= p.rejection.limit, true); assert.equal(p.rejection.rejectedCounter, 0); assert.ok(p.rejection.acceptedCounter >= 1);
  // Independent Node crypto ticket comparison over the same encoded keys.
  const word = (key, c) => parseInt(nodeHash(api.encodeKey([...key, c])).slice(0, 8), 16);
  function indep(key, total) {
    const limit = Math.floor(2 ** 32 / total) * total;
    for (let c = 0; c < 64; c++) { const w = word(key, c); if (w < limit) return w % total; }
    throw Error("counter exhausted");
  }
  for (const total of [1, 3, 257, 2 ** 31 + 1, 2 ** 32 - 1, 2 ** 32]) {
    const key = [2, 91733, "ticket", total];
    assert.equal(api.ticket(key, total), indep(key, total), "total " + total);
  }
  for (const total of [0, -1, 1.5, NaN, Infinity, 2 ** 32 + 1, "3", null]) assert.throws(() => api.ticket([2, 1, "x"], total));
});

const { validate } = require("./ch23/validate.cjs");
test("published CH23 evidence passes integrity, cross-runtime and browser invariants", () => {
  const r = JSON.parse(fs.readFileSync(resultsPath, "utf8"));
  validate(r);
  for (const f of ["baseline/gate22.log", "baseline/gate26.log"]) {
    const p = path.join(root, "docs/ch23", f);
    assert.ok(fs.existsSync(p), f);
    assert.ok(fs.readFileSync(p, "utf8").length > 50, f);
  }
});
test("negative controls reject altered, mislabeled and relaxed CH23 evidence", () => {
  const base = JSON.parse(fs.readFileSync(resultsPath, "utf8"));
  const damages = [
    r => { r.report = "wrong"; },
    r => { r.branch = "main"; },
    r => { r.sourceBase = "0".repeat(40); },
    r => { r.meta.sourceUnchanged = false; },
    r => { r.meta.gate.raw = r.meta.gate.lf; },
    r => { r.meta.candidate.rulesSha256 = "0".repeat(64); },
    r => { r.meta.nodes["22"].version = "v26.14.0"; },
    r => { r.meta.chromium["160"].version = "159.0.8154.6"; },
    r => { r.arithmetic.cross.ch23DigestSame = false; },
    r => { r.arithmetic.accuracy22.generated.ch20Pairs = 3907; },
    r => { r.arithmetic.accuracy22.stats.ch20Subset.ch23.max = 2.103; },
    r => { r.arithmetic.accuracy22.stats.ch20Subset.ch23.gtOne = 1; },
    r => { r.arithmetic.accuracy22.stats.ch20Subset.ch14.max = 0.5; },
    r => { r.arithmetic.accuracy22.edgeFailures.push({ x: 2, y: 3, error: "RangeError" }); },
    r => { r.arithmetic.accuracy22.stats.referenceStability.prec100max = 2; },
    r => { r.arithmetic.accuracy22.threshold.ch23DiffersFromHost = true; },
    r => { r.arithmetic.accuracy22.threshold.ch14DiffersFromHost = false; },
    r => { r.arithmetic.accuracy22.domain.find(d => d.name === "neg-zero-odd").ch23.value = "+0"; },
    r => { r.arithmetic.accuracy22.domain.find(d => d.name === "max-normal-one").ch23.ok = false; },
    r => { r.arithmetic.accuracy22.domain.find(d => d.name === "bigint-base").ch23.error = "RangeError"; },
    r => { r.selection.cross.probeDigestSame = false; },
    r => { r.selection.probe.canonical.same = false; },
    r => { r.selection.probe.eventIdentity.repeatSameEvent = false; },
    r => { r.selection.probe.validation.invalidPress[0].ok = true; },
    r => { r.selection.probe.zeroWeight.onePositiveCount2.value = ["a", "b"]; },
    r => { r.selection.probe.boundaries[0].picked = "b"; },
    r => { r.selection.probe.rejection.matches = false; },
    r => { r.selection.ticketChecks.find(t => t.total === 2147483649).rejection.expected = 1; },
    r => { r.browser["159"].matchesNodeProbe = false; },
    r => { r.browser["160"].oldLoad.ok = true; },
    r => { r.browser["160"].consoleErrors.push("error"); },
    r => { r.browserCross.bothMatchNode = false; },
    r => { r.browser["159"].keys[0].word = 1; },
    r => { r.browser["160"].validationErrorsAllExpected = false; },
    r => { r.career.comparisons.node22vs26.digestsSame = false; },
    r => { r.career.runs.portable24.rows[0].digest = "0".repeat(64); },
    r => { r.career.comparisons.corrected22vsCh20Portable22.fields[1].mainSame = true; },
    r => { r.continuation.crossHost.makeHashesIdentical = false; },
    r => { r.continuation.resume["r22-26"].loadedExact = false; },
    r => { r.continuation.resume["r22-26"].tamperRefused = false; },
    r => { r.performance.cross.checksumsSame = false; },
    r => { r.performance.runs["24"].summary.checksums.power_ch23 += 1; },
    r => { r.baseline.gate22.pass = 4; },
    r => { r.baseline.gate26.exit = 1; },
    r => { r.caveats = []; }
  ];
  for (const damage of damages) {
    const d = JSON.parse(JSON.stringify(base));
    damage(d);
    assert.throws(() => validate(d), "mutation not rejected: " + damage.toString());
  }
  assert.equal(damages.length, 45);
});
