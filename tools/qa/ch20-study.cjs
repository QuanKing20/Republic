"use strict";
// CH20 independent qualification orchestrator. Writes disposable raw files and a compact results.json.
const fs = require("node:fs"), path = require("node:path"), cp = require("node:child_process"), { root, hash, hashFile, gateHashes, diffSaveText, writeJson } = require("./ch20-lib.cjs");
const argv = Object.fromEntries(process.argv.slice(2).map(x => { const m = /^--([^=]+)=(.*)$/.exec(x); if (!m) throw Error("bad arg " + x); return [m[1], m[2]]; }));
for (const k of ["out", "node22", "node24", "node26", "chromium159", "chromium160", "playwright"]) if (!argv[k]) throw Error("missing --" + k);
const outDir = path.resolve(argv.out);
if (fs.existsSync(outDir)) throw Error("output directory must not exist: " + outDir);
const rawDir = path.join(outDir, "raw");
fs.mkdirSync(rawDir, { recursive: true });
const bins = { 22: argv.node22, 24: argv.node24, 26: argv.node26 };
function exec(bin, args, opts = {}) {
  const r = cp.spawnSync(bin, args, { cwd: root, encoding: "utf8", timeout: opts.timeout || 300000, env: { ...process.env, NODE_OPTIONS: "", ...(opts.env || {}) } });
  if (r.error) throw r.error;
  if (r.status !== 0 && !opts.allowFail) throw Error(`command failed (${r.status}): ${bin} ${args.join(" ")}\n${r.stderr}`);
  return r;
}
function worker(ver, script, args) {
  process.stderr.write(`[ch20] ${path.basename(script)} node${ver} ${args.slice(0, 2).join(" ")}\n`);
  exec(bins[ver], [path.join(__dirname, script), ...args]);
}
function nodeInfo(ver, file) {
  const v = exec(bins[ver], ["--version"]).stdout.trim();
  return { version: v, path: file, sha256: hashFile(file), platform: "win32", arch: "x64" };
}
const meta = {
  base: "47532bf6b85f32ad98b27a8c618c9e0f8f332d93", sourceBase: "289f388e8ce697a27a31bb7e36d9696362cd54df",
  runner: { node: process.version, v8: process.versions.v8, platform: process.platform, arch: process.arch },
  nodes: { 22: nodeInfo("22", argv.node22), 24: nodeInfo("24", argv.node24), 26: nodeInfo("26", argv.node26) },
  chromium: {
    159: { path: argv.chromium159, sha256: hashFile(argv.chromium159) },
    160: { path: argv.chromium160, sha256: hashFile(argv.chromium160) }
  },
  python: (exec("python", ["--version"]).stdout || exec("python", ["--version"]).stderr || "").trim(), gate: gateHashes(),
  candidate: { rulesSha256: hashFile(path.join(__dirname, "ch14/rules.cjs")), adapterSha256: hashFile(path.join(__dirname, "ch14/adapter.cjs")), contractSha256: hashFile(path.join(__dirname, "ch14/contract.cjs")) },
  sourceUnchanged: (() => { try { exec("git", ["diff", "--exit-code", metaSourceBase(), "--", "src", "tests", "tools/career-bench.js", "tools/qa/play"]); return true; } catch (e) { return false; } })()
};
function metaSourceBase() { return "289f388e8ce697a27a31bb7e36d9696362cd54df"; }
// 1. Arithmetic and selection on all three Node runtimes.
for (const v of [22, 24, 26]) {
  worker(v, "ch20-arithmetic.cjs", [path.join(rawDir, "arithmetic" + v + ".json")]);
  worker(v, "ch20-selection.cjs", [path.join(rawDir, "selection" + v + ".json")]);
}
// 2. Focused pre-registered careers.
const careerPlan = { 22: ["native", "schedule", "weighted", "portable"], 24: ["portable", "schedule"], 26: ["native", "schedule", "weighted", "portable"] };
for (const v of [22, 24, 26]) for (const rule of careerPlan[v]) worker(v, "ch20-career.cjs", [rule, path.join(rawDir, `career-${rule}${v}.json`)]);
// 3. Continuation fixtures and provenance.
const contDir = path.join(rawDir, "cont");
fs.mkdirSync(contDir);
for (const v of [22, 26]) worker(v, "ch20-continuation.cjs", ["make", path.join(contDir, "saves" + v), path.join(contDir, "make" + v + ".json")]);
const resume = {};
for (const src of [22, 26]) for (const dst of [22, 26]) {
  const name = `r${src}-${dst}`;
  worker(dst, "ch20-continuation.cjs", ["resume", path.join(contDir, "saves" + src), path.join(contDir, "make" + src + ".json"), path.join(contDir, name + ".json")]);
  resume[name] = JSON.parse(fs.readFileSync(path.join(contDir, name + ".json"), "utf8"));
}
worker(26, "ch20-continuation.cjs", ["tamper", path.join(contDir, "saves26"), path.join(contDir, "make26.json"), path.join(contDir, "tamper.json")]);
// 4. Diagnostic performance.
for (const v of [22, 24, 26]) worker(v, "ch20-perf.cjs", [path.join(rawDir, "perf" + v + ".json")]);
// 5. Chromium probes.
const browser = {};
for (const v of [159, 160]) {
  process.stderr.write(`[ch20] browser Chromium ${v}\n`);
  exec(process.execPath, [path.join(__dirname, "ch20-browser.cjs"), `--chromium=${argv["chromium" + v]}`, `--out=${path.join(rawDir, "browser" + v + ".json")}`], { env: { NODE_PATH: argv.playwright }, timeout: 180000 });
  browser[String(v)] = JSON.parse(fs.readFileSync(path.join(rawDir, "browser" + v + ".json"), "utf8"));
}
// 6. Optional unchanged baseline checks and logs.
const baselineDir = path.join(outDir, "baseline");
const baseline = {};
if (argv.baseline === "1") {
  fs.mkdirSync(baselineDir, { recursive: true });
  function logRun(name, bin, args, opts = {}) {
    process.stderr.write(`[ch20] baseline ${name}\n`);
    const r = cp.spawnSync(bin, args, { cwd: root, encoding: "utf8", timeout: 600000, env: { ...process.env, NODE_OPTIONS: "", ...(opts.env || {}) } });
    const body = `${r.stdout || ""}${r.stderr || ""}`;
    fs.writeFileSync(path.join(baselineDir, name + ".log"), body + `EXIT:${r.status}\n`);
    const passM = [...body.matchAll(/(?:^|\n)(?:#|ℹ)\s+pass\s+(\d+)/g)], failM = [...body.matchAll(/(?:^|\n)(?:#|ℹ)\s+fail\s+(\d+)/g)];
    const pass = passM.length ? Number(passM[passM.length - 1][1]) : NaN, fail = failM.length ? Number(failM[failM.length - 1][1]) : NaN;
    baseline[name] = { exit: r.status, pass: Number.isFinite(pass) ? pass : null, fail: Number.isFinite(fail) ? fail : null, log: name + ".log" };
  }
  logRun("gate22", bins[22], ["--test", "tests/career-holdout.test.js"], { allowFail: true });
  logRun("gate26", bins[26], ["--test", "tests/career-holdout.test.js"], { allowFail: true });
  logRun("executive-inherited", bins[22], ["--test", "tests/executive-optin.test.js", "tests/executive-optin-resilience.test.js"], { allowFail: true });
  logRun("ch14-check-win22", bins[22], ["--test", "tools/qa/ch14/check.cjs"], { allowFail: true, env: { CH14_REPORT: path.join(root, "docs/ch14/results.json") } });
  logRun("ch14-check-win26", bins[26], ["--test", "tools/qa/ch14/check.cjs"], { allowFail: true, env: { CH14_REPORT: path.join(root, "docs/ch14/results.json") } });
  meta.gate.raw = gateHashes().raw; meta.gate.lf = gateHashes().lf;
}
// Compact results.
const read = name => JSON.parse(fs.readFileSync(path.join(rawDir, name), "utf8"));
const arithmetic = {};
for (const v of [22, 24, 26]) {
  const a = read(`arithmetic${v}.json`);
  arithmetic[String(v)] = { runtime: a.runtime, generated: a.generated, stats: a.stats, differentFromHost: a.differentFromHost, domain: a.domain, threshold: a.threshold };
}
const selection = {};
for (const v of [22, 24, 26]) {
  const s = read(`selection${v}.json`);
  selection[String(v)] = {
    runtime: s.runtime,
    canonical: s.canonical,
    duplicates: Object.fromEntries(Object.entries(s.duplicates).map(([k, x]) => [k, { ok: x.ok, error: x.error || null }])),
    invalidWeights: s.invalidWeights.map(x => ({ weight: x.weight, ok: x.result.ok, error: x.result.error || null })),
    zeroWeight: {
      allZero: s.zeroWeight.allZero,
      onePositiveCount1Unique: Array.from(new Set(s.zeroWeight.onePositiveCount1)),
      onePositiveCount2: s.zeroWeight.onePositiveCount2,
      twoPositiveOneZeroUsesZero: s.zeroWeight.twoPositiveOneZero.some(x => x.includes("c")),
      twoPositiveOneZeroAllPairs: s.zeroWeight.twoPositiveOneZero.every(x => x === "a,b" || x === "b,a")
    },
    countCases: s.countCases,
    immutable: s.immutable, weirdResults: s.weirdResults,
    invalidTotals: s.invalidTotals.map(x => ({ total: x.total, ok: x.result.ok, error: x.result.error || null })),
    ticketChecks: s.ticketChecks,
    boundaryTargets: s.boundaryTargets,
    syntheticBoundaries: s.syntheticBoundaries,
    keyVectors: s.keyVectors.map(v2 => ({ name: v2.name, json: v2.json, digest: v2.digest, word: v2.word })),
    eventIdentity: s.eventIdentity,
    schedule: {
      scheduleSizes: s.schedule.scheduleSizes.map(x => ({ n: x.n, ascendingOk: x.ascending.ok, ascendingError: x.ascending.error || null, equalOk: x.equal.ok, equalStable: x.equalStable && x.equalStable.ok, copyUnchanged: x.copyUnchanged })),
      scheduleCases: s.schedule.scheduleCases,
      legacyCases: s.schedule.legacyCases
    }
  };
}
// Cross-runtime summary for selection.
const sel22 = selection["22"].schedule;
const selectionCross = {
  canonicalAll: [22, 24, 26].every(v => selection[v].canonical.canonical),
  keyVectorsStable: [22, 24, 26].every(v => JSON.stringify(selection[v].keyVectors) === JSON.stringify(selection["22"].keyVectors)),
  scheduleResultsStable: [22, 24, 26].every(v => JSON.stringify(selection[v].schedule.scheduleCases.map(c => [c.size, c.mode, c.schedule, c.scheduleStats])) === JSON.stringify(sel22.scheduleCases.map(c => [c.size, c.mode, c.schedule, c.scheduleStats]))),
  node22NativeSortMatchesSchedule: sel22.scheduleCases.every(c => c.resultMatch && c.callsMatch && c.drawsMatch),
  node22NativeLegacyAllMatch: sel22.legacyCases.every(c => c.resultMatch && c.drawsMatch),
  node24NativeLegacyAllMatch: selection["24"].schedule.legacyCases.every(c => c.resultMatch && c.drawsMatch),
  node26NativeLegacyMismatchCount: selection["26"].schedule.legacyCases.filter(c => !c.resultMatch || !c.drawsMatch).length,
  node26NativeScheduleCaseMismatchCount: selection["26"].schedule.scheduleCases.filter(c => !c.resultMatch || !c.callsMatch || !c.drawsMatch).length,
  scheduleMatchesNode22RawAcrossRuntimes: [24, 26].every(v => selection[v].schedule.legacyCases.every((c, i) => c.schedule === sel22.legacyCases[i].raw && c.scheduleDraws === sel22.legacyCases[i].rawDraws))
};
// Careers and full-save comparison.
const career = { runs: {}, comparisons: {} };
for (const v of [22, 24, 26]) for (const rule of careerPlan[v]) {
  const r = JSON.parse(fs.readFileSync(path.join(rawDir, `career-${rule}${v}.json`), "utf8"));
  career.runs[`${rule}${v}`] = {
    rule, node: r.node, gate: r.gate,
    rows: r.rows.map(x => ({ job: x.job, ms: x.ms, held: x.held, won: x.won, lost: x.lost, wonOffices: x.wonOffices, lostOffices: x.lostOffices, cash: x.cash, elections: x.elections, first: x.first, top: x.top, main: x.main, story: x.story, digest: x.digest, saveLength: x.saveLength }))
  };
  career.runs[`${rule}${v}`].saves = r.rows.map(x => x.saveText);
}
function compareSaves(a, b, label) {
  const same = a.rows.map((x, i) => x.digest === b.rows[i].digest);
  const diffs = a.rows.map((x, i) => x.digest === b.rows[i].digest ? null : { ...diffSaveText(a.saves[i], b.saves[i]), seed: x.job.sd });
  const fields = a.rows.map((x, i) => {
    const y = b.rows[i];
    return { seed: x.job.sd, outcomeSame: JSON.stringify([x.held, x.won, x.lost, x.wonOffices, x.lostOffices, x.cash]) === JSON.stringify([y.held, y.won, y.lost, y.wonOffices, y.lostOffices, y.cash]), mainSame: x.main === y.main, storySame: x.story === y.story };
  });
  return { label, same, count: same.filter(Boolean).length, total: same.length, diffs, fields };
}
for (const rule of ["native", "schedule", "weighted", "portable"]) {
  if (career.runs[`${rule}22`] && career.runs[`${rule}26`]) career.comparisons[`${rule}22vs26`] = compareSaves(career.runs[`${rule}22`], career.runs[`${rule}26`], "full save sha256");
}
for (const rule of careerPlan[24]) {
  career.comparisons[`${rule}22vs24`] = compareSaves(career.runs[`${rule}22`], career.runs[`${rule}24`], "full save sha256");
  career.comparisons[`${rule}24vs26`] = compareSaves(career.runs[`${rule}24`], career.runs[`${rule}26`], "full save sha256");
}
for (const k of Object.keys(career.runs)) delete career.runs[k].saves;
// Continuation compact.
const cont = {
  make: {
    22: JSON.parse(fs.readFileSync(path.join(contDir, "make22.json"), "utf8")),
    26: JSON.parse(fs.readFileSync(path.join(contDir, "make26.json"), "utf8"))
  },
  resume,
  tamper: JSON.parse(fs.readFileSync(path.join(contDir, "tamper.json"), "utf8"))
};
cont.crossSource = ["native", "portable", "schedule", "weighted"].map(rule => {
  const a = cont.make[22].rows.find(x => x.rule === rule), b = cont.make[26].rows.find(x => x.rule === rule);
  return { rule, q14SaveSame: a.saveHash === b.saveHash, directSame: JSON.stringify(a.direct.map(x => x.hash)) === JSON.stringify(b.direct.map(x => x.hash)), node22SaveHash: a.saveHash, node26SaveHash: b.saveHash, node22Direct: a.direct.map(x => x.hash), node26Direct: b.direct.map(x => x.hash) };
});
cont.implementationSameAcrossHosts = cont.make[22].rows.every(r => cont.make[26].rows.find(x => x.rule === r.rule).meta.implementation === r.meta.implementation);
// Performance summary.
const perf = {};
for (const v of [22, 24, 26]) perf[String(v)] = read(`perf${v}.json`);
// Browser compact: keep full results but strip large raw power arrays after checks; keep checks and key vectors.
const browserCompact = {};
for (const v of ["159", "160"]) {
  const b = browser[v];
  browserCompact[v] = {
    chromium: b.chromium, consoleErrors: b.consoleErrors, pageErrors: b.pageErrors, secureContext: b.secureContext, subtle: b.subtle,
    shaNodeChecks: b.shaNodeChecks, shaVectors: b.shaVectors,
    power: { count: b.power.count, matchesNode: b.power.matchesNode }, domain: b.domain,
    keys: { matchesNode: b.keys.matchesNode, results: b.keys.results },
    selection: { matchesNode: b.selection.matchesNode, press: b.selection.press, shift: b.selection.shift },
    schedule: { matchesNode: b.schedule.matchesNode, results: b.schedule.results.map(x => ({ n: x.n, cmp: x.cmp, ids: x.ids })), size64: b.schedule.size64 },
    remainingMath: b.remainingMath,
    nativeRulesImportAttempt: b.nativeRulesImportAttempt
  };
}
const browserCross = {
  identicalKeyDigests: JSON.stringify(browserCompact["159"].keys.results) === JSON.stringify(browserCompact["160"].keys.results),
  identicalSelections: JSON.stringify([browserCompact["159"].selection.press, browserCompact["159"].selection.shift]) === JSON.stringify([browserCompact["160"].selection.press, browserCompact["160"].selection.shift]),
  identicalShaVectors: JSON.stringify(browserCompact["159"].shaVectors) === JSON.stringify(browserCompact["160"].shaVectors),
  identicalDomain: JSON.stringify(browserCompact["159"].domain) === JSON.stringify(browserCompact["160"].domain),
  identicalRemainingMath: JSON.stringify(browserCompact["159"].remainingMath) === JSON.stringify(browserCompact["160"].remainingMath)
};
const inventory = (() => {
  const fsx = require("node:fs"), dir = path.join(root, "src"), powHits = [], expHits = [], powByFile = {}, expByFile = {}, functions = ["Math.log", "Math.exp", "Math.sin", "Math.cos", "Math.tan", "Math.atan", "Math.sinh", "Math.cosh", "Math.tanh", "Math.log10", "Math.log1p", "Math.atan2"], used = new Set();
  let powCount = 0, expCount = 0;
  for (const f of fsx.readdirSync(dir).filter(x => x.endsWith(".js"))) {
    const clean = fsx.readFileSync(path.join(dir, f), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").split(/\r?\n/);
    clean.forEach((line, i) => {
      const code = line.replace(/\/\/.*$/, "");
      const np = (code.match(/Math\.pow\(/g) || []).length, ne = (code.match(/(^|[^*])\*\*([^*]|$)/g) || []).length;
      if (np) { powCount += np; powByFile[f] = (powByFile[f] || 0) + np; powHits.push({ file: f, line: i + 1, count: np, text: code.trim().slice(0, 160) }); }
      if (ne) { expCount += ne; expByFile[f] = (expByFile[f] || 0) + ne; expHits.push({ file: f, line: i + 1, count: ne, text: code.trim().slice(0, 160) }); }
      for (const fn of functions) if (code.includes(fn + "(")) used.add(fn);
    });
  }
  return {
    mappedOperators: 7, mappedFiles: ["economy.js", "econ.js", "sim.js", "policy.js", "story.js", "exec.js"],
    mathPowCount: powCount, mathPowByFile: powByFile, exponentOperatorCount: expCount, exponentOperatorByFile: expByFile,
    mathPowSites: powHits, exponentOperatorSites: expHits, remainingMathInAdapterScope: [...used].sort()
  };
})();
const result = {
  report: "CH20 independent portable simulation ruleset qualification",
  sourceInventory: inventory,
  base: meta.base, sourceBase: meta.sourceBase, claim: "25f9519e6d3b8802c1d4f17a5a1d590059df2b62",
  preregistration: { seeds: [91733, 104729], profiles: [{ strategy: "cautious", st: "OH", pt: "D", sd: 91733 }, { strategy: "chaos", st: "TX", pt: "R", sd: 104729 }], q: 32, rules: ["native", "schedule", "weighted", "portable"], continuationSeed: 91733, continuationQ: 14 },
  meta, arithmetic, arithmeticCross: {
    resultDigestSame: [22, 24, 26].every(v => arithmetic[v].generated.resultDigest === arithmetic["22"].generated.resultDigest),
    corpusDigestSame: [22, 24, 26].every(v => arithmetic[v].generated.corpusDigest === arithmetic["22"].generated.corpusDigest),
    worstPortable: arithmetic["22"].stats.portable.worst,
    maxPortable: arithmetic["22"].stats.portable.max,
    p95Portable: arithmetic["22"].stats.portable.p95,
    gtHalf: arithmetic["22"].stats.portable.gtHalf,
    gtOne: arithmetic["22"].stats.portable.gtOne,
    worstHost: arithmetic["22"].stats.host.worst,
    maxHost: arithmetic["22"].stats.host.max
  },
  selection, selectionCross, career, continuation: cont, performance: perf, browser: browserCompact, browserCross,
  baseline: argv.baseline === "1" ? baseline : null,
  caveats: [
    "Bounded samples and two preregistered career seeds only; no balance, general distribution or global accuracy bound claim.",
    "Work's CH14 reported maximum 2.103 ULP on a narrow 1,667-pair grid; this independent wider boundary/policy sample finds much larger relative ULP error at high exponents and small policy terms. Values remain deterministic across Node 22/24/26 and Chromium.",
    "Schedule matches Node 22's small-array comparator traces and draws, not Node 26 native sort; it is a Node22 compatibility rule only.",
    "Browser probe uses a shim and synchronous pure-JS SHA-256; CH14 itself uses Node vm and node:crypto and cannot load unchanged in a browser. No full browser career equality is claimed.",
    "Synthetic threshold and boundary fixtures are not observed career outcome flips. No performance win claim; microbenchmarks are diagnostic.",
    "Continuation provenance sidecar cannot authenticate against an attacker who replaces both bytes, sidecar and external receipt; it detects accidental/mismatched inputs and versions only.",
    "Inherited Executive evidence failures and Windows CRLF raw gate hash remain separate base issues; no gates or CH14 files were changed."
  ]
};
writeJson(path.join(outDir, "results.json"), result);
console.log("CH20 study complete", outDir, "sourceUnchanged", meta.sourceUnchanged, "arith", result.arithmeticCross.resultDigestSame, "portableMax", result.arithmeticCross.maxPortable, "career", Object.fromEntries(Object.entries(career.comparisons).map(([k, v]) => [k, v.count + "/" + v.total])));
