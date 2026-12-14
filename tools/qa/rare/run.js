"use strict";
// node tools/qa/rare/run.js --set=calib|holdout [--arms=bots,personas,engine] [--islands=24] [--budget=360] [--workers=4] [--out=qa-report/rare] [--weights=file]
// Islands are fixed by (set, index): state, party, start type and base seed come from a hash, so every arm and every rerun sees the same worlds.
// Calibration islands (seeds from 7000) are used to build the situation catalog and the rarity weights; holdout islands (seeds from 91000) are scored once.
const fs = require("node:fs"), path = require("node:path"), cp = require("node:child_process");
const SETS = { calib: { seed0: 7000, tag: "c" }, holdout: { seed0: 91000, tag: "h" }, probe: { seed0: 52000, tag: "p" } };
const STATES = ["AL", "AK", "AZ", "AR", "CA", "CO", "CT", "DE", "FL", "GA", "HI", "ID", "IL", "IN", "IA", "KS", "KY", "LA", "ME", "MD", "MA", "MI", "MN", "MS", "MO", "MT", "NE", "NV", "NH", "NJ", "NM", "NY", "NC", "ND", "OH", "OK", "OR", "PA", "RI", "SC", "SD", "TN", "TX", "UT", "VT", "VA", "WA", "WV", "WI", "WY"];
const { hash } = require("./persona");
function islands(set, n, budget) {
  const S = SETS[set]; if (!S) throw new Error("unknown set " + set);
  return Array.from({ length: n }, (_, ix) => ({ set, ix, st: STATES[Math.floor(hash("st", set, ix) * 50)], pt: hash("pt", set, ix) < .5 ? "D" : "R", start: hash("start", set, ix) < .75 ? "office" : "citizen", sd: S.seed0 + ix * 13, budget }));
}
if (require.main === module) {
  const arg = (k, d) => { const a = process.argv.find(x => x.startsWith("--" + k + "=")); return a ? a.slice(k.length + 3) : d; };
  if (process.env.RARE_JOB) { // child: run one island and write its record
    const spec = JSON.parse(process.env.RARE_JOB), L = require("./lab");
    if (spec.priorFile) spec.prior = JSON.parse(fs.readFileSync(spec.priorFile, "utf8"));
    if (spec.weightsFile) spec.weights = JSON.parse(fs.readFileSync(spec.weightsFile, "utf8"));
    const out = L.runIsland(spec); fs.writeFileSync(spec.file, JSON.stringify(out)); process.exit(0);
  }
  const set = arg("set", "holdout"), N = +arg("islands", 24), B = +arg("budget", 360), W = +arg("workers", 4), OUT = arg("out", "qa-report/rare"), arms = arg("arms", "bots,personas,engine").split(",");
  const dir = path.join(OUT, set); fs.mkdirSync(dir, { recursive: true });
  const jobs = []; for (const isl of islands(set, N, B)) for (const arm of arms) { const file = path.join(dir, `${arm}-${isl.ix}.json`); if (!fs.existsSync(file)) jobs.push({ ...isl, arm, file, weightsFile: arg("weights", "") || undefined, priorFile: arg("prior", "") || undefined, keepToks: arg("keep", "") === "1", params: Object.fromEntries(arg("p", "").split(",").filter(Boolean).map(x => x.split("=")).map(([k, v]) => [k, +v])) }); }
  console.log(`${jobs.length} jobs, ${W} workers, budget ${B} quarters per island and arm`); let run = 0, done = 0; const t0 = Date.now();
  const next = () => { if (!jobs.length) return; const j = jobs.shift(); run++;
    const c = cp.spawn(process.execPath, ["--max-old-space-size=3000", __filename], { env: { ...process.env, RARE_JOB: JSON.stringify(j) }, stdio: ["ignore", "inherit", "inherit"] });
    c.on("exit", code => { run--; done++; if (code) console.log("job failed", j.arm, j.ix, code); process.stdout.write(`\r${done} done, ${Math.round((Date.now() - t0) / 1000)}s`); next(); }); };
  for (let i = 0; i < W; i++) next();
  const iv = setInterval(() => { if (!run && !jobs.length) { clearInterval(iv); console.log("\nfinished in", Math.round((Date.now() - t0) / 1000), "s"); } }, 500);
}
module.exports = { islands, SETS, STATES };
