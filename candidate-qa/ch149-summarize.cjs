// Build the CH149 base/after comparison summary from evidence/*.json receipts.
// Usage: node candidate-qa/ch149-summarize.cjs [--out=json]
"use strict";
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const args = process.argv.slice(2), opt = n => { const a = args.find(x => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : null; };
const dir = path.resolve(__dirname, "ch149-evidence"), OUT = opt("out") || path.join(dir, "benchmark-summary.json");
const read = name => JSON.parse(fs.readFileSync(path.join(dir, name), "utf8"));
const r1 = x => Math.round(x * 10) / 10;
const delta = (base, after) => ({ base, after, abs: r1(after - base), pct: base ? Math.round((after - base) / base * 1000) / 10 : null });
const pickBucket = b => Object.fromEntries(["wall", "sync", "tick", "render", "render0", "save", "snapSync", "workerTotal", "idbWrite", "renderCalls", "svCalls", "nqCalls", "stepS", "sxTick", "procTick", "elect", "ecStep"].map(k => [k, b[k]]));
const pickCheckpoint = c => ({ q: c.q, heapMB: c.heapMB, plainChars: c.plainChars, nodes: c.nodes, manualSaveMs: c.manualSaveMs, directStringifyMs: c.directStringifyMs, workerId: c.workerId, lastSnapshotChars: c.lastSnapshotChars, workerEnabled: c.workerEnabled, counts: c.counts });
const pickMedians = m => ({ coldStartupMs: m.coldStartupMs, readyAtMs: m.readyAtMs, warmMenuMs: m.warmMenuMs, continueMs: m.continueMs, continueSyncMs: m.continueSyncMs, coldIdbOpens: m.coldIdbOpens, reloadIdbOpens: m.reloadIdbOpens, continueIdbOpens: m.continueIdbOpens, startHeapMB: m.startHeapMB, endHeapMB: m.endHeapMB, heapDeltaMB: m.heapDeltaMB, endNodes: m.endNodes, endPlainChars: m.endPlainChars, endRevision: m.endRevision, qmax: m.qmax, qmaxR: m.qmaxR, qmaxSaveSha256: m.qmaxSaveSha256, reloadExact: m.reloadExact, errors: m.errors, tabs: m.tabs });
const lengths = ["50", "100", "200"];
const summary = { schema: "republic.ch149.benchmark-summary/1", generatedAt: new Date().toISOString(), platform: process.platform, node: process.version, labels: {}, comparisons: {}, verification: {} };
let allOk = true;
for (const len of lengths) {
  const base = read(`base-q${len}.json`), after = read(`after-q${len}.json`);
  summary.labels["q" + len] = { base: { label: base.label, generatedAt: base.generatedAt, runs: base.config.runs, quarters: base.config.quarters }, after: { label: after.label, generatedAt: after.generatedAt, runs: after.config.runs, quarters: after.config.quarters } };
  const bm = base.medians, am = after.medians;
  const sum = (m, k) => r1(Object.values(m.buckets).reduce((a, b) => a + (b[k] || 0), 0));
  const bucketRows = Object.keys(am.buckets).map(name => {
    const ab = am.buckets[name], bb = bm.buckets[name], meta = after.runs[0].buckets.find(x => x.name === name) || {};
    return { name, from: meta.from, to: meta.to, quarters: meta.quarters, base: pickBucket(bb), after: pickBucket(ab), delta: Object.fromEntries(["wall", "sync", "tick", "render", "save", "workerTotal", "idbWrite", "renderCalls"].map(k => [k, delta(bb[k], ab[k])])) };
  });
  const bLastTabs = bm.tabs[String(base.medians.qmax)], aLastTabs = am.tabs[String(after.medians.qmax)];
  const cps = after.medians.checkpoints.map((ac, i) => { const bc = bm.checkpoints.find(x => x.q === ac.q); return { q: ac.q, base: pickCheckpoint(bc), after: pickCheckpoint(ac), manualSaveMs: delta(bc.manualSaveMs, ac.manualSaveMs) }; });
  const bucketDeltas = Object.fromEntries(["wall", "sync", "tick", "render", "save", "renderCalls", "workerTotal", "idbWrite"].map(k => [k, delta(sum(bm, k), sum(am, k))]));
  const sameSave = bm.qmaxSaveSha256 === am.qmaxSaveSha256 && bm.qmaxR === am.qmaxR && bm.endPlainChars === am.endPlainChars;
  const sameRuns = base.runs.every(r => r.reload.exact && r.reload.beforeHash === base.medians.qmaxSaveSha256) && after.runs.every(r => r.reload.exact && r.reload.beforeHash === after.medians.qmaxSaveSha256);
  const noErrors = bm.errors.length === 0 && am.errors.length === 0;
  if (!sameSave || !sameRuns || !noErrors) allOk = false;
  summary.comparisons["q" + len] = {
    baseLabel: base.label, afterLabel: after.label, baseFile: `base-q${len}.json`, afterFile: `after-q${len}.json`,
    baseMedians: pickMedians(bm), afterMedians: pickMedians(am),
    totals: { base: { wall: sum(bm, "wall"), sync: sum(bm, "sync"), tick: sum(bm, "tick"), render: sum(bm, "render"), save: sum(bm, "save"), renderCalls: sum(bm, "renderCalls"), workerTotal: sum(bm, "workerTotal"), idbWrite: sum(bm, "idbWrite") }, after: { wall: sum(am, "wall"), sync: sum(am, "sync"), tick: sum(am, "tick"), render: sum(am, "render"), save: sum(am, "save"), renderCalls: sum(am, "renderCalls"), workerTotal: sum(am, "workerTotal"), idbWrite: sum(am, "idbWrite") }, delta: bucketDeltas },
    savings: { wallMs: r1(sum(bm, "wall") - sum(am, "wall")), wallPct: Math.round((sum(bm, "wall") - sum(am, "wall")) / sum(bm, "wall") * 1000) / 10, renderMs: r1(sum(bm, "render") - sum(am, "render")), saveMs: r1(sum(bm, "save") - sum(am, "save")) },
    tabsAtQmax: { q: after.medians.qmax, base: bLastTabs, after: aLastTabs, totalPaintedPct: Math.round((aLastTabs.totalPainted - bLastTabs.totalPainted) / bLastTabs.totalPainted * 1000) / 10 },
    startupAndLoad: { coldStartupMs: delta(bm.coldStartupMs, am.coldStartupMs), readyAtMs: delta(bm.readyAtMs, am.readyAtMs), warmMenuMs: delta(bm.warmMenuMs, am.warmMenuMs), continueMs: delta(bm.continueMs, am.continueMs), continueSyncMs: delta(bm.continueSyncMs, am.continueSyncMs) },
    memory: { startHeapMB: delta(bm.startHeapMB, am.startHeapMB), endHeapMB: delta(bm.endHeapMB, am.endHeapMB), heapDeltaMB: delta(bm.heapDeltaMB, am.heapDeltaMB), endHeapTotalMB: delta(bm.endHeapTotalMB, am.endHeapTotalMB), endNodes: delta(bm.endNodes, am.endNodes), endPlainChars: delta(bm.endPlainChars, am.endPlainChars) },
    buckets: bucketRows, checkpoints: cps,
    determinism: { saveSha256: { base: bm.qmaxSaveSha256, after: am.qmaxSaveSha256 }, rng: { base: bm.qmaxR, after: am.qmaxR }, plainChars: { base: bm.endPlainChars, after: am.endPlainChars }, saveBytesEqual: sameSave, allRunsReloadExact: sameRuns, errors: [...new Set([...bm.errors, ...am.errors])] }
  };
  summary.verification["q" + len] = { saveBytesEqual: sameSave, allRunsReloadExact: sameRuns, errors: noErrors };
}
summary.verification.all = allOk;
summary.verification.q200HashMatchesBaseAnchor = summary.comparisons.q200.afterMedians.qmaxSaveSha256 === "f45308a31cadf7bd83dfdeb82912f9a355cd3ed2ff94d0c8f2e35cdc332e0cea";
summary.package = { after: read("after-q200.json").package, base: read("base-q200.json").package };
fs.writeFileSync(OUT, JSON.stringify(summary, null, 2) + "\n");
console.log(JSON.stringify({
  ok: summary.verification,
  comparisons: Object.fromEntries(lengths.map(l => {
    const c = summary.comparisons["q" + l];
    return ["q" + l, {
      wall: c.totals.delta.wall, render: c.totals.delta.render, save: c.totals.delta.save, renderCalls: c.totals.delta.renderCalls, savings: c.savings,
      cold: c.startupAndLoad.coldStartupMs, warm: c.startupAndLoad.warmMenuMs, cont: c.startupAndLoad.continueMs,
      heap: c.memory.endHeapMB, nodes: c.memory.endNodes, manualSaveQmax: c.checkpoints[c.checkpoints.length - 1].manualSaveMs,
      tabs: c.tabsAtQmax.totalPaintedPct, saveShaSame: c.determinism.saveBytesEqual, reloadExact: c.determinism.allRunsReloadExact
    }]
  }))
}, null, 2));
