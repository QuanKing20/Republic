"use strict";
// CH60 CPU sampling profile (Node --cpu-prof, 1 ms interval): one excluded run per arm on B60-2.
const fs = require("node:fs"), path = require("node:path"), os = require("node:os"), { spawnSync } = require("node:child_process");
const ROOT = path.resolve(__dirname, "../..");
const OUT = path.join(ROOT, "docs/ch60/raw/profile");
fs.mkdirSync(OUT, { recursive: true });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ch60-profile-"));
const arms = ["legacy", "c", "ct", "p"];
const env = { ...process.env }; delete env.NODE_OPTIONS; delete env.CH60_ARM; delete env.CH60_NO_PLIB;
function normUrl(u) {
  if (!u) return "";
  if (u.startsWith("file://")) {
    try { u = require("node:url").fileURLToPath(u); } catch {}
  }
  const rel = path.relative(ROOT, u).replace(/\\/g, "/");
  if (!rel.startsWith("..")) return rel;
  return path.basename(u);
}
const summary = { schema: "ch60-profile/1", at: new Date().toISOString(), job: "B60-2", runtime: process.version, sampling: { profiler: "node --cpu-prof", intervalUs: 1000, runsPerArm: 1, excludedFromBenchmark: true, note: "sampling adds profiler overhead; use for hot-path ranking only" }, arms: {} };
for (const arm of arms) {
  const name = arm + ".cpuprofile";
  const out = path.join(OUT, `run-${arm}.json`);
  const r = spawnSync(process.execPath, ["--cpu-prof", "--cpu-prof-interval=1000", `--cpu-prof-dir=${tmp}`, `--cpu-prof-name=${name}`, path.join(ROOT, "docs/ch60/bench-run.cjs"), "--job", "B60-2", "--arm", arm, "--out", out], { cwd: ROOT, env, encoding: "utf8", timeout: 600000 });
  if (r.status !== 0) throw Error("profile run failed " + arm + ": " + (r.stderr || "").slice(0, 1000));
  const prof = JSON.parse(fs.readFileSync(path.join(tmp, name), "utf8"));
  const run = JSON.parse(fs.readFileSync(out, "utf8"));
  const nodes = new Map(prof.nodes.map(n => [n.id, n]));
  const self = new Map();
  let totalUs = 0, samples = 0;
  for (let i = 0; i < prof.samples.length; i++) {
    const dt = prof.timeDeltas[i] || 0;
    if (dt <= 0) continue;
    totalUs += dt; samples++;
    const n = nodes.get(prof.samples[i]);
    if (!n) continue;
    const cf = n.callFrame;
    const key = (cf.functionName || "(anonymous)") + "@" + normUrl(cf.url) + ":" + (cf.lineNumber + 1);
    self.set(key, (self.get(key) || 0) + dt);
  }
  const top = [...self.entries()].sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, us]) => ({ site: k, selfMs: +(us / 1000).toFixed(2), pct: +(100 * us / totalUs).toFixed(2) }));
  const grouped = new Map();
  for (const [k, us] of self) {
    const file = k.slice(k.indexOf("@") + 1, k.lastIndexOf(":"));
    grouped.set(file, (grouped.get(file) || 0) + us);
  }
  const topFiles = [...grouped.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15).map(([file, us]) => ({ file, selfMs: +(us / 1000).toFixed(2), pct: +(100 * us / totalUs).toFixed(2) }));
  summary.arms[arm] = { run: { stepsMs: run.stepsMs, observerMs: run.observerMs, autosaveMs: run.autosaveMs, totalMs: run.totalMs, plainBytes: run.sizes.plainBytes }, profile: { samples, totalSelfMs: +(totalUs / 1000).toFixed(2), top, topFiles } };
  spawnSync(process.execPath, ["-e", "0"], { encoding: "utf8" }); // no-op keeps each profile run isolated
  console.log(JSON.stringify({ arm, totalMs: +((totalUs / 1000)).toFixed(1), samples, top: top.slice(0, 8) }));
}
fs.rmSync(tmp, { recursive: true, force: true });
fs.writeFileSync(path.join(ROOT, "docs/ch60/raw/profile-summary.json"), JSON.stringify(summary, null, 1) + "\n");
console.log("profile summary written");
