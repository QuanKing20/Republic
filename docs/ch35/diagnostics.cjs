"use strict";
// CH35 targeted diagnostics: Arizona performance regression, Wisconsin call-count
// observation, startup menu clock sensitivity and call-site evidence. QA only.
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { hash, root } = require("../../tools/qa/ch20-lib.cjs");
const { loadDir, summarize, median } = require("./analyze.cjs");
const node22 = "C:/Users/dquan/AppData/Local/npm-cache/_npx/52027bd8fc0022aa/node_modules/node/bin/node.exe";
const node26 = "C:/Program Files/nodejs/node.exe";
const logs = path.join(__dirname, "logs");
fs.mkdirSync(logs, { recursive: true });
const env = { ...process.env };
if (!env.NODE_PATH) env.NODE_PATH = "D:/Documents/Republic/Graphics-QA-Dependencies/node_modules";
if (!env.CHROME) env.CHROME = "C:/Users/dquan/AppData/Local/ms-playwright/chromium-1259/chrome-win64/chrome.exe";

function diag(nodeExe, args) {
  const out = execFileSync(nodeExe, [path.join(__dirname, "diag.cjs"), ...args], { cwd: root, env, encoding: "utf8", timeout: 600000 });
  return JSON.parse(out.trim().split(/\r?\n/).at(-1));
}
function saveLog(name, obj) {
  fs.writeFileSync(path.join(logs, name), typeof obj === "string" ? obj : JSON.stringify(obj, null, 1) + "\n");
}
function compactQuarterRows(rows) {
  const funcs = ["exp", "log", "log10", "sin", "cos", "sqrt", "tanh"];
  const out = { rows: rows.length, final: rows.at(-1) || null, quarters: [] };
  for (const r of rows) {
    out.quarters.push({ q: r.q, sha256: r.sha256, step: r.step, serialize: r.serialize,
      sinCalls: r.calls.sin, sinHits: r.hits.sin, sinEvicted: r.evicted.sin });
  }
  return out;
}
const raw26 = loadDir(path.join(__dirname, "raw/node26"));
const raw22 = loadDir(path.join(__dirname, "raw/node22"));
const summary = summarize(raw26, raw22);

// 1. Startup menu clock sensitivity (same diagnostic as CH33 menu test).
const menu = { node26: diag(node26, ["menu"]), node22: diag(node22, ["menu"]) };
saveLog("menu.json", menu);

// 2. Call-site comparison at PA Q23 where Node 22 and Node 26 call counts diverge
// while saved bytes match.
const sites26 = diag(node26, ["sites", "0", "A", "23"]);
const sites22 = diag(node22, ["sites", "0", "A", "23"]);
assert.equal(sites26.sha256, sites22.sha256, "PA Q23 call-site test requires equal saved bytes");
const callSites = { node26: sites26, node22: sites22, identicalSaveSha256: true };
saveLog("call-sites.json", callSites);

// 3. Wisconsin startup and call-count observation.
const wiQ0 = { node26A: diag(node26, ["q0", "2", "A"]), node26B: diag(node26, ["q0", "2", "B"]),
  node22A: diag(node22, ["q0", "2", "A"]), node22B: diag(node22, ["q0", "2", "B"]) };
assert.equal(wiQ0.node26A.sha256, wiQ0.node22A.sha256, "WI Q0 differs across Node runtimes");
assert.equal(wiQ0.node26A.sha256, wiQ0.node26B.sha256, "WI Q0 differs across arms");
const wiRows = [...raw26, ...raw22].filter(t => t.job === "WI").map(t => ({
  runtime: t.runtime, arm: t.arm, at: t.at, directTraceHash: t.directTraceHash,
  nodeSin: { calls: t.node.stats.sin.calls, hits: t.node.stats.sin.hits, evicted: t.node.stats.sin.evicted, peak: t.node.stats.sin.peak },
  chromeSin: { calls: t.chrome.stats.sin.calls, hits: t.chrome.stats.sin.hits, evicted: t.chrome.stats.sin.evicted, peak: t.chrome.stats.sin.peak },
  chromeCounts: Object.fromEntries(Object.entries(t.chrome.stats).map(([k, v]) => [k, v.calls])),
  chromeHits: Object.fromEntries(Object.entries(t.chrome.stats).map(([k, v]) => [k, v.hits]))
}));
const cachedChromeCalls = wiRows.filter(r => r.arm === "B").map(r => r.chromeSin.calls);
const uncachedChromeCalls = wiRows.filter(r => r.arm === "A").map(r => r.chromeSin.calls);
let startupOut = "";
try {
  startupOut = execFileSync(node26, [path.join(root, "docs/ch33/startup.cjs")], { cwd: root, env, encoding: "utf8", timeout: 600000 });
} catch (e) { startupOut = String(e.stdout || "") + String(e.stderr || ""); }
saveLog("ch33-startup.log", startupOut);
const startupCounts = startupOut.split(/\r?\n/).filter(l => l.trim().startsWith("{")).map(l => Function("return (" + l.trim() + ")")());
const wi = {
  q0: Object.fromEntries(Object.entries(wiQ0).map(([k, v]) => [k, { sha256: v.sha256, utf8: v.utf8, rng: v.rng, sinCalls: v.stats.sin.calls, sinHits: v.stats.sin.hits, log10Calls: v.stats.log10.calls }])),
  trials: wiRows,
  chromeSinCalls: { cached: cachedChromeCalls, uncached: uncachedChromeCalls, cachedRange: Math.max(...cachedChromeCalls) - Math.min(...cachedChromeCalls), uncachedRange: Math.max(...uncachedChromeCalls) - Math.min(...uncachedChromeCalls) },
  startupCounts,
  startupSinCounts: startupCounts,
  interpretation: "Node Q0 counts and saves agree across Node 22/26 and arms; Chromium counts vary between fresh pages because cache is installed before page scripts and menu.js top-level NGD() uses Date.now; menu diagnostic shows NGD sine calls vary 20-23 by clock; save bytes stay identical."
};

// 4. Arizona regression investigation.
function compactTrials(rows) {
  return rows.map(t => {
    const s = t.runtime === "v26.14.0" ? "node26" : "node22";
    return { runtime: t.runtime, arm: t.arm, at: t.at,
      nodeStepMean: +(t.node.samples.reduce((a, x) => a + x[0], 0) / t.node.samples.length).toFixed(3),
      nodeStepMedian: median(t.node.samples.map(x => x[0])),
      chromeStepMean: +(t.chrome.samples.reduce((a, x) => a + x[0], 0) / t.chrome.samples.length).toFixed(3),
      chromeStepMedian: median(t.chrome.samples.map(x => x[0])),
      nodeRssMiB: +(t.node.rss / 1048576).toFixed(2), chromeRssMiB: +(t.chrome.rss / 1048576).toFixed(2),
      nodeStats: t.node.stats, chromeStats: t.chrome.stats, s };
  });
}
const azRows = [...raw26, ...raw22].filter(t => t.job === "AZ");
const azSummary = summary.runtimes;
const azCareer26A = compactQuarterRows(diag(node26, ["career", "1", "A"]).rows);
const azCareer26B = compactQuarterRows(diag(node26, ["career", "1", "B"]).rows);
const azCareer22A = compactQuarterRows(diag(node22, ["career", "1", "A"]).rows);
const azCareer22B = compactQuarterRows(diag(node22, ["career", "1", "B"]).rows);
saveLog("az-career-node26-A.json", azCareer26A);
saveLog("az-career-node26-B.json", azCareer26B);
saveLog("az-career-node22-A.json", azCareer22A);
saveLog("az-career-node22-B.json", azCareer22B);
for (const [label, a, b] of [["node26", azCareer26A, azCareer26B], ["node22", azCareer22A, azCareer22B]]) {
  assert.equal(a.final.sha256, b.final.sha256, "AZ final save differs between arms " + label);
  for (let q = 0; q < a.quarters.length; q++) assert.equal(a.quarters[q].sha256, b.quarters[q].sha256, "AZ save differs between arms " + label + " q=" + q);
}
const az = {
  trials: compactTrials(azRows),
  deltas: {
    node26: { node: azSummary.node26.jobs.AZ.arms.delta_node, chrome: azSummary.node26.jobs.AZ.arms.delta_chrome },
    node22: { node: azSummary.node22.jobs.AZ.arms.delta_node, chrome: azSummary.node22.jobs.AZ.arms.delta_chrome }
  },
  cache: {
    node26A: azSummary.node26.jobs.AZ.arms.A.node.cache,
    node26B: azSummary.node26.jobs.AZ.arms.B.node.cache,
    chromeB: azSummary.node26.jobs.AZ.arms.B.chrome.cache
  },
  quarterly: { node26: { A: azCareer26A, B: azCareer26B }, node22: { A: azCareer22A, B: azCareer22B } },
  interpretation: "AZ cache hit rate is lower and eviction pressure higher than PA/WI; repeated balanced Windows pairs determine whether the earlier Linux AZ median regression reproduces. Exact saves and streams match in every arm."
};
az.regressionReproduced = azSummary.node26.jobs.AZ.arms.delta_node.stepMedianPct > 0 || azSummary.node26.jobs.AZ.arms.delta_chrome.stepMedianPct > 0;

// 5. Cross-career cache pressure summary.
const cacheByJob = {};
for (const name of ["node26", "node22"]) for (const [id, entry] of Object.entries(azSummary[name].jobs)) {
  cacheByJob[id] = cacheByJob[id] || {};
  cacheByJob[id][name] = {
    nodeA: entry.arms.A.node.cache, nodeB: entry.arms.B.node.cache,
    chromeA: entry.arms.A.chrome.cache, chromeB: entry.arms.B.chrome.cache,
    nodeDelta: entry.arms.delta_node, chromeDelta: entry.arms.delta_chrome
  };
}

const out = { generatedAt: new Date().toISOString(), host: { platform: process.platform, arch: process.arch },
  menu, callSites, wi, az, cacheByJob };
fs.writeFileSync(path.join(__dirname, "diagnostics.json"), JSON.stringify(out, null, 1) + "\n");
console.log(JSON.stringify({
  azDeltas: az.deltas,
  azRegressionReproduced: az.regressionReproduced,
  wiChromeSinCalls: wi.chromeSinCalls,
  wiStartupCounts: startupCounts,
  menu: { node26: menu.node26.counts, node22: menu.node22.counts },
  callSites: { node26: callSites.node26.counts, node22: callSites.node22.counts }
}, null, 1));
