"use strict";
// CI efficiency, as analysis and as small pure helpers. Nothing here edits a workflow or starts a run.
const fs = require("node:fs"), path = require("node:path");
const ROOT = path.resolve(__dirname, "../..");
/** Read each workflow's triggers, concurrency and whether it runs the test suite. A line scanner, not a YAML parser: enough for the shapes in this repository. */
function workflows(dir = path.join(ROOT, ".github/workflows")) {
  const out = []; for (const f of fs.readdirSync(dir).filter(x => /\.ya?ml$/.test(x)).sort()) {
    const text = fs.readFileSync(path.join(dir, f), "utf8"), name = (text.match(/^name:\s*(.+)$/m) || [])[1] || f;
    const on = text.match(/^on:\s*([\s\S]*?)(?=^\S)/m), onText = on ? on[1] : (text.match(/^on:\s*(.*)$/m) || [])[1] || "";
    const trig = ["pull_request", "push", "workflow_dispatch", "schedule", "workflow_run", "workflow_call", "merge_group"].filter(t => new RegExp(`(^|\\s|\\[|,)${t}(\\s*:|\\s*,|\\s*\\]|$)`, "m").test(onText + "\n" + (text.match(/^on:.*$/m) || [""])[0]));
    const conc = /^concurrency:/m.test(text), cancel = /cancel-in-progress:\s*true/.test(text);
    out.push({ file: f, name: name.replace(/['"]/g, "").trim(), triggers: trig, concurrency: conc, cancelInProgress: cancel, runsTests: /node\s+--test|npm\s+(run\s+)?test|shard\.js/.test(text), paths: /^\s+paths(-ignore)?:/m.test(text) });
  } return out;
}
/** Findings that cost runner minutes: PR+push without cancellation (the same commit tested twice), and several workflows running the full suite on one event. */
function findings(ws) {
  const f = [];
  for (const w of ws) { if (w.triggers.includes("pull_request") && w.triggers.includes("push") && !w.concurrency) f.push({ file: w.file, kind: "duplicate-trigger", text: "runs on both push and pull_request with no concurrency group: a PR branch push can run it twice" });
    if ((w.triggers.includes("pull_request") || w.triggers.includes("push")) && !w.cancelInProgress && w.runsTests) f.push({ file: w.file, kind: "no-cancel", text: "runs tests without cancel-in-progress: superseded commits keep running" }); }
  for (const ev of ["pull_request", "push"]) { const same = ws.filter(w => w.triggers.includes(ev) && w.runsTests); if (same.length > 1) f.push({ file: same.map(w => w.file).join(", "), kind: "overlapping-suites", text: `${same.length} workflows run test suites on ${ev}; confirm each is a different suite or share the result by revision` }); }
  return f;
}
/** Exact-revision evidence reuse. A passing result for the same kind at the same commit (or, with a map, the same tree) means the run need not repeat. A failure is never reused as a skip. */
function reuse(task, kind, revision, treeOf = {}) {
  const ev = (task.evidence || []).filter(e => e.kind === kind && e.result === "pass");
  const exact = ev.find(e => e.revision === revision); if (exact) return { run: false, reason: "passed at this exact revision", evidence: exact, basis: "revision" };
  const tree = treeOf[revision]; if (tree) { const same = ev.find(e => treeOf[e.revision] === tree); if (same) return { run: false, reason: "passed at a commit with an identical tree", evidence: same, basis: "tree" }; }
  return { run: true, reason: ev.length ? "only older revisions passed" : "no passing evidence", basis: null };
}
/** Dependency-aware list scheduling. jobs: [{id, sec, deps}] on `workers` machines. Longest remaining path first. Returns a PREDICTION from the given durations. */
function schedule(jobs, workers) {
  const by = new Map(jobs.map(j => [j.id, j])), memo = new Map();
  const down = id => { if (memo.has(id)) return memo.get(id); const j = by.get(id); let best = 0; for (const k of jobs) if ((k.deps || []).includes(id)) best = Math.max(best, down(k.id)); const v = j.sec + best; memo.set(id, v); return v; };
  const done = new Map(), free = Array(workers).fill(0), plan = []; let left = jobs.map(j => j.id);
  while (left.length) {
    const ready = left.filter(id => (by.get(id).deps || []).every(d => done.has(d))); if (!ready.length) throw new Error("dependency cycle among " + left.join(", "));
    ready.sort((a, b) => down(b) - down(a) || (a < b ? -1 : 1));
    let w = 0; for (let i = 1; i < workers; i++) if (free[i] < free[w]) w = i;
    const id = ready[0], j = by.get(id), start = Math.max(free[w], ...(j.deps || []).map(d => done.get(d))), end = start + j.sec; free[w] = end; done.set(id, end); plan.push({ id, worker: w, start, end }); left = left.filter(x => x !== id);
  }
  const makespan = Math.max(...plan.map(p => p.end), 0), serial = jobs.reduce((a, j) => a + j.sec, 0), critical = Math.max(...jobs.map(j => down(j.id)), 0);
  return { plan, makespan, serial, critical, speedup: makespan ? serial / makespan : 1, utilization: makespan ? serial / (makespan * workers) : 1, predicted: true };
}
/** Recorded per-file seconds from tools/ci/test-times.json (read only) packed longest-first onto n shards: the prediction tools/ci/shard.js makes, restated without running it. */
function shardPrediction(n, timesFile = path.join(ROOT, "tools/ci/test-times.json")) {
  const t = JSON.parse(fs.readFileSync(timesFile, "utf8")).files || {}, items = Object.entries(t).filter(([, s]) => s > 0).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)), load = Array(n).fill(0);
  for (const [, s] of items) { let k = 0; for (let i = 1; i < n; i++) if (load[i] < load[k]) k = i; load[k] += s; }
  const total = items.reduce((a, [, s]) => a + s, 0); return { files: items.length, total, shards: load, longest: Math.max(...load), ideal: total / n, predicted: true };
}
module.exports = { workflows, findings, reuse, schedule, shardPrediction };
