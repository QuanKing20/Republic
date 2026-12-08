"use strict";
// Mutation testing on demand (issue #65, claude-qa lane). Line coverage says a line ran; a mutation score says whether a test would NOTICE if the line were wrong.
// Stryker changes one operator, literal or condition at a time and runs the named tests; a mutant that survives is a change no assertion detected.
//   node tools/qa/mutation.js --mutate=tools/qa/compare-numeric-reports.js --tests=tests/qa-compare-reports.test.js [--threshold=70] [--survivors=15]
// Not a merge gate: it costs about 0.3 s per mutant (measured: 553 mutants in 84 s, 3 workers) and only makes sense for small, gate-critical modules
// (comparators, planners, scanners). Stryker is installed on demand, pinned, without lifecycle scripts, and is NOT a dependency of the game or of npm test.
// Measured on 2026-12-06: tools/qa/compare-numeric-reports.js 51.9% -> 76.8% after tests/qa-compare-reports.test.js gained the cases the survivors pointed to
// (type changes, tolerance boundary, ignore list, CLI exit code); that work also found two comparator defects (array vs object, NaN).
const fs = require("node:fs"), os = require("node:os"), path = require("node:path"), cp = require("node:child_process");
const ROOT = path.resolve(__dirname, "../..");
const STRYKER = "10.1.1";
const arg = (n, d) => { const a = process.argv.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : d; };

/** the Stryker configuration for these inputs (pure: unit-tested) */
function config(mutate, tests, out, concurrency = 3) {
  const list = s => String(s || "").split(",").map(x => x.trim()).filter(Boolean);
  const m = list(mutate), t = list(tests);
  if (!m.length || !t.length) throw new Error("--mutate=FILE[,FILE] and --tests=FILE[,FILE] are required");
  // the test command runs through a shell, so a name is limited to plain path characters
  for (const f of [...m, ...t]) { if (path.isAbsolute(f) || f.split(/[\\/]/).includes("..") || !/^[\w.\/@+-]+$/.test(f)) throw new Error("paths must be plain relative repository paths: " + f); }
  return {
    testRunner: "command", commandRunner: { command: `node --test ${t.join(" ")}` }, mutate: m, coverageAnalysis: "off", timeoutMS: 60000, concurrency,
    reporters: ["clear-text", "json"], jsonReporter: { fileName: out }, disableTypeChecks: "**/*.js", tempDirName: ".stryker-tmp", cleanTempDir: true,
    ignorePatterns: ["/assets", "/qa", "/qa-report", "/qa-review", "/screenshots", "/legacy", "/docs", "/.git", "/dist", "/.stryker-tmp"],
  };
}
/** score and survivors from Stryker's JSON report: killed = Killed + Timeout; ignored/compile errors are not counted */
function score(report) {
  const c = { Killed: 0, Timeout: 0, Survived: 0, NoCoverage: 0 }, survivors = [];
  for (const [file, v] of Object.entries(report.files || {})) for (const x of v.mutants) {
    if (x.status in c) c[x.status]++;
    if (x.status === "Survived" || x.status === "NoCoverage") survivors.push({ file, line: x.location.start.line, mutator: x.mutatorName, replacement: String(x.replacement || "").slice(0, 80) });
  }
  const total = c.Killed + c.Timeout + c.Survived + c.NoCoverage;
  return { total, killed: c.Killed + c.Timeout, survived: c.Survived, noCoverage: c.NoCoverage, score: total ? +(100 * (c.Killed + c.Timeout) / total).toFixed(1) : 0, survivors };
}
function main() {
  const out = path.join(os.tmpdir(), "republic-mutation-" + process.pid + ".json"), cfg = config(arg("mutate"), arg("tests"), out, +arg("jobs", 3));
  const bin = path.join(ROOT, "node_modules", ".bin", "stryker");
  const have = fs.existsSync(bin) || cp.spawnSync("npm", ["ls", "@stryker-mutator/core", "--depth=0"], { cwd: ROOT, encoding: "utf8" }).status === 0;
  if (!have) { console.log("installing @stryker-mutator/core@" + STRYKER + " (no lifecycle scripts, not saved to package.json)"); const i = cp.spawnSync("npm", ["install", "--no-save", "--ignore-scripts", "--no-audit", "--no-fund", "@stryker-mutator/core@" + STRYKER], { cwd: ROOT, stdio: "inherit" }); if (i.status !== 0) throw new Error("could not install Stryker"); }
  const cfgFile = path.join(os.tmpdir(), "republic-stryker-" + process.pid + ".json"); fs.writeFileSync(cfgFile, JSON.stringify(cfg));
  try {
    const r = cp.spawnSync(bin, ["run", cfgFile], { cwd: ROOT, stdio: "inherit" });
    if (!fs.existsSync(out)) throw new Error("Stryker produced no report (exit " + r.status + ")");
    const s = score(JSON.parse(fs.readFileSync(out, "utf8")));
    console.log(`MUTATION SCORE ${s.score}% (${s.killed} killed, ${s.survived} survived, ${s.noCoverage} not covered, of ${s.total})`);
    for (const x of s.survivors.slice(0, +arg("survivors", 15))) console.log(`  survived ${x.file}:${x.line} ${x.mutator} -> ${x.replacement}`);
    const th = arg("threshold"); if (th !== undefined && s.score < +th) { console.log(`below the threshold ${th}%`); process.exitCode = 1; }
  } finally { for (const f of [out, cfgFile]) { try { fs.unlinkSync(f); } catch (e) { } } }
}
if (require.main === module) { try { main(); } catch (e) { console.error(e.message); process.exit(2); } }
module.exports = { config, score };
