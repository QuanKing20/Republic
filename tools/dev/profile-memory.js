#!/usr/bin/env node
"use strict";
// Runtime memory profile of the development tools, so their cost is known rather than guessed.
//   node --expose-gc tools/dev/profile-memory.js [--out=qa-report/toolkit]
// Measures retained heap after a forced collection for each structure (dependency map, scope-aware map, repository
// index, scheduler queue) and the peak resident set of the process. No network, no service, no repository download.
const fs = require("node:fs"), path = require("node:path"), os = require("node:os");
const ROOT = path.resolve(__dirname, "../..");
const args = process.argv.slice(2), opt = Object.fromEntries(args.filter(a => a.startsWith("--")).map(a => { const [k, v] = a.slice(2).split("="); return [k, v === undefined ? true : v]; }));
const gc = global.gc;
if (!gc) { console.error("Run with node --expose-gc so retained memory can be measured after a collection."); process.exit(2); }

const MB = 1048576;
const snap = () => { gc(); const m = process.memoryUsage(); return { heap: m.heapUsed / MB, rss: m.rss / MB, external: m.external / MB }; };
const rows = [];
function measure(label, build) {
  const before = snap(), t0 = process.hrtime.bigint();
  const value = build();
  const ms = Number(process.hrtime.bigint() - t0) / 1e6, after = snap();
  rows.push({ label, retainedMB: +(after.heap - before.heap).toFixed(1), ms: +ms.toFixed(0), rssMB: +after.rss.toFixed(0) });
  return value;
}

const base = snap();
const { build, search } = require("./depmap");
const map = measure("dependency map (default)", () => build(ROOT));
const scoped = measure("dependency map (scope-aware)", () => build(ROOT, { scoped: true }));
measure("24 briefings on the default map", () => { const tasks = JSON.parse(fs.readFileSync(path.join(ROOT, "tools/dev/eval/tasks.json"), "utf8")).cases; for (const c of tasks) search(map, c.subject, 4); });
const intel = measure("repository index (intel.js)", () => require("./intel").readRepository(ROOT).index);
measure("24 locator queries", () => { const tasks = JSON.parse(fs.readFileSync(path.join(ROOT, "tools/dev/eval/tasks.json"), "utf8")).cases; const { locate } = require("./intel"); for (const c of tasks) locate(intel, c.subject, 4); });
const qdir = fs.mkdtempSync(path.join(os.tmpdir(), "rep-mem-"));
measure("scheduler queue of 500 jobs", () => {
  const { Scheduler } = require("../qa/lab/scheduler");
  const s = new Scheduler({ journal: path.join(qdir, "j.json"), gov: () => ({ workers: 0, pause: true, waitMs: 1 }), runner: async () => ({ ok: true }) });
  for (let i = 0; i < 500; i++) s.add({ id: "j" + i, class: "test", cmd: process.execPath, args: ["-e", "0"] });
  return s;
});
fs.rmSync(qdir, { recursive: true, force: true });
const end = snap();
const summary = {
  generatedAt: new Date().toISOString(), node: process.version, platform: process.platform, cores: os.cpus().length, totalMB: Math.round(os.totalmem() / MB),
  baseline: { heapMB: +base.heap.toFixed(1), rssMB: +base.rss.toFixed(0) }, peak: { heapMB: +end.heap.toFixed(1), rssMB: +end.rss.toFixed(0), highWaterRSSMB: +(process.resourceUsage().maxRSS / 1024).toFixed(0) }, rows,
  limits: ["Retained heap is measured after a forced collection in one process; numbers move with the Node version and the sampled files.",
    "The queue is built but never run, so its runners and child processes are not included.",
    "Peak RSS includes the whole Node process, not only the tool's structures."],
};
const out = path.resolve(ROOT, opt.out || "qa-report/toolkit");
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, "memory.json"), JSON.stringify(summary, null, 1) + "\n");
const lines = [
  `# Development toolkit runtime memory — Node ${summary.node}`, "",
  `Machine: ${summary.cores} cores, ${summary.totalMB} MB RAM. Baseline heap ${summary.baseline.heapMB} MB, RSS ${summary.baseline.rssMB} MB; peak heap ${summary.peak.heapMB} MB, high-water RSS ${summary.peak.highWaterRSSMB} MB.`, "",
  "| Structure | Retained heap | Build time | RSS after |", "|---|---|---|---|",
  ...rows.map(r => `| ${r.label} | ${r.retainedMB >= 0 ? "+" : ""}${r.retainedMB} MB | ${r.ms} ms | ${r.rssMB} MB |`), "",
  ...summary.limits.map(l => `- ${l}`),
];
fs.writeFileSync(path.join(out, "memory.md"), lines.join("\n") + "\n");
console.log(lines.join("\n"));
