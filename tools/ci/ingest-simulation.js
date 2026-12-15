#!/usr/bin/env node
"use strict";
// Refresh a distributed-simulation timing profile from the case artifacts of a hosted run.
//   gh run download <run> -n simulation-1-shard-1 -D cases/shard-1   (repeat for every shard)
//   node tools/ci/ingest-simulation.js --from=cases --run=<run id> --tree=<sha> --out=tools/ci/simulation-times-1214.json
//   node tools/ci/ingest-simulation.js --from=cases --run=<run id> --tree=<sha> --plan=full --out=tools/ci/simulation-times-1214.json
// Each artifact holds jobs/<case key>.json with the measured wall time of one full-simulation case. Normally the case set
// must match the profile it replaces, so the profile's caseDigest and seed stay valid. With --plan=full the artifacts
// must cover the complete canonical case inventory, which rebuilds a profile after the plan grew. Nothing is downloaded.
const fs = require("node:fs"), path = require("node:path"), { createHash } = require("node:crypto");
const args = process.argv.slice(2);
const opt = Object.fromEntries(args.filter(a => a.startsWith("--")).map(a => { const [k, v] = a.slice(2).split("="); return [k, v === undefined ? true : v]; }));
const ROOT = path.resolve(__dirname, "../..");

function readArtifacts(root) {
  const durations = {}, seen = new Map();
  const dirs = fs.readdirSync(root, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name).sort();
  if (!dirs.length) throw Error("No shard directories in " + root);
  for (const dir of dirs) {
    const jobs = path.join(root, dir, "jobs");
    if (!fs.existsSync(jobs)) throw Error("Shard directory " + dir + " has no jobs directory");
    for (const name of fs.readdirSync(jobs).sort()) {
      if (!/^[a-f0-9]{16}\.json$/.test(name)) throw Error("Unexpected case file " + name);
      const key = name.slice(0, -5);
      if (seen.has(key)) throw Error("Case " + key + " appears in " + seen.get(key) + " and " + dir);
      const r = JSON.parse(fs.readFileSync(path.join(jobs, name), "utf8"));
      if (r.ok !== true || !Number.isSafeInteger(r.wall) || r.wall < 1) throw Error("Case " + key + " has no measured wall time");
      durations[key] = r.wall;
      seen.set(key, dir);
    }
  }
  return durations;
}

function ingest({ from, run, tree, out, base, plan }) {
  const durations = readArtifacts(path.resolve(ROOT, from));
  let expected, seed, caseDigest;
  if (plan) {
    const { plan: casePlan } = require("../qa/lab/case-plan");
    const { caseKeys, SEED } = require("../qa/lab/distributed-careers");
    const ids = caseKeys(casePlan(plan, {})).sort();
    if (!ids.length) throw Error("Unknown plan " + plan);
    expected = ids;
    seed = SEED;
    caseDigest = createHash("sha256").update(ids.join("\n")).digest("hex");
  } else {
    const previous = JSON.parse(fs.readFileSync(path.resolve(ROOT, base), "utf8"));
    expected = Object.keys(previous.durations).sort();
    seed = previous.seed;
    caseDigest = previous.caseDigest;
  }
  const keys = Object.keys(durations).sort();
  if (keys.join("\n") !== expected.join("\n")) throw Error(plan
    ? `The artifacts cover ${keys.length} cases and the ${plan} plan has ${expected.length}; refusing an incomplete case set`
    : `The artifacts cover ${keys.length} cases and the profile ${expected.length}; the plan changed, so the profile must be rebuilt from a full run`);
  if (!/^[1-9]\d*$/.test(String(run))) throw Error("Use --run=<workflow run id>");
  if (!/^[a-f0-9]{40}$/.test(String(tree))) throw Error("Use --tree=<40-character commit>");
  const next = { run: String(run), tree: String(tree), seed, caseDigest, durations };
  fs.writeFileSync(path.resolve(ROOT, out), JSON.stringify(next, null, 2) + "\n");
  const total = keys.reduce((a, k) => a + durations[k], 0) / 1000;
  return { cases: keys.length, total, out, slowest: keys.map(k => [k, durations[k]]).sort((a, b) => b[1] - a[1]).slice(0, 4) };
}

if (require.main === module) {
  try {
    const out = opt.out || "tools/ci/simulation-times-1214.json";
    const base = opt.base || "tools/ci/simulation-times-242.json";
    const r = ingest({ from: opt.from, run: opt.run, tree: opt.tree, out, base: opt.plan ? undefined : base, plan: opt.plan });
    console.log(`${r.cases} cases, ${r.total.toFixed(0)} s of measured work; slowest ${r.slowest.map(([k, v]) => k + " " + (v / 1000).toFixed(0) + "s").join(", ")}`);
    console.log("wrote " + r.out);
  } catch (e) { console.error("ingest failed: " + e.message); process.exit(2); }
}
module.exports = { ingest, readArtifacts };
