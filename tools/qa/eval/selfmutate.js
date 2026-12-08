#!/usr/bin/env node
"use strict";
// Mutation test of the evaluator itself. Each mutant breaks one safeguard of the evaluation or evidence code; the test files are then run and the mutant is "killed" only if at
// least one test fails. A surviving mutant is a safeguard no test would miss. Sources are restored in all cases.   node tools/qa/eval/selfmutate.js [--only=id]
const fs = require("node:fs"), path = require("node:path"), cp = require("node:child_process");
const DIR = __dirname, TESTS = path.resolve(DIR, "../../../tests");
const M = [
  ["protocol.js", "orientation-never-reversed", `for (const orientation of ["ab", "ba"])`, `for (const orientation of ["ab"])`],
  ["protocol.js", "reverse-not-mapped-back", `choice === "first" ? (orientation === "ab" ? "a" : "b")`, `choice === "first" ? "a"`],
  ["protocol.js", "second-not-mapped-back", `choice === "second" ? (orientation === "ab" ? "b" : "a")`, `choice === "second" ? "b"`],
  ["protocol.js", "blind-file-names-keep-source", `"t" + trial.trial + "-" + n + ".png"`, `path.basename(side.file)`],
  ["protocol.js", "repeats-ignored", `for (let repeat = 0; repeat < repeats; repeat++) base.push`, `for (let repeat = 0; repeat < 1; repeat++) base.push`],
  ["protocol.js", "invalid-answer-accepted", `if (!raw || typeof raw !== "object" || !CHOICES.includes(raw.choice)) return { choice: "invalid", region: "" };`, `if (!raw || typeof raw !== "object") return { choice: "invalid", region: "" }; if (!CHOICES.includes(raw.choice)) return { choice: "same", region: "" };`],
  ["protocol.js", "judge-exception-counts-as-same", `result = { choice: "invalid", region: "", error:`, `result = { choice: "same", region: "", error:`],
  ["protocol.js", "bias-hidden", `bias: pickable.length ? +(firstPicks / pickable.length - 0.5).toFixed(4) : null`, `bias: 0`],
  ["protocol.js", "identical-ceiling-removed", `identicalCeiling: 0.1`, `identicalCeiling: 1`],
  ["protocol.js", "accuracy-floor-removed", `accuracyFloor: 0.8`, `accuracyFloor: 0`],
  ["protocol.js", "small-control-sets-pass", `minControl: 10`, `minControl: 0`],
  ["protocol.js", "abstention-ignored", `abstentionCeiling: 0.3`, `abstentionCeiling: 1.1`],
  ["protocol.js", "invalid-answers-tolerated", `invalidCeiling: 0.05`, `invalidCeiling: 1.1`],
  ["protocol.js", "consistency-floor-removed", `consistencyFloor: 0.8`, `consistencyFloor: 0`],
  ["dataset.js", "disjointness-disabled", `function assertDisjoint(dev, held, { nearDuplicate = 0.8 } = {}) {`, `function assertDisjoint(dev, held, { nearDuplicate = 0.8 } = {}) { return;`],
  ["stats.js", "wilson-interval-too-narrow", `const p = k / n, d = 1 + z * z / n, c = (p + z * z / (2 * n)) / d, s = z * Math.sqrt(`, `const p = k / n, d = 1 + z * z / n, c = (p + z * z / (2 * n)) / d, s = 0.3 * z * Math.sqrt(`],
  ["stats.js", "rule-of-three-wrong", `if (k === 0) return +(1 - Math.pow(alpha, 1 / n)).toFixed(4);`, `if (k === 0) return +(1 - Math.pow(alpha, 1 / n) / 2).toFixed(4);`],
  ["stats.js", "binomial-test-one-sided", `if (q <= pk * (1 + 1e-9)) s += q;`, `if (i >= k) s += q;`],
  ["dataset.js", "burn-ledger-ignored", `if (other) throw Error("Held-out set "`, `if (false) throw Error("Held-out set "`],
  ["dataset.js", "dev-split-admitted", `if (manifest.split !== "heldout") throw`, `if (false) throw`],
  ["dataset.js", "near-duplicates-allowed", `jaccard(w, d) >= nearDuplicate`, `jaccard(w, d) >= 2`],
  ["evidence-gate.js", "revision-not-compared", `if (doc.revision !== revision) add("E-REVISION"`, `if (false) add("E-REVISION"`],
  ["evidence-gate.js", "hash-not-compared", `else if (sha256(buf) !== expected) add("E-HASH"`, `else if (false) add("E-HASH"`],
  ["evidence-gate.js", "incomplete-coverage-accepted", `if (cov.complete !== true) add("E-INCOMPLETE"`, `if (false) add("E-INCOMPLETE"`],
  ["evidence-gate.js", "stale-evidence-accepted", `now - started > maxAgeHours`, `false && now - started > maxAgeHours`],
  ["evidence-gate.js", "package-hash-not-compared", `if (r.runtimeSha256 !== d.package.r`, `if (false && r.runtimeSha256 !== d.package.r`],
  ["evidence-gate.js", "png-not-validated", `try { const info = pngInfo(buf);`, `try { const info = { w: 1440, h: 900 };`],
];
// crash safety: the original of a file being mutated is kept beside it; a killed run is repaired the next time this starts
for (const f of fs.readdirSync(DIR).filter(f => f.endsWith(".selfmutate-orig"))) { fs.copyFileSync(path.join(DIR, f), path.join(DIR, f.replace(".selfmutate-orig", ""))); fs.unlinkSync(path.join(DIR, f)); console.error("repaired " + f.replace(".selfmutate-orig", "") + " from an interrupted run"); }
const only = (process.argv.find(a => a.startsWith("--only=")) || "").slice(7);
const run = () => { const r = cp.spawnSync(process.execPath, ["--test", path.join(TESTS, "qa-eval.test.js")], { encoding: "utf8", timeout: 180000 }); return { failed: r.status !== 0, tail: (r.stdout || "").split("\n").filter(l => /^# (pass|fail)|^not ok/.test(l)).slice(0, 4) }; };
const results = [];
const base = run(); if (base.failed) { console.error("The unmutated tests already fail; refusing to mutate.", base.tail); process.exit(2); }
for (const [file, id, from, to] of M) {
  if (only && id !== only) continue;
  const p = path.join(DIR, file), src = fs.readFileSync(p, "utf8"), n = src.split(from).length - 1;
  if (n !== 1) { results.push({ file, id, status: "MUTANT-INVALID", detail: from.slice(0, 50) + " occurs " + n + " times" }); continue; }
  try { fs.writeFileSync(p + ".selfmutate-orig", src); fs.writeFileSync(p, src.replace(from, () => to)); const r = run(); results.push({ file, id, status: r.failed ? "killed" : "SURVIVED", detail: r.tail.filter(l => l.startsWith("not ok")).slice(0, 2).join(" | ") }); }
  finally { fs.writeFileSync(p, src); fs.rmSync(p + ".selfmutate-orig", { force: true }); }
}
const bad = results.filter(r => r.status !== "killed");
console.log(JSON.stringify({ mutants: results.length, killed: results.length - bad.length, survived: bad.filter(r => r.status === "SURVIVED").length, invalid: bad.filter(r => r.status === "MUTANT-INVALID").length, results }, null, 1));
process.exitCode = bad.length ? 1 : 0;
