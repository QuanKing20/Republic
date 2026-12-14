#!/usr/bin/env node
"use strict";
// Targeted mutation testing: plant one small defect at a time in a module and check that a named test file fails.
// A mutant that survives is a missing assertion, not a passing test. The source is restored after every run and the
// file's digest is checked, so an interrupted run cannot leave a mutated tree behind.
//   node tools/dev/mutations.js [--only=id,id] [--out=qa-report/toolkit]
// Writes qa-report/toolkit/mutations.{json,md} and exits 1 if any mutant survives.
const fs = require("node:fs"), path = require("node:path"), cp = require("node:child_process"), { createHash } = require("node:crypto");
const ROOT = path.resolve(__dirname, "../..");
const sha = b => createHash("sha256").update(b).digest("hex");
const args = process.argv.slice(2), opt = Object.fromEntries(args.filter(a => a.startsWith("--")).map(a => { const [k, v] = a.slice(2).split("="); return [k, v === undefined ? true : v]; }));

// Each mutant says what it breaks. A mutant is killed when the test file exits non-zero.
const MUTANTS = [
  { id: "digest-off", file: "tools/dev/eval/provenance.js", test: "tests/dev-toolkit-evidence.test.js", why: "the record no longer has to match its own digest", find: "if (record.digest !== digestOf(record.cases))", replace: "if (false)" },
  { id: "expected-dropped", file: "tools/dev/eval/provenance.js", test: "tests/dev-toolkit-evidence.test.js", why: "an expected file does not have to be in the commit", find: "for (const f of c.expected) if (!r.changed.includes(f)) throw", replace: "for (const f of c.expected) if (false) throw" },
  { id: "sha-swapped", file: "tools/dev/eval/provenance.js", test: "tests/dev-toolkit-evidence.test.js", why: "a case may name a different commit than its record", find: "if (r.sha !== c.sha) throw", replace: "if (false) throw" },
  { id: "coverage-unchecked", file: "tools/dev/eval/provenance.js", test: "tests/dev-toolkit-evidence.test.js", why: "a record may cover only some cases", find: "|| record.cases.length !== set.cases.length", replace: "" },
  { id: "missing-never-reported", file: "tools/dev/eval/provenance.js", test: "tests/dev-toolkit-evidence.test.js", why: "git mode silently accepts a shallow checkout", find: "/ commit \\d+$/", replace: "/ never-matches \\d+$/" },
  { id: "path-unchecked", file: "tools/dev/eval/provenance.js", test: "tests/dev-toolkit-evidence.test.js", why: "any string passes as a changed path", find: "if (!/^(?!\\/)(?!.*\\.\\.)(?!.*\\\\)[^<>:\"|?*\\u0000-\\u001f]+$/.test(f)) throw", replace: "if (false) throw" },

  // ---- critical systems (desktop readiness, 2026-12-14): an election, a chamber procedure and the save format.
  // Each one is a single defect a player would notice only after it changed a result, a bill or a save.
  { id: "electoral-share-unclamped", group: "systems", file: "src/contest.js", test: "tests/election-integrity.test.js", why: "a vote share can fall outside 0.5-99.5% instead of being held inside it", find: "d=cl(T.x.sh,.5,99.5)", replace: "d=T.x.sh" },
  { id: "winner-never-democrat", group: "systems", file: "src/contest.js", test: "tests/election-integrity.test.js", why: "the placings no longer produce a Democratic winner when the Democrat leads", find: 'V.I>V.D&&V.I>V.R?"I":V.D>V.R?"D":"R"', replace: 'V.I>V.D&&V.I>V.R?"I":"R"' },
  { id: "suspension-majority", group: "systems", file: "src/congress.js", test: "tests/m16c.test.js", why: "suspension of the rules passes on a simple majority instead of two thirds of those voting", find: "r.y*3>=(r.y+r.n)*2", replace: "r.y*2>=(r.y+r.n)" },
  { id: "suspension-without-quorum", group: "systems", file: "src/congress.js", test: "tests/m16c.test.js", why: "a chamber without a quorum can still pass a bill under suspension", find: "quorum(r)&&r.y+r.n>0&&r.y*3>=", replace: "r.y+r.n>0&&r.y*3>=" },
  { id: "suspension-path-easier", group: "systems", file: "src/congress.js", test: "tests/m16c.test.js", why: "the House takes the suspension path for bills that are not broadly supported", find: "b.sc&&b.sc.all>=.7", replace: "b.sc&&b.sc.all>=.5" },
  { id: "save-checksum-ignored", group: "systems", file: "src/pack.js", test: "tests/pack.test.js", why: "a damaged save is decoded instead of being refused", find: "return pkSum(out) === claim.sum ? out : null;", replace: "return out;" },
  { id: "save-shape-unchecked", group: "systems", file: "src/sim.js", test: "tests/save-gov-integrity.test.js", why: "a save whose core fields are malformed passes the load check", find: "&&Number.isFinite(g.cap)&&saveShape(g)", replace: "&&Number.isFinite(g.cap)" },
];

const results = [];
const restore = new Map();
function outcome(file, test) {
  const r = cp.spawnSync(process.execPath, ["--test", test], { cwd: ROOT, encoding: "utf8", timeout: 300000 });
  return { status: r.status, tail: String(r.stdout || "").split("\n").filter(l => /^# (pass|fail)|^not ok/.test(l)).slice(0, 4).join(" | ") };
}
try {
  for (const m of MUTANTS) {
    if (opt.only && !String(opt.only).split(",").includes(m.id)) continue;
    if (opt.group && (m.group || "evidence") !== String(opt.group)) continue;
    const file = path.join(ROOT, m.file), before = fs.readFileSync(file), text = before.toString("utf8"), digest = sha(before);
    if (!text.includes(m.find)) { results.push({ ...m, status: "unapplied", why: "the code no longer contains that text" }); continue; }
    const mutated = text.replace(m.find, m.replace);
    restore.set(file, { before, digest });
    fs.writeFileSync(file, mutated);
    const t0 = Date.now();
    const r = outcome(m.file, m.test);
    fs.writeFileSync(file, before);
    if (sha(fs.readFileSync(file)) !== digest) throw Error("restore failed for " + m.file);
    const baseline = outcome(m.file, m.test);
    results.push({ id: m.id, file: m.file, why: m.why, ms: Date.now() - t0, status: r.status === 0 ? "survived" : "killed", test: m.test, baseline: baseline.status, detail: r.tail });
    console.log(`${r.status === 0 ? "SURVIVED" : "killed  "}  ${m.id.padEnd(24)} ${m.why}`);
  }
} finally {
  for (const [file, { before, digest }] of restore) if (sha(fs.readFileSync(file)) !== digest) { fs.writeFileSync(file, before); console.log("restored", path.relative(ROOT, file)); }
}
const killed = results.filter(r => r.status === "killed").length, ran = results.filter(r => r.status !== "unapplied").length;
const summary = { generatedAt: new Date().toISOString(), node: process.version, group: opt.group || "all", mutants: results.length, ran, killed, survived: results.filter(r => r.status === "survived").map(r => r.id), score: ran ? +(killed / ran).toFixed(3) : null, results,
  limits: ["Hand-written mutants only: this measures the assertions that guard the named paths, not the whole repository.", "Group `systems` plants one defect at a time in the election, House procedure and save format; each is run against one named test file.", "A killed mutant proves one test failed, not that the failure named the right reason.", "Mutants are applied to the working tree and restored with a digest check; do not run this on a dirty tree."] };
const out = path.resolve(ROOT, opt.out || "qa-report/toolkit");
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, "mutations.json"), JSON.stringify(summary, null, 1) + "\n");
fs.writeFileSync(path.join(out, "mutations.md"), [
  `# Targeted mutation testing — ${summary.killed}/${summary.ran} killed (${summary.score == null ? "n/a" : (summary.score * 100).toFixed(0) + "%"})`, "",
  "| Mutant | Module | What it breaks | Result |", "|---|---|---|---|",
  ...results.map(r => `| ${r.id} | ${r.file} | ${r.why} | ${r.status} |`), "",
  ...summary.limits.map(l => `- ${l}`),
].join("\n") + "\n");
console.log(`\n${summary.killed}/${summary.ran} mutants killed; wrote ${path.relative(ROOT, out)}/mutations.{json,md}`);
process.exitCode = summary.survived.length ? 1 : 0;
