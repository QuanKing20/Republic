"use strict";
const fs = require("node:fs"), path = require("node:path"), cp = require("node:child_process");
const { root, hash, hashFile, gateHashes, lf, writeJson } = require("../ch20-lib.cjs");
const argv = Object.fromEntries(process.argv.slice(2).map(x => { const m = /^--([^=]+)=(.*)$/.exec(x); if (!m) throw Error("bad arg " + x); return [m[1], m[2]]; }));
for (const k of ["out", "node22", "node24", "node26", "chromium159", "chromium160", "playwright"]) if (!argv[k]) throw Error("missing --" + k + "=");
const outDir = path.resolve(argv.out), rawDir = path.join(outDir, "raw");
if (fs.existsSync(outDir)) throw Error("output directory must not exist");
fs.mkdirSync(outDir, { recursive: true }); fs.mkdirSync(rawDir, { recursive: true });
const bins = { 22: argv.node22, 24: argv.node24, 26: argv.node26 };
const BASE = "f3e66b6a2978db147be4f3102128b3c028ed85ee", SOURCE_BASE = "289f388e8ce697a27a31bb7e36d9696362cd54df", CLAIM = "ff9c9f8aa891cbc363e5b64ddc5e3c1b1170a277";
const PROTECTED = ["src", "tests", "tools/qa/ch14", "tools/qa/ch20", "docs/ch14", "docs/ch20", "tools/career-bench.js"];
function protectedClean() { try { cp.execFileSync("git", ["diff", "--exit-code", BASE, "--", ...PROTECTED], { cwd: root, stdio: "ignore" }); return true; } catch (e) { return false; } }
const beforeClean = protectedClean();
const versionOf = bin => cp.execFileSync(bin, ["--version"], { encoding: "utf8" }).trim();
const worker = (v, script, args, opts = {}) => {
  process.stderr.write(`[ch23] node${v} ${script} ${args.join(" ")}\n`);
  return cp.execFileSync(bins[v], [path.join(__dirname, script), ...args], { cwd: root, encoding: "utf8", timeout: 600000, env: { ...process.env, NODE_OPTIONS: "", ...(opts.env || {}) }, stdio: ["ignore", "pipe", opts.inherit ? "inherit" : "pipe"] });
};
const jsonWorker = (v, script, args) => { const file = path.join(rawDir, args.pop()); worker(v, script, [...args, file]); return JSON.parse(fs.readFileSync(file, "utf8")); };
function gateLog(name, bin) {
  const r = cp.spawnSync(bin, ["--test", "tests/career-holdout.test.js"], { cwd: root, encoding: "utf8", timeout: 600000, env: { ...process.env, NODE_OPTIONS: "" } });
  const body = `${r.stdout || ""}${r.stderr || ""}`, passM = [...body.matchAll(/(?:^|\n)(?:#|ℹ)\s+pass\s+(\d+)/g)], failM = [...body.matchAll(/(?:^|\n)(?:#|ℹ)\s+fail\s+(\d+)/g)];
  fs.writeFileSync(path.join(outDir, "baseline", name + ".log"), body, { recursive: true });
  return { exit: r.status, pass: passM.length ? Number(passM[passM.length - 1][1]) : null, fail: failM.length ? Number(failM[failM.length - 1][1]) : null, log: name + ".log" };
}
fs.mkdirSync(path.join(outDir, "baseline"), { recursive: true });
const baselineRaw = { gate22: gateLog("gate22", bins[22]), gate26: gateLog("gate26", bins[26]) };
for (const v of [22, 24, 26]) {
  worker(v, "accuracy.cjs", [path.join(rawDir, `accuracy${v}.json`)]);
  worker(v, "selection.cjs", [path.join(rawDir, `selection${v}.json`)]);
  worker(v, "career.cjs", [path.join(rawDir, `career${v}.json`)]);
  worker(v, "perf.cjs", [path.join(rawDir, `perf${v}.json`)]);
}
const contDir = path.join(rawDir, "cont");
for (const v of [22, 26]) {
  const dir = path.join(contDir, "from" + v);
  worker(v, "continuation.cjs", ["make", dir, path.join(dir, "make.json")]);
}
for (const [s, r] of [[22, 22], [26, 26], [22, 26], [26, 22]]) worker(r, "continuation.cjs", ["resume", path.join(contDir, "from" + s), path.join(rawDir, `cont-${s}-${r}.json`)]);
for (const v of ["159", "160"]) {
  process.stderr.write(`[ch23] chromium ${v}\n`);
  cp.execFileSync(process.execPath, [path.join(__dirname, "browser.cjs"), `--chromium=${argv["chromium" + v]}`, `--out=${path.join(rawDir, `browser${v}.json`)}`], { cwd: root, env: { ...process.env, NODE_OPTIONS: "", NODE_PATH: argv.playwright }, timeout: 300000, stdio: ["ignore", "pipe", "inherit"] });
}
const readRaw = name => JSON.parse(fs.readFileSync(path.join(rawDir, name), "utf8"));
const accuracy = {}, selection = {}, careers = {}, perf = {};
for (const v of [22, 24, 26]) {
  accuracy[v] = readRaw(`accuracy${v}.json`); selection[v] = readRaw(`selection${v}.json`); careers[v] = readRaw(`career${v}.json`); perf[v] = readRaw(`perf${v}.json`);
}
const browser = { 159: readRaw("browser159.json"), 160: readRaw("browser160.json") };
const probeDigest = v => hash(JSON.stringify(selection[v].probe));
const probeDigestBrowser = v => hash(JSON.stringify(browser[v].probe));
const accuracyCross = {
  ch23DigestSame: [22, 24, 26].every(v => accuracy[v].digests.ch23 === accuracy["22"].digests.ch23),
  ch14DigestSame: [22, 24, 26].every(v => accuracy[v].digests.ch14 === accuracy["22"].digests.ch14),
  hostDigestSame: [22, 24, 26].every(v => accuracy[v].digests.host === accuracy["22"].digests.host),
  hostDigests: Object.fromEntries([22, 24, 26].map(v => [v, accuracy[v].digests.host])),
  candidateDigest: accuracy["22"].digests.ch23, ch14Digest: accuracy["22"].digests.ch14,
  statsSame: [24, 26].every(v => JSON.stringify({ ch23: accuracy[v].stats.ch20Subset.ch23, ch14: accuracy[v].stats.ch20Subset.ch14 }) === JSON.stringify({ ch23: accuracy["22"].stats.ch20Subset.ch23, ch14: accuracy["22"].stats.ch20Subset.ch14 })),
  hostStatsSame: [24, 26].every(v => JSON.stringify(accuracy[v].stats.ch20Subset.host) === JSON.stringify(accuracy["22"].stats.ch20Subset.host)),
  stats: accuracy["22"].stats, generated: accuracy["22"].generated, domain: accuracy["22"].domain, threshold: accuracy["22"].threshold, edgeFailures: accuracy["22"].ch23EdgeFailures
};
const selectionCross = { probeDigestSame: [22, 24, 26].every(v => probeDigest(v) === probeDigest("22")), keyDigestChecksAll: [22, 24, 26].every(v => selection[v].keyDigestChecks && selection[v].hashStringChecks), ticketChecksAll: [22, 24, 26].every(v => selection[v].ticketChecks.every(t => t.samplesMatch)), probeDigest: probeDigest("22") };
const browserCompact = {};
for (const v of ["159", "160"]) {
  const b = browser[v];
  browserCompact[v] = {
    version: b.version, oldLoad: b.oldLoad, secureContext: b.secureContext, subtle: b.subtle, requireType: b.requireType, moduleType: b.moduleType,
    consoleErrors: b.consoleErrors, pageErrors: b.pageErrors, webCryptoAllMatch: b.webCrypto.every(x => x.match), webCrypto: b.webCrypto,
    probeDigest: probeDigestBrowser(v), matchesNodeProbe: probeDigestBrowser(v) === probeDigest("22"), keys: b.probe.keys, hashStrings: b.probe.hashStrings,
    selection: b.probe.selection, canonical: b.probe.canonical, eventIdentity: b.probe.eventIdentity, boundaries: b.probe.boundaries, rejection: b.probe.rejection,
    validationErrorsAllExpected: Object.values(b.probe.validation).every(list => list.every(x => !x.ok)), zeroWeight: b.probe.zeroWeight, immutable: b.probe.immutable, schedule: b.probe.schedule
  };
}
const browserCross = {
  identicalKeyDigests: JSON.stringify(browserCompact["159"].keys) === JSON.stringify(browserCompact["160"].keys),
  identicalHashStrings: JSON.stringify(browserCompact["159"].hashStrings) === JSON.stringify(browserCompact["160"].hashStrings),
  identicalSelections: JSON.stringify(browserCompact["159"].selection) === JSON.stringify(browserCompact["160"].selection),
  bothMatchNode: browserCompact["159"].matchesNodeProbe && browserCompact["160"].matchesNodeProbe,
  oldBothFail: !browserCompact["159"].oldLoad.ok && !browserCompact["160"].oldLoad.ok,
  zeroErrors: ["159", "160"].every(v => !browserCompact[v].consoleErrors.length && !browserCompact[v].pageErrors.length && browserCompact[v].webCryptoAllMatch)
};
// Career compact and comparisons.
const careerRuns = {};
for (const v of [22, 24, 26]) {
  const raw = careers[v];
  careerRuns["portable" + v] = { rule: raw.rule, node: raw.node, v8: raw.v8, platform: raw.platform, arch: raw.arch, inventory: raw.inventory, rows: raw.rows.map(r => { const { saveText, ...rest } = r; return rest; }) };
}
const keys = ["held", "won", "lost", "wonOffices", "lostOffices", "cash", "main", "story"];
function compareRuns(a, b) {
  const fields = a.rows.map((x, i) => {
    const y = b.rows[i];
    return { seed: x.job.sd, digestSame: x.digest === y.digest, fields: Object.fromEntries(keys.map(k => [k, JSON.stringify(x[k]) === JSON.stringify(y[k])])), outcomeSame: ["held", "won", "lost", "wonOffices", "lostOffices", "cash"].every(k => JSON.stringify(x[k]) === JSON.stringify(y[k])), mainSame: x.main === y.main, storySame: x.story === y.story };
  });
  return { digestsSame: fields.every(f => f.digestSame), outcomesSame: fields.every(f => f.outcomeSame), fields };
}
const ch20 = JSON.parse(fs.readFileSync(path.join(root, "docs/ch20/results.json"), "utf8"));
const careerCompare = {
  node22vs24: compareRuns(careerRuns.portable22, careerRuns.portable24),
  node22vs26: compareRuns(careerRuns.portable22, careerRuns.portable26),
  node24vs26: compareRuns(careerRuns.portable24, careerRuns.portable26),
  corrected22vsCh20Portable22: compareRuns(careerRuns.portable22, ch20.career.runs.portable22),
  corrected26vsCh20Portable26: compareRuns(careerRuns.portable26, ch20.career.runs.portable26)
};
const continuation = { make: {}, resume: {} };
for (const v of [22, 26]) {
  const m = JSON.parse(fs.readFileSync(path.join(contDir, "from" + v, "make.json"), "utf8"));
  continuation.make["from" + v] = { node: m.node, saveHash: m.saveHash, saveLength: m.saveLength, receipt: m.receipt, implementation: m.implementation, runtime: m.runtime, direct: m.direct };
}
for (const pair of ["22-22", "26-26", "22-26", "26-22"]) {
  const r = readRaw(`cont-${pair}.json`);
  continuation.resume["r" + pair] = { node: r.node, sourceNode: r.sourceNode, saveHash: r.saveHash, loadedExact: r.loadedExact, tamperRefused: r.tamperRefused, matchesDirect: r.matchesDirect, continued: r.continued };
}
continuation.crossHost = { makeHashesIdentical: continuation.make.from22.saveHash === continuation.make.from26.saveHash, sameImplementation: continuation.make.from22.implementation === continuation.make.from26.implementation, allExact: Object.values(continuation.resume).every(r => r.loadedExact && r.matchesDirect && r.tamperRefused) };
// Performance summary and checksum stability.
const performance = {};
for (const v of [22, 24, 26]) {
  const s = perf[v].summary;
  performance[v] = { summary: { arms: s.arms, checksums: s.checksums, pairs: s.pairs, selectionEvents: s.selectionEvents, repeats: s.repeats } };
}
const perfCross = { checksumsSame: [22, 24, 26].every(v => JSON.stringify(performance[v].summary.checksums) === JSON.stringify(performance["22"].summary.checksums)) };
const nodes = {};
for (const v of [22, 24, 26]) nodes[v] = { version: versionOf(bins[v]), sha256: hashFile(bins[v]), path: bins[v] };
const chromium = {};
for (const v of ["159", "160"]) chromium[v] = { version: browser[v].chromiumVersion, executable: argv["chromium" + v], sha256: hashFile(argv["chromium" + v]), path: argv["chromium" + v] };
let python = ""; try { python = cp.execFileSync("python", ["--version"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim(); } catch (e) { python = String(e.message || e); }
const result = {
  report: "CH23 isolated portable simulation corrections", branch: "freebuff/portable-simulation-corrections-1217", base: BASE, sourceBase: SOURCE_BASE, claim: CLAIM,
  preregistration: { issue: 65, url: "https://github.com/QuanKing20/Republic/issues/65#issuecomment-7798427167", seeds: [91733, 104729], q: 32, referencePrecision: [100, 160] },
  meta: {
    sourceUnchanged: beforeClean && protectedClean(), protectedPaths: PROTECTED,
    gate: gateHashes(),
    candidate: {
      rulesSha256: hashFile(path.join(__dirname, "rules.cjs")), adapterSha256: hashFile(path.join(__dirname, "adapter.cjs")), probeSha256: hashFile(path.join(__dirname, "probe.cjs")),
      vectorsSha256: hashFile(path.join(__dirname, "vectors.cjs")), implementationSha256: continuation.make.from22.implementation
    },
    nodes, chromium, python
  },
  arithmetic: { accuracy22: accuracyCross, cross: { ch23DigestSame: accuracyCross.ch23DigestSame, ch14DigestSame: accuracyCross.ch14DigestSame, hostDigestSame: accuracyCross.hostDigestSame, hostDigests: accuracyCross.hostDigests, candidateDigest: accuracyCross.candidateDigest, ch14Digest: accuracyCross.ch14Digest, statsSame: accuracyCross.statsSame, hostStatsSame: accuracyCross.hostStatsSame } },
  selection: { probe: selection["22"].probe, ticketChecks: selection["22"].ticketChecks, cross: selectionCross, nodeChecks: Object.fromEntries([22, 24, 26].map(v => [v, { keyDigestChecks: selection[v].keyDigestChecks, hashStringChecks: selection[v].hashStringChecks, ticketMatchAll: selection[v].ticketChecks.every(t => t.samplesMatch) }])) },
  career: { runs: careerRuns, comparisons: careerCompare },
  continuation,
  performance: { runs: performance, cross: perfCross },
  browser: browserCompact, browserCross,
  baseline: baselineRaw,
  caveats: [
    "Only two preregistered Q32 careers, seeds 91733 and 104729, are run; no balance or long-career claim.",
    "Corrected portable changes arithmetic outputs versus CH14/CH20 host and portable; equal full saves across Node 22/24/26 and Chromium are measured for the corrected module, not for CH14.",
    "Browser tests load the corrected UMD module directly without a shim, but the full game adapter is still Node VM only; no full browser-integrated career equality is claimed.",
    "Arithmetic ULP statistics are bounded to the listed corpus and finite normal outputs; unsupported subnormal outputs and non-real negative-base exponents throw RangeError.",
    "Performance is a diagnostic on one Windows machine with five alternating repeats; CH23 double-double power and pure-JS SHA selection are slower than CH14/host in this microbenchmark; no production speed claim.",
    "Metadata in CH23 continuation is detached and hashes only save bytes plus implementation; it is not authenticated against an attacker who can replace bytes, metadata and receipt together. CH20 records that trust limit.",
    "Frozen holdout gate results are unchanged from CH20: Node 22 exits 1 (3 pass, 1 fail), Node 26 exits 0 (4 pass). Inherited Executive failures from CH20 were not rerun."
  ]
};
writeJson(path.join(outDir, "results.json"), result);
console.log("CH23 study complete", outDir, "protectedClean", result.meta.sourceUnchanged, "accuracy", result.arithmetic.accuracy22.stats.ch20Subset.ch23, "careerAcross", [careerCompare.node22vs24.digestsSame, careerCompare.node22vs26.digestsSame, careerCompare.node24vs26.digestsSame], "browser", browserCross);
