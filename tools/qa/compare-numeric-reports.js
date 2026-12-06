"use strict";
// Compare two JSON reports produced by the same tool under different library versions (issue #65: dependency upgrade evidence).
// Strings, booleans and structure must match exactly (a flipped decision is a behaviour change); numbers may differ by --tol.
// Keys that legitimately vary between runs (timings, timestamps, revisions, library versions) are ignored.
// --require=a,b makes the comparison fail unless every listed top-level key is a non-empty array/object in BOTH reports, so two runs that stopped
// before producing the compared section cannot "match" by both being empty or both carrying the same error.
// Usage: node tools/qa/compare-numeric-reports.js A.json B.json [--tol=0.002] [--require=validation,candidates] [--out=report.json]
const fs = require("node:fs");
const IGNORE = /(^|\.)(seconds|elapsed\w*|duration\w*|\w*Ms|\w*At|commit|revision|environment|versions?|torch\w*|transformers\w*)(\.|\[|$)/i;
function compare(a, b, tol = 0.002, require = []) {
  const diffs = [], stat = { numbers: 0, strings: 0, maxAbs: 0, worst: null };
  (function walk(x, y, p) {
    if (IGNORE.test(p)) return;
    if (typeof x === "number" && typeof y === "number") { stat.numbers++; const d = Math.abs(x - y); if (d > stat.maxAbs) { stat.maxAbs = d; stat.worst = p; } if (!(d <= tol)) diffs.push({ path: p, a: x, b: y, kind: "number" }); return; } // `!(d <= tol)`, not `d > tol`: a NaN difference (NaN or a non-finite value on one side) is a difference, never a pass
    if (Array.isArray(x) && Array.isArray(y)) { if (x.length !== y.length) diffs.push({ path: p, a: "length " + x.length, b: "length " + y.length, kind: "length" }); for (let i = 0; i < Math.min(x.length, y.length); i++) walk(x[i], y[i], p + "[" + i + "]"); return; }
    if (x && y && typeof x === "object" && typeof y === "object") { if (Array.isArray(x) !== Array.isArray(y)) { diffs.push({ path: p, a: Array.isArray(x) ? "array" : "object", b: Array.isArray(y) ? "array" : "object", kind: "type" }); return; } for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) { if (!(k in x) || !(k in y)) { if (!IGNORE.test(p ? p + "." + k : k)) diffs.push({ path: p ? p + "." + k : k, a: k in x ? "present" : "missing", b: k in y ? "present" : "missing", kind: "key" }); } else walk(x[k], y[k], p ? p + "." + k : k); } return; }
    stat.strings++; if (x !== y) diffs.push({ path: p, a: x, b: y, kind: typeof x === typeof y ? "value" : "type" });
  })(a, b, "");
  const missing = [];
  for (const k of require) for (const [side, r] of [["A", a], ["B", b]]) { const v = r && r[k]; if (!v || typeof v !== "object" || !Object.keys(v).length) missing.push(`${k} is missing or empty in report ${side}`); }
  return { ...stat, tol, differences: diffs.length, diffs: diffs.slice(0, 50), missing, equivalent: diffs.length === 0 && missing.length === 0 && stat.numbers + stat.strings > 0 };
}
if (require.main === module) {
  const [fa, fb] = process.argv.slice(2).filter(x => !x.startsWith("--")), opt = Object.fromEntries(process.argv.filter(x => x.startsWith("--")).map(x => x.slice(2).split("=")));
  const A = JSON.parse(fs.readFileSync(fa, "utf8")), B = JSON.parse(fs.readFileSync(fb, "utf8")), r = compare(A, B, opt.tol ? +opt.tol : 0.002, opt.require ? opt.require.split(",") : []);
  r.reports = { A: { status: A.status, error: A.error || null }, B: { status: B.status, error: B.error || null } };
  if (opt.out) fs.writeFileSync(opt.out, JSON.stringify(r, null, 2) + "\n");
  console.log(JSON.stringify({ equivalent: r.equivalent, numbers: r.numbers, strings: r.strings, maxAbsDifference: r.maxAbs, at: r.worst, differences: r.differences, missing: r.missing, reports: r.reports }, null, 1));
  if (!r.equivalent) { console.log(JSON.stringify(r.diffs.slice(0, 10), null, 1)); process.exitCode = 1; }
}
module.exports = { compare };
