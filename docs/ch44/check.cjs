"use strict";
// CH44 focused checks: published results, receipts, controls and negative receipt mutations.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path");
const root = path.join(__dirname, "..", "..");
const { validateReceipt, median, percentile, pct, seq, base } = require("./analyze.cjs");
const readJSON = f => JSON.parse(fs.readFileSync(path.join(root, f), "utf8"));

test("published pilot results validate all 36 balanced raw receipts", () => {
  const results = readJSON("docs/ch44/results.json");
  const batch = readJSON("docs/ch44/raw/_batch.json");
  assert.equal(results.meta.base, base);
  assert.equal(results.validation.receiptsChecked, 36);
  assert.equal(results.validation.protectedDiff, "");
  assert.equal(results.validation.sourceIdentityMatches, true);
  assert.deepEqual(batch.sequence, seq);
  const raw = results.rawReceipts;
  assert.equal(Object.keys(raw).length, 36);
  for (const [rel, sha] of Object.entries(raw)) {
    const buf = fs.readFileSync(path.join(root, rel));
    const crypto = require("node:crypto");
    assert.equal(crypto.createHash("sha256").update(buf).digest("hex"), sha, "raw receipt changed " + rel);
    const data = JSON.parse(buf.toString("utf8"));
    validateReceipt(rel, data, { identity: results.validation.identity });
  }
});

test("candidate preserves exact oracle, parity and continuation obligations", () => {
  const results = readJSON("docs/ch44/results.json");
  for (const host of ["node", "chrome"]) for (const job of ["PA", "AZ", "H44"]) for (const arm of ["L", "P", "O"]) {
    const g = results.groups[`${host}/${job}/${arm}`];
    assert.ok(g, "missing group " + host + job + arm);
    assert.equal(g.runs.length, 2);
    assert.equal(g.pooled.quarters, (job === "H44" ? 24 : 32) * 2);
    assert.ok(g.pooled.stepMedian > 0);
    assert.ok(g.pooled.heapMedianMiB > 0 && g.pooled.rssMedianMiB > 0);
  }
  // PA/AZ P and O must have both CH32 gold and CH35 arm-B references plus stats.
  for (const fn of fs.readdirSync(path.join(root, "docs/ch44/raw"))) {
    if (!["node", "chrome"].includes(fn)) continue;
    for (const f of fs.readdirSync(path.join(root, "docs/ch44/raw", fn))) {
      const d = readJSON("docs/ch44/raw/" + fn + "/" + f);
      if (d.arm !== "L" && d.job !== "H44") assert.equal(d.oracle.kind, "ch32-gold+ch35-armB-trace");
      if (d.arm !== "L" && d.job === "H44") assert.equal(d.oracle.kind, "fresh-portable-cross-host-reference");
      if (d.arm === "L" && d.job !== "H44") assert.equal(d.oracle.kind, "published-ch38-legacy-trace");
      if (d.arm === "L" && d.job === "H44") assert.equal(d.oracle.kind, "fresh-per-host-legacy-baseline");
      assert.deepEqual(d.continuation.trace, d.direct.trace.slice(16, 20));
    }
  }
});

test("comparisons match receipts and report the candidate outcome vs P and L", () => {
  const r = readJSON("docs/ch44/results.json");
  for (const cell of r.comparisons) {
    const g = arm => r.groups[`${cell.host}/${cell.job}/${arm}`].pooled;
    const L = g("L"), P = g("P"), O = g("O");
    assert.equal(cell.P_vs_L.stepMeanPct, pct(L.stepMean, P.stepMean));
    assert.equal(cell.O_vs_P.stepMeanPct, pct(P.stepMean, O.stepMean));
    assert.equal(cell.O_vs_L.stepMeanPct, pct(L.stepMean, O.stepMean));
    assert.ok(cell.P_vs_L.stepMeanPct > 0, "P expected slower than L in pilot");
  }
  // FIFO retained slightly more sin hits, but the measured candidate was slower
  // than P in every cell; results must state that honestly rather than hide it.
  assert.ok(r.cache.O.node.sin.hits > r.cache.P.node.sin.hits, "FIFO cache should retain more sin hits");
  assert.ok(r.cache.O.chrome.sin.hits >= r.cache.P.chrome.sin.hits, "FIFO cache should not lose sin hits");
  assert.ok(r.comparisons.every(c => c.O_vs_P.stepMeanPct > 0), "pilot outcome changed; update report and check deliberately");
});

test("negative receipt mutations are rejected", () => {
  const results = readJSON("docs/ch44/results.json");
  const rel = "docs/ch44/raw/node/PA-O-3.json";
  const good = readJSON(rel);
  validateReceipt(rel, good, { identity: results.validation.identity });
  const bad1 = JSON.parse(JSON.stringify(good)); bad1.pass = false;
  assert.throws(() => validateReceipt(rel, bad1, { identity: results.validation.identity }));
  const bad2 = JSON.parse(JSON.stringify(good)); bad2.direct.trace[5][2] = "0".repeat(64);
  assert.throws(() => validateReceipt(rel, bad2, { identity: results.validation.identity }));
  const bad3 = JSON.parse(JSON.stringify(good)); bad3.continuation.trace[0][2] = "f".repeat(64);
  assert.throws(() => validateReceipt(rel, bad3, { identity: results.validation.identity }));
  const bad4 = JSON.parse(JSON.stringify(good)); bad4.direct.traceHash = "0".repeat(64);
  assert.throws(() => validateReceipt(rel, bad4, { identity: results.validation.identity }));
  const bad5 = JSON.parse(JSON.stringify(good)); bad5.identity["docs/ch44/run.cjs"].lf = "0".repeat(64);
  assert.throws(() => validateReceipt(rel, bad5, { identity: results.validation.identity }));
});

test("controls prove bit-exact candidate functions and bounded caches", () => {
  const c = readJSON("docs/ch44/controls.json");
  assert.equal(c.math.failures, 0);
  assert.ok(c.math.compared > 28000);
  assert.ok(c.cache.optPeak <= 4096);
  assert.ok(c.power.stats.peak <= 64);
  assert.ok(c.router.compared >= 100);
  assert.ok(median([1, 2, 3]) === 2 && percentile([1, 2, 3], 0.95) === 3 && pct(10, 8) === -20);
});
