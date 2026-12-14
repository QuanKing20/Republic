"use strict";
// Command line for the work scheduler. It coordinates the four local workloads behind one queue and one journal, so a
// test run, a browser pass, an Ollama request and a ComfyUI render never fight over the machine. It starts no service and
// installs nothing: a missing service is reported, not launched.
//
//   node tools/qa/lab/queue-cli.js --test=dev-toolkit-scheduler --browser=tools/qa/qa-ui.js --ollama --comfy
//   node tools/qa/lab/queue-cli.js --plan=qa-plan.json --workers=3
//   node tools/qa/lab/queue-cli.js --status
//
// A plan is JSON: { "jobs": [ { "id": "...", "class": "test|browser|ollama|comfyui", "cmd": "...", "args": [], "priority": 0 } ] }.
const fs = require("node:fs"), path = require("node:path"), os = require("node:os");
const { Scheduler } = require("./scheduler");
const resources = require("./resources");

const args = process.argv.slice(2);
const flag = (n, dflt) => { const a = args.find(x => x === `--${n}` || x.startsWith(`--${n}=`)); if (!a) return dflt; return a.includes("=") ? a.split("=").slice(1).join("=") : true; };
const repo = path.resolve(__dirname, "../../..");
const journal = path.resolve(repo, ".qa-cache/scheduler-journal.json");
const OLLAMA = process.env.OLLAMA_HOST ? `http://${process.env.OLLAMA_HOST.replace(/^https?:\/\//, "")}/api/tags` : "http://127.0.0.1:11434/api/tags";
const COMFY = process.env.COMFYUI_URL ? process.env.COMFYUI_URL.replace(/\/$/, "") + "/system_stats" : "http://127.0.0.1:8188/system_stats";

function nodeJob(id, class_, script, priority = 0) {
  return { id, class: class_, cmd: process.execPath, args: [script], cwd: repo, priority };
}

function plan() {
  const jobs = [];
  const t = flag("test", null), b = flag("browser", null), planFile = flag("plan", null);
  if (planFile) {
    const p = JSON.parse(fs.readFileSync(path.resolve(repo, String(planFile)), "utf8"));
    for (const j of p.jobs || []) jobs.push({ ...j, cwd: j.cwd || repo });
  }
  if (t) {
    const pat = t === true ? "" : String(t);
    jobs.push({ id: "test:" + (pat || "all"), class: "test", cmd: process.execPath, args: ["--test", pat ? `tests/${pat}.test.js` : "tests/*.test.js"], cwd: repo, priority: 2 });
  }
  if (b) jobs.push(nodeJob("browser:" + String(b), "browser", String(b === true ? "tools/qa/qa-ui.js" : b), 1));
  if (args.includes("--ollama")) jobs.push({ id: "ollama:health", class: "ollama", http: { url: OLLAMA, timeoutMs: 4000 }, priority: 0 });
  if (args.includes("--comfy")) jobs.push({ id: "comfy:health", class: "comfyui", http: { url: COMFY, timeoutMs: 4000 }, priority: 0 });
  return jobs;
}

(async () => {
  if (args.includes("--status")) {
    const j = fs.existsSync(journal) ? JSON.parse(fs.readFileSync(journal, "utf8")) : { entries: {} };
    const p = resources.probe();
    console.log(JSON.stringify({ journal, entries: Object.values(j.entries).slice(-20), machine: resources.describe({ ...resources.budget(p), probe: p }) }, null, 1));
    return;
  }
  const jobs = plan();
  if (!jobs.length) { console.error("nothing to do: pass --test=<name>, --browser=<script>, --ollama, --comfy or --plan=<file.json>"); process.exitCode = 2; return; }
  const workers = +(flag("workers", 0) || 0) || undefined;
  const gov = resources.governor({ max: 8, want: workers });
  const s = new Scheduler({ journal, gov: (force, own) => { const b = gov(force, own); return { workers: b.workers, pause: b.pause, why: b.why }; }, cwd: repo });
  for (const job of jobs) { const a = s.add(job); if (a.cached) console.log(`cached ${job.id}`); if (a.blocked) console.log(`blocked ${job.id}: ${a.reason}`); }
  console.log(`queue: ${s.jobs.length} to run, journal ${path.relative(repo, journal)}`);
  const out = await s.run();
  for (const r of out.results) {
    const status = r.result.ok ? "ok" : r.result.deferred ? "deferred" : "failed";
    console.log(`${status.padEnd(8)} ${r.key}${r.result.ms ? " " + r.result.ms + " ms" : ""}${r.result.error ? " — " + r.result.error : ""}`);
  }
  console.log(`scheduled ${out.results.length}, skipped ${out.skipped} (already done), joined ${out.duplicates}, recovered ${out.interrupted}`);
  process.exitCode = out.results.every(r => r.result.ok) ? 0 : 1;
})().catch(e => { console.error(e.stack || e.message); process.exitCode = 1; });
