"use strict";
// Read GitHub evidence and retrieve a revision-labelled desktop candidate.
// node tools/qa/lab/release-evidence.js --revision=<40 hex> [--out=DIR]
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { execFileSync } = require("node:child_process");

const repo = "QuanKing20/Federalis";
const branch = "chatgpt/next-acceptance-validation";
const workflow = "next-acceptance-validation.yml";
const prs = [110, 112, 113, 137, 140, 141, 143];
const root = path.resolve(__dirname, "../../..");
const exact = /^[0-9a-f]{40}$/;

function gh(args) {
  return execFileSync("gh", [...args, "-R", repo], { encoding: "utf8", timeout: 120000, maxBuffer: 4 * 1024 ** 2, windowsHide: true });
}

function selectRun(runs, revision) {
  if (!exact.test(revision)) throw Error("Supply a full lowercase commit SHA");
  return runs.find(run => run.headSha === revision && run.headBranch === branch && run.event === "push" &&
    run.jobs?.some(job => job.name === "release-build" && job.status === "completed" && job.conclusion === "success")) || null;
}

function packageFiles(dir) {
  const names = ["REVISION.txt", "SHA256SUMS", "Federalis.zip"];
  for (const candidate of [dir, path.join(dir, "dist")]) {
    if (names.every(name => fs.existsSync(path.join(candidate, name)))) return names.map(name => path.join(candidate, name));
  }
  throw Error("Incomplete candidate artifact");
}

function verifyPackage(dir, revision) {
  const [marker, manifest, zip] = packageFiles(dir);
  if (fs.readFileSync(marker, "utf8").trim() !== revision) throw Error("Package revision mismatch");
  const claimed = /^([0-9a-f]{64}) [ *]dist\/Federalis\.zip$/.exec(fs.readFileSync(manifest, "utf8").trim())?.[1];
  const bytes = fs.readFileSync(zip);
  const actual = crypto.createHash("sha256").update(bytes).digest("hex");
  if (!claimed || actual !== claimed || bytes.readUInt32LE(0) !== 0x04034b50) throw Error("Package checksum or ZIP signature mismatch");
  return { revision, sha256: actual, bytes: bytes.length, file: zip };
}

async function retrieve(run, revision, output) {
  fs.mkdirSync(output, { recursive: true });
  output = fs.realpathSync(output);
  const target = path.join(output, "federalis-" + revision.slice(0, 12));
  if (fs.existsSync(target)) return verifyPackage(target, revision);
  for (let attempt = 1; ; attempt++) {
    const tmp = fs.mkdtempSync(path.join(output, ".federalis-download-"));
    try {
      gh(["run", "download", String(run.databaseId), "--name", "federalis-desktop-candidate-" + revision, "--dir", tmp]);
      verifyPackage(tmp, revision);
      try { fs.renameSync(tmp, target); }
      catch (error) { if (!fs.existsSync(target)) throw error; }
      return verifyPackage(target, revision);
    } catch (error) {
      if (attempt === 3) throw error;
      await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
    } finally {
      if (fs.existsSync(tmp)) {
        const actual = fs.realpathSync(tmp);
        if (path.dirname(actual) !== output || !path.basename(actual).startsWith(".federalis-download-")) throw Error("Unexpected download path");
        fs.rmSync(actual, { recursive: true, force: true });
      }
    }
  }
}

async function main() {
  const args = process.argv.slice(2);
  const revision = args.find(a => a.startsWith("--revision="))?.slice(11);
  const output = path.resolve(args.find(a => a.startsWith("--out="))?.slice(6) || path.join(root, "qa-report", "playable"));
  if (!revision || !exact.test(revision)) throw Error("Supply --revision=<full commit SHA>");
  const pullRequests = prs.map(number => JSON.parse(gh(["pr", "view", String(number), "--json", "number,state,headRefOid,baseRefOid,reviewDecision,url"])));
  const candidates = JSON.parse(gh(["run", "list", "--workflow", workflow, "--commit", revision, "--limit", "6",
    "--json", "databaseId,headSha,headBranch,event,url,conclusion,status"])).filter(item => item.headSha === revision && item.headBranch === branch && item.event === "push");
  const runs = candidates.map(run => ({ ...run, jobs: JSON.parse(gh(["run", "view", String(run.databaseId), "--json", "jobs"])).jobs
    .map(({ name, status, conclusion }) => ({ name, status, conclusion })) }));
  const run = selectRun(runs, revision);
  const pkg = run ? await retrieve(run, revision, output) : null;
  let benchmarks = [];
  const evidenceFile = path.join(root, "qa-report", "audit-evidence.json");
  if (fs.existsSync(evidenceFile)) benchmarks = JSON.parse(fs.readFileSync(evidenceFile, "utf8")).benchmarks || [];
  const evidence = { capturedAt: new Date().toISOString(), revision, pullRequests, runs, package: pkg, benchmarks };
  fs.mkdirSync(path.dirname(evidenceFile), { recursive: true });
  const tmpEvidence = evidenceFile + "." + process.pid + ".tmp";
  fs.writeFileSync(tmpEvidence, JSON.stringify(evidence, null, 2) + "\n");
  fs.renameSync(tmpEvidence, evidenceFile);
  console.log(JSON.stringify({ revision, package: pkg, run: run?.url, combined: run?.jobs.find(job => job.name === "combined-full") }, null, 2));
  if (!pkg) process.exitCode = 2;
}

if (require.main === module) main().catch(error => { console.error(error.message); process.exitCode = 1; });
module.exports = { selectRun, verifyPackage };
