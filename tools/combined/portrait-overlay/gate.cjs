"use strict";
// Fail-closed gate for portrait overlay qualification receipts. Mirrors #420 gate semantics
// and adds V11 save round-trip, actual pid75 and optional overlay activation checks.
// Usage: node tools/combined/portrait-overlay/gate.cjs <receipt.json> [--expect-overlay] [--out verdict.json]
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const EXPECTED = new Set();
for (const [st, pt, sd] of [["OH", "D", 7], ["OH", "R", 19], ["TX", "R", 43], ["TX", "D", 55], ["CA", "D", 17], ["CA", "R", 71], ["NE", "R", 43], ["AL", "D", 95]]) for (const q of [0, 1]) EXPECTED.add(`${st}|${pt}|${sd}|${q}`);
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
function arg(name) { const i = process.argv.indexOf("--" + name); return i > 0 ? process.argv[i + 1] : null; }
const flag = name => process.argv.includes("--" + name);
function gate(r, opts = {}) {
  const findings = [], errors = [], seen = new Set();
  let tot = 0, paint = 0;
  try {
    if (!r || !Array.isArray(r.errors) || r.errors.length) throw Error("browser/qualification errors");
    if (!Array.isArray(r.rows)) throw Error("invalid rows");
    if (r.summary?.packageReceipt?.files !== undefined && r.summary.packageReceipt.files < 852) throw Error("package snapshot too small");
    for (const row of r.rows) {
      const key = `${row.st}|${row.pt}|${row.sd}|${row.q}`;
      if (!EXPECTED.has(key) || seen.has(key)) throw Error("unexpected or duplicate case: " + key);
      seen.add(key);
      for (const k of ["rows", "painted", "decoded", "duplicateFiles", "sharedPeople", "fallbackVisible", "fallbackRoster", "library", "assigned"]) {
        if (!Number.isInteger(row[k]) || row[k] < 0) throw Error(`invalid count ${k} for ${key}`);
      }
      if (!(row.rows > 0 && row.decoded <= row.painted && row.painted <= row.rows)) throw Error("invalid cardinality: " + key);
      if (!Array.isArray(row.metadataIncompatible)) throw Error("invalid metadata receipt: " + key);
      if (row.overlayLoaded === undefined) throw Error("missing overlay status: " + key);
      const sr = row.saveRoundTrip;
      if (!sr || typeof sr.loaded !== "boolean" || typeof sr.exactText !== "boolean" || typeof sr.recordsKept !== "boolean") throw Error("missing save round-trip evidence: " + key);
      if (opts.expectOverlay) {
        if (row.overlayLoaded !== 36 || row.overlayIds !== 36) throw Error("overlay not active: " + key);
        if (row.pid75 !== true) throw Error("actual pid75 not active: " + key);
        if (row.library !== 184) throw Error(`expected V11+overlay library 184, got ${row.library} for ${key}`);
      }
      tot += row.rows; paint += row.painted;
      const bad = row.painted !== row.rows || row.decoded !== row.painted || row.fallbackVisible !== 0 ||
        row.duplicateFiles !== 0 || row.sharedPeople !== 0 || row.metadataIncompatible.length !== 0 ||
        !sr.loaded || !sr.exactText || !sr.recordsKept || row.pid75 !== true;
      if (bad) findings.push({
        fixture: [row.st, row.pt, row.sd, row.q], rows: row.rows, painted: row.painted, decoded: row.decoded,
        fallback: row.rows - row.painted, duplicateFiles: row.duplicateFiles, sharedPeople: row.sharedPeople,
        metadataIncompatible: row.metadataIncompatible, saveRoundTrip: { loaded: sr.loaded, exactText: sr.exactText, recordsKept: sr.recordsKept }, pid75: row.pid75
      });
    }
    if (seen.size !== EXPECTED.size) throw Error("missing case");
  } catch (e) { errors.push(String(e && e.message || e)); }
  return {
    schema: "republic.portrait-overlay.verdict/1",
    complete: errors.length === 0,
    coverageClear: errors.length === 0 && findings.length === 0,
    rows: tot, painted: paint, cases: seen.size,
    fallbackVisible: r?.rows ? r.rows.reduce((a, x) => a + (x.rows - x.painted), 0) : null,
    findings, errors, humanVisualReviewRequired: true, releaseAccepted: false,
    expectOverlay: !!opts.expectOverlay
  };
}
function controls(r, opts) {
  const good = JSON.parse(JSON.stringify(r));
  if (opts.expectOverlay) for (const x of good.rows) {
    x.painted = x.decoded = x.rows; x.fallbackVisible = 0; x.fallbackRoster = 0; x.duplicateFiles = 0; x.sharedPeople = 0;
    x.metadataIncompatible = []; x.overlayLoaded = 36; x.overlayIds = 36; x.library = 184; x.pid75 = true;
    x.saveRoundTrip.loaded = x.saveRoundTrip.exactText = x.saveRoundTrip.recordsKept = true;
  } else for (const x of good.rows) {
    x.painted = x.decoded = x.rows; x.fallbackVisible = 0; x.fallbackRoster = 0; x.duplicateFiles = 0; x.sharedPeople = 0;
    x.metadataIncompatible = []; x.pid75 = true;
    x.saveRoundTrip.loaded = x.saveRoundTrip.exactText = x.saveRoundTrip.recordsKept = true;
  }
  if (!gate(good, opts).coverageClear) throw Error("synthetic positive control did not clear gate");
  const tests = [];
  const muts = [
    ["missing case", x => x.rows.pop()],
    ["duplicate case", x => x.rows.push(x.rows[0])],
    ["missing paint", x => x.rows[0].painted = x.rows[0].rows - 1],
    ["failed decode", x => x.rows[0].decoded = x.rows[0].decoded - 1],
    ["duplicate file", x => x.rows[0].duplicateFiles = 1],
    ["shared identity", x => x.rows[0].sharedPeople = 1],
    ["metadata mismatch", x => x.rows[0].metadataIncompatible = [{ id: 1 }]],
    ["invalid counts", x => x.rows[0].rows = true],
    ["browser error", x => x.errors.push("bad")],
    ["save text mismatch", x => x.rows[0].saveRoundTrip.exactText = false],
    ["save record mismatch", x => x.rows[0].saveRoundTrip.recordsKept = false],
    ["pid75 inactive", x => x.rows[0].pid75 = false]
  ];
  if (opts.expectOverlay) muts.push(["overlay inactive", x => x.rows[0].overlayLoaded = 0], ["wrong library", x => x.rows[0].library = 148]);
  for (const [label, mut] of muts) {
    const t = JSON.parse(JSON.stringify(good)); mut(t);
    if (gate(t, opts).coverageClear) throw Error("negative control passed gate: " + label);
    tests.push(label);
  }
  return tests;
}
if (require.main === module) {
  const r = JSON.parse(fs.readFileSync(path.resolve(process.argv[2]), "utf8"));
  const opts = { expectOverlay: flag("expect-overlay") };
  const v = gate(r, opts);
  try { v.negativeControls = controls(r, opts); } catch (e) { v.complete = false; v.negativeControlError = String(e && e.message || e); }
  const out = arg("out");
  if (out) { fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true }); fs.writeFileSync(out, JSON.stringify(v, null, 2) + "\n"); }
  console.log(JSON.stringify(v, null, 2));
  if (!v.coverageClear || v.negativeControlError) process.exitCode = 1;
}
module.exports = { gate, controls, EXPECTED };
