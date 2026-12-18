"use strict";
// CH50 randomized paired P1 timing (existing CH43 perf-panel.js) and isolated peak OS working-set sampling.
// Usage: node docs/ch50/run-perf.cjs <frozenWorktree> <v83GameDir> <v84GameDir>
const fs = require("node:fs"), path = require("node:path"), { spawnSync } = require("node:child_process"), crypto = require("node:crypto");
const [, , frozen, v83, v84] = process.argv;
if (!frozen || !v83 || !v84) { console.error("usage: node docs/ch50/run-perf.cjs <frozenWorktree> <v83GameDir> <v84GameDir>"); process.exit(2); }
const outDir = path.join(__dirname, "raw");
const panel = path.join(frozen, "tools/qa/ch43/perf-panel.js"), memScript = path.join(frozen, "docs/ch46/run-perf-memory.ps1");
const nodeExe = process.execPath;
const summary = { schema: "republic-ch50-perf/1", node: process.version, os: require("node:os").release(), platform: process.platform, arch: process.arch,
  panel: path.relative(path.dirname(__dirname), panel), v83, v84, paired: [], isolatedMemory: [] };
function runPanel(out, games) {
  const r = spawnSync(nodeExe, [panel, out, ...games], { cwd: frozen, env: process.env, encoding: "utf8", timeout: 300000 });
  fs.writeFileSync(out.replace(/\.json$/, ".log"), (r.stdout || "") + (r.stderr || ""));
  return { status: r.status, out };
}
function briefBuild(b) {
  const s = b.aggregate.screenMetrics, a = b.aggregate.actionMetrics;
  const worst = (obj, metric) => Object.entries(obj).map(([k, v]) => ({ key: k, p50: v[metric].p50, p95: v[metric].p95 })).sort((x, y) => y.p95 - x.p95)[0];
  const actionWorst = Object.entries(a).map(([k, v]) => ({ key: k, p50: v.clickMs, p95: v.visibleMs.p95, allVisible: v.allVisible })).sort((x, y) => y.p95 - x.p95)[0];
  return { name: b.identity.packageName, manifestRevision: b.identity.manifestRevision, identityHash: b.identityHash,
    worstRenderP95: worst(s, "renderMs"), worstFrameP95: worst(s, "frameMs"), worstActionVisibleP95: actionWorst,
    decodeFailures: b.aggregate.decodeFailures, errors: b.aggregate.errors.length, allActionsVisible: Object.values(a).every(x => x.allVisible) };
}
const rnd = () => crypto.randomInt(2) === 0;
const bits = [rnd(), rnd(), rnd(), rnd()];
const pairOrders = [];
for (let i = 0; i < 4; i++) {
  // pairs alternate: pair 0/2 use random start; pair 1/3 reverse the previous pair.
  const bit = i % 2 === 0 ? bits[i] : 1 - (pairOrders[i - 1][0] === "V83" ? 0 : 1);
  pairOrders.push(bit === 0 ? ["V83", "V84"] : ["V84", "V83"]);
}
summary.pairedOrder = pairOrders;
for (let i = 0; i < 4; i++) {
  const order = pairOrders[i], games = order.map(x => x === "V83" ? v83 : v84);
  const out = path.join(outDir, `perf-paired-${i + 1}.json`);
  const r = runPanel(out, games);
  const rep = JSON.parse(fs.readFileSync(out, "utf8"));
  const by = Object.fromEntries(rep.builds.map((b, j) => [order[j], briefBuild(b)]));
  summary.paired.push({ pair: i + 1, order, status: r.status, browser: rep.browser, V83: by.V83, V84: by.V84 });
  console.log(`paired ${i + 1} ${order.join("->")} exit=${r.status}`);
}
// isolated single-build memory-sampled runs, 2 per build, alternating pair order
const isoOrders = bits[0] === 0 ? [["V83", "V84"], ["V84", "V83"]] : [["V84", "V83"], ["V83", "V84"]];
summary.isolatedOrder = isoOrders;
let n = 0;
for (const order of isoOrders) for (const tag of order) {
  n++;
  const game = tag === "V83" ? v83 : v84;
  const base = path.join(outDir, `perf-iso-${n}-${tag}`);
  const log = base + ".log", err = base + ".err", res = base + "-mem.json", pout = base + ".json";
  const r = spawnSync("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", memScript, "-NodeExe", nodeExe, "-Script", panel, "-Out", pout, "-Game", game, "-Log", log, "-ErrLog", err, "-Result", res],
    { cwd: frozen, env: process.env, encoding: "utf8", timeout: 300000 });
  const memRaw = fs.readFileSync(res, "utf8").replace(/^\uFEFF/, "");
  const mem = JSON.parse(memRaw), rep = JSON.parse(fs.readFileSync(pout, "utf8"));
  const b = briefBuild(rep.builds[0]);
  summary.isolatedMemory.push({ run: n, tag, order, psExit: r.status, panelExit: mem.childExitCode, browser: rep.browser,
    peakWorkingSetMiB: mem.peakWorkingSetMiB, peakWorkingSetBytes: mem.peakWorkingSetBytes, samples: mem.samples, sampleIntervalMs: mem.sampleIntervalMs, elapsedMs: mem.elapsedMs, peakProcessCount: mem.peakProcessCount, peakAtMs: mem.peakAtMs, metric: mem.metric,
    worstRenderP95: b.worstRenderP95, worstFrameP95: b.worstFrameP95, worstActionVisibleP95: b.worstActionVisibleP95, decodeFailures: b.decodeFailures, errors: b.errors, allActionsVisible: b.allActionsVisible });
  console.log(`iso ${n} ${tag} peakMiB=${mem.peakWorkingSetMiB} samples=${mem.samples}`);
}
// paired aggregate stats
for (const tag of ["V83", "V84"]) {
  const rows = summary.paired.map(p => p[tag]);
  const med = (vals) => { const v = vals.slice().sort((a, b) => a - b); const m = v.length >> 1; return +(v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2).toFixed(2); };
  summary.pairedSummary = summary.pairedSummary || {};
  summary.pairedSummary[tag] = {
    runs: rows.length,
    renderP95Mins: rows.map(r => r.worstRenderP95.p95),
    frameP95Mins: rows.map(r => r.worstFrameP95.p95),
    actionP95Mins: rows.map(r => r.worstActionVisibleP95.p95),
    medianRenderP95: med(rows.map(r => r.worstRenderP95.p95)),
    medianFrameP95: med(rows.map(r => r.worstFrameP95.p95)),
    medianActionP95: med(rows.map(r => r.worstActionVisibleP95.p95)),
    worstRender: rows.map(r => r.worstRenderP95).sort((a, b) => b.p95 - a.p95)[0],
    worstFrame: rows.map(r => r.worstFrameP95).sort((a, b) => b.p95 - a.p95)[0],
    worstAction: rows.map(r => r.worstActionVisibleP95).sort((a, b) => b.p95 - a.p95)[0],
    decodeFailures: rows.reduce((a, r) => a + r.decodeFailures, 0), errors: rows.reduce((a, r) => a + r.errors, 0), allActionsVisible: rows.every(r => r.allActionsVisible)
  };
}
fs.writeFileSync(path.join(outDir, "perf-summary.json"), JSON.stringify(summary, null, 2) + "\n");
console.log(JSON.stringify(summary.pairedSummary));
