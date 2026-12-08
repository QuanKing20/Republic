"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const { isDeepStrictEqual } = require("node:util");

const root = process.cwd();
const qa = name => require(path.join(root, "tools/qa", name));
const read = file => JSON.parse(fs.readFileSync(file, "utf8"));
const digest = file => createHash("sha256").update(fs.readFileSync(file)).digest("hex");
const { capture, git } = qa("lab/provenance");
const { SEED } = qa("lab/distributed-careers");
const { VIEWS } = qa("gui/gui");
const R = qa("report");
const known = qa("known-issues.json").issues;
const PLAYWRIGHT = "1.65.2";
const CHROMIUM = "159.0.8154.6";

function identity() {
  const prov = capture();
  const commit = process.env.SOURCE_SHA;
  const tree = git(["rev-parse", "HEAD^{tree}"]);
  const run = process.env.GITHUB_RUN_ID;
  const attempt = process.env.GITHUB_RUN_ATTEMPT;
  if (!/^[a-f0-9]{40}$/.test(commit) || prov.commit !== commit || !/^[a-f0-9]{40}$/.test(tree) ||
      prov.dirty !== 0 || git(["status", "--porcelain", "--untracked-files=all"]) ||
      ![run, attempt].every(x => /^[1-9]\d*$/.test(x))) {
    throw Error("Expected a clean acceptance checkout and exact run identity");
  }
  return { commit, tree, run, attempt, node: process.version, gameHash: prov.gameHash, qaHash: prov.qaHash };
}

function requireGui(result) {
  if (!Array.isArray(result.coverage) || !Array.isArray(result.findings) || !Array.isArray(result.limits) ||
      result.limits.some(x => /could not run|module unavailable/i.test(x)) ||
      result.findings.some(f => !f.check.startsWith("gui.") || f.check === "gui.runner" || !Object.hasOwn(R.SEV, f.sev))) {
    throw Error("Incomplete graphical evidence");
  }
  for (const [width] of VIEWS.full) {
    const has = re => result.coverage.some(x => re.test(x));
    if (!has(new RegExp(`^[1-9]\\d* tabs audited at ${width}px`)) ||
        !has(new RegExp(`^dialogs at ${width}px`)) ||
        ((width === VIEWS.full[0][0] || width <= 500) &&
         !has(new RegExp(`^new-career wizard: [1-9]\\d* steps walked at ${width}px`)))) {
      throw Error("Missing full graphical coverage at width " + width);
    }
  }
}

function screenshots(dir, findings) {
  return Object.fromEntries([...new Set(findings.map(f => f.screenshot).filter(Boolean))].sort().map(file => {
    if (!/^screens\/[a-zA-Z0-9-]+\.png$/.test(file)) throw Error("Invalid screenshot path");
    return [file, digest(path.join(dir, file))];
  }));
}

async function runGui(dir) {
  const source = identity();
  const start = Date.now();
  fs.mkdirSync(dir);
  const resolve = name => require.resolve(name, { paths: [root] });
  const playwright = require(resolve("playwright/package.json")).version;
  const browser = await require(resolve("playwright")).chromium.launch({ args: ["--no-sandbox"] });
  const chromium = browser.version();
  await browser.close();
  if (playwright !== PLAYWRIGHT || chromium !== CHROMIUM) throw Error("Unexpected graphical tool versions");
  const result = await qa("gui/gui").run({ mode: "full", outDir: dir });
  requireGui(result);
  if (!isDeepStrictEqual(source, identity())) throw Error("Graphical checkout changed");
  const provenance = { ...source, playwright, chromium, machine: qa("lab/provenance").machine() };
  const seconds = (Date.now() - start) / 1000;
  fs.writeFileSync(path.join(dir, "gui.json"), JSON.stringify({
    provenance, seconds, result, screenshots: screenshots(dir, result.findings)
  }), { flag: "wx" });
}

function assemble(dir, guiDir, shards) {
  const source = identity();
  const reportFile = path.join(dir, "report.json");
  const proofFile = path.join(dir, "distributed-proof.json");
  const guiFile = path.join(guiDir, "gui.json");
  const report = read(reportFile);
  const proof = read(proofFile);
  const gui = read(guiFile);
  const prov = report.provenance;
  if (!["commit", "tree", "run", "attempt", "node"].every(key => proof[key] === source[key]) ||
      !Object.entries(source).every(([key, value]) => gui.provenance[key] === value) ||
      !["commit", "gameHash", "qaHash"].every(key => prov[key] === source[key]) ||
      prov.dirty !== 0 || prov.machine.node !== source.node || proof.seed !== SEED || proof.count !== shards ||
      !["caseDigest", "planDigest", "timingDigest"].every(key => /^[a-f0-9]{64}$/.test(proof[key])) ||
      !Number.isSafeInteger(proof.cases) || proof.cases <= Object.keys(report.metrics).length ||
      Object.keys(proof.durations).length !== proof.cases || !Object.keys(report.metrics).length ||
      report.mode !== "full" || report.perf !== null || !Array.isArray(report.limits) ||
      report.limits.some(x => /could not run|module unavailable/i.test(x)) ||
      !["static checks", "careers and scenarios", "existing tools (fuzz, soak)", "property tests"]
        .every(key => Object.hasOwn(report.timings, key)) ||
      !report.coverage.includes("planner rewind self-test: exact") ||
      gui.provenance.playwright !== PLAYWRIGHT || gui.provenance.chromium !== CHROMIUM ||
      !Number.isFinite(gui.seconds) || gui.seconds <= 0) throw Error("Missing exact combined full evidence");
  requireGui(gui.result);
  if (!isDeepStrictEqual(gui.screenshots, screenshots(guiDir, gui.result.findings))) {
    throw Error("Graphical screenshot digest mismatch");
  }

  const collector = new (qa("diag").Collector)();
  collector.add(gui.result.findings);
  // The monolithic collector would coalesce overlapping keys. Fail closed if a
  // future simulation check starts emitting graphical keys.
  if (report.findings.some(f => f.check.startsWith("gui."))) throw Error("Overlapping simulation and browser findings");
  const find = [...report.findings, ...R.annotate(collector.list(), known)];
  find.sort((a, b) => R.SEV[a.sev] - R.SEV[b.sev] || a.system.localeCompare(b.system) || a.check.localeCompare(b.check));
  if (find.some(f => !f.known && !f.extra?.observation && R.SEV[f.sev] <= R.SEV.high)) {
    throw Error("Combined full QA found an untriaged high or critical finding");
  }
  const originalReportDigest = digest(reportFile);
  const careers = Object.keys(proof.durations).map(key => {
    if (!/^[a-f0-9]{16}$/.test(key)) throw Error("Invalid assembled case identifier");
    return read(path.join(dir, "jobs", key + ".json"));
  })
    .filter(row => row.job.type === "play").map(row => row.res);
  for (const file of Object.keys(gui.screenshots)) {
    fs.mkdirSync(path.join(dir, "screens"), { recursive: true });
    fs.copyFileSync(path.join(guiDir, file), path.join(dir, file), fs.constants.COPYFILE_EXCL);
  }
  report.findings = find;
  report.summary = R.summarize(find);
  report.backlog = R.knownStatus(find, known);
  report.coverage.push(...gui.result.coverage);
  report.limits = report.limits.filter(x => !x.startsWith("Graphical checks were not run"));
  report.limits.push(...gui.result.limits);
  report.timings["graphical checks"] = gui.seconds;
  report.fixes = qa("lab/witness").verdictsFromRuns(report, known, careers);
  const finishedAt = new Date();
  report.when = finishedAt.toISOString().replace("T", " ").slice(0, 19);
  report.finishedAt = finishedAt.toISOString();
  report.durationSec = (finishedAt.getTime() - Date.parse(prov.startedAt)) / 1000;
  report.combined = { ...source, workflowCommit: process.env.GITHUB_SHA, cases: proof.cases, shards: proof.count,
    assembly: { startedAt: prov.startedAt, finishedAt: report.finishedAt, seconds: report.durationSec },
    simulationReportSha256: originalReportDigest, simulationProofSha256: digest(proofFile),
    graphicalEvidenceSha256: digest(guiFile), graphicalProvenance: gui.provenance };
  fs.copyFileSync(reportFile, path.join(dir, "simulation-report.json"), fs.constants.COPYFILE_EXCL);
  fs.copyFileSync(guiFile, path.join(dir, "gui.json"), fs.constants.COPYFILE_EXCL);
  R.write(dir, report);
  console.log(JSON.stringify({ cases: proof.cases, careers: careers.length, summary: report.summary, timings: report.timings }));
}

async function main() {
  const [action, dir, guiDir, shards] = process.argv.slice(2);
  if (action === "gui" && dir && !guiDir) await runGui(dir);
  else if (action === "assemble" && dir && guiDir && /^[1-9]\d*$/.test(shards)) assemble(dir, guiDir, Number(shards));
  else throw Error("Expected gui OUT or assemble SIMULATION GUI SHARDS");
}

main().catch(error => { console.error(error); process.exitCode = 1; });
