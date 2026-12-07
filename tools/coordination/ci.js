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

/** Wall-clock minutes a run occupied (queue time excluded when run_started_at is known). Only completed runs have a duration. */
const minutes = r => (r.status === "completed" && r.updated_at ? Math.min(360, Math.max(0, (Date.parse(r.updated_at) - Date.parse(r.run_started_at || r.created_at)) / 60e3)) : 0);
/**
 * Redundant CI execution from a list of workflow runs (the shape of GET /actions/runs, trimmed). Measured from timestamps; minutes are wall-clock run time, not billable minutes.
 *  duplicate    the same workflow ran again at the same commit (a second trigger or a re-run): the earlier one repeated its result
 *  superseded   a run kept going after a newer commit on the same branch had already started the same workflow: everything after that moment is work nobody will read
 *  cancelled    runs already stopped early (cancel-in-progress doing its job), shown so the saving can be seen
 * A workflow that shows superseded minutes and has no concurrency group (from `workflows()`) gets a recommendation. Nothing is edited.
 */
function redundancy(runs, o = {}) {
  const ws = Object.fromEntries((o.workflows || []).map(w => [w.name, w])), by = {}, groups = {};
  for (const r of runs) { const w = (by[r.name] = by[r.name] || { name: r.name, runs: 0, minutes: 0, duplicates: 0, duplicateMin: 0, superseded: 0, supersededMin: 0, cancelled: 0, cancelledMin: 0, skipped: 0, reruns: 0 }); w.runs++; w.minutes += minutes(r);
    if (r.conclusion === "cancelled") { w.cancelled++; w.cancelledMin += minutes(r); } else if (r.conclusion === "skipped") w.skipped++; if ((r.run_attempt || 1) > 1) w.reruns++;
    (groups[r.name + "|" + r.head_sha] = groups[r.name + "|" + r.head_sha] || []).push(r); }
  for (const g of Object.values(groups)) if (g.length > 1) { g.sort((a, b) => (a.created_at < b.created_at ? -1 : 1)); for (const r of g.slice(0, -1)) if (r.conclusion !== "cancelled" && r.conclusion !== "skipped") { const w = by[r.name]; w.duplicates++; w.duplicateMin += minutes(r); } }
  const lanes = {}; for (const r of runs) if (r.event === "pull_request" || r.event === "push") (lanes[r.name + "|" + r.head_branch] = lanes[r.name + "|" + r.head_branch] || []).push(r);
  for (const l of Object.values(lanes)) { l.sort((a, b) => (a.created_at < b.created_at ? -1 : 1)); for (let i = 0; i < l.length; i++) { const r = l[i]; if (r.conclusion === "cancelled" || r.conclusion === "skipped" || r.status !== "completed") continue;
    const next = l.slice(i + 1).find(x => x.head_sha !== r.head_sha); if (!next) continue; const over = (Date.parse(r.updated_at) - Date.parse(next.created_at)) / 60e3; if (over > 0.5) { const w = by[r.name]; w.superseded++; w.supersededMin += Math.min(over, minutes(r)); } } }
  const list = Object.values(by).map(w => ({ ...w, minutes: r1(w.minutes), duplicateMin: r1(w.duplicateMin), supersededMin: r1(w.supersededMin), cancelledMin: r1(w.cancelledMin), concurrency: ws[w.name] ? ws[w.name].concurrency : null, cancelInProgress: ws[w.name] ? ws[w.name].cancelInProgress : null })).sort((a, b) => b.supersededMin + b.duplicateMin - a.supersededMin - a.duplicateMin || (a.name < b.name ? -1 : 1));
  const sum = k => r1(list.reduce((a, w) => a + w[k], 0)), ts = runs.map(r => Date.parse(r.created_at)).filter(Number.isFinite);
  const rec = list.filter(w => (w.supersededMin >= 10 || w.duplicates >= 3) && !w.cancelInProgress).map(w => ({ workflow: w.name, why: `${w.supersededMin} min after a newer commit had started${w.duplicates ? `, ${w.duplicates} repeats at the same commit` : ""}`, suggestion: w.concurrency ? "enable cancel-in-progress in its concurrency group" : "add a concurrency group (workflow + ref) with cancel-in-progress", needsReviewBy: "owner of the workflow" }));
  return { window: { from: ts.length ? new Date(Math.min(...ts)).toISOString() : null, to: ts.length ? new Date(Math.max(...ts)).toISOString() : null, runs: runs.length },
    totals: { runMinutes: sum("minutes"), duplicates: list.reduce((a, w) => a + w.duplicates, 0), duplicateMin: sum("duplicateMin"), superseded: list.reduce((a, w) => a + w.superseded, 0), supersededMin: sum("supersededMin"), cancelled: list.reduce((a, w) => a + w.cancelled, 0), cancelledMin: sum("cancelledMin"), skipped: list.reduce((a, w) => a + w.skipped, 0), reruns: list.reduce((a, w) => a + w.reruns, 0) },
    byWorkflow: list, recommendations: rec, basis: "measured from run timestamps; wall-clock minutes, not billable minutes; nothing was changed" };
}
const r1 = x => Math.round(x * 10) / 10;
module.exports = { redundancy, minutes, workflows, findings, reuse, schedule, shardPrediction };
