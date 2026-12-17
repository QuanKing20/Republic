"use strict";
// CH38 validator and analyzer. Validates raw routing receipts, cross-trial invariants,
// balanced order, controls, then writes docs/ch38/results.json.
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict"), { createHash } = require("node:crypto");
const { root } = require("../../tools/qa/ch20-lib.cjs");
const router = require("./router.cjs");
const hash = x => createHash("sha256").update(x).digest("hex");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
const lf = x => Buffer.from(String(x).replace(/\r\n/g, "\n"), "utf8");
const lfHash = f => hash(lf(read(f)));
const base = "b19a291d5514e0e16bc38d89b3d1b9aeb3a1e3cd";
const JOB_IDS = ["PA", "AZ", "WI", "CO", "GA", "H1", "H2", "H3"];
const QMAX = { PA: 32, AZ: 32, WI: 64, CO: 32, GA: 32, H1: 32, H2: 32, H3: 48 };
const SEEDS = { PA: 520219, AZ: 660239, WI: 739391, CO: 818341, GA: 928621, H1: 314159, H2: 271828, H3: 161803 };
const EXPECT_ORDER = {
  node26: { 0: ["L", "P", "P", "L"], 1: ["P", "L", "L", "P"], 2: ["L", "P", "P", "L"], 3: ["P", "L", "L", "P"], 4: ["L", "P", "P", "L"], 5: ["P", "L", "L", "P"], 6: ["L", "P", "P", "L"], 7: ["P", "L", "L", "P"] },
  node22: { 0: ["L", "P"], 1: ["P", "L"], 2: ["L", "P"], 3: ["P", "L"], 4: ["L", "P"], 5: ["P", "L"], 6: ["L", "P"], 7: ["P", "L"] }
};
const CURRENT_HASHES = {};
for (const f of ["docs/ch33/cache.cjs", "docs/ch32/careers.json", "docs/ch28/run.cjs", "tools/qa/ch32/math.cjs", "tools/qa/ch32/adapter.cjs",
  "tools/qa/ch23/rules.cjs", "tools/qa/ch23/adapter.cjs", "tests/career-holdout.test.js", "docs/ch38/router.cjs", "docs/ch38/run.cjs"]) CURRENT_HASHES[f] = lfHash(f);

function protectedDiff() {
  return require("node:child_process").execFileSync("git", ["diff", "--name-only", base, "--", "src", "assets", "index.html", "tests", "tools", "workflows", "package.json", ".github", "docs/ch32", "docs/ch33", "docs/ch35"], { cwd: root, encoding: "utf8" }).trim();
}

function loadDir(dir) {
  const abs = path.isAbsolute(dir) ? dir : path.join(root, dir);
  return fs.readdirSync(abs).filter(f => /^\d+-[LP]-\d+-\d+\.json$/.test(f)).sort().map(f => JSON.parse(fs.readFileSync(path.join(abs, f), "utf8")));
}
function median(sorted) { const n = sorted.length; return n ? (n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2) : null; }
function summarize(values) {
  const s = values.slice().sort((a, b) => a - b), n = s.length;
  if (!n) return { n: 0, median: null, p95: null, mean: null, sum: 0 };
  const p95 = s[Math.ceil(0.95 * n) - 1];
  const mean = s.reduce((a, b) => a + b, 0) / n;
  return { n, median: +median(s).toFixed(3), p95: +p95.toFixed(3), mean: +mean.toFixed(3), sum: +s.reduce((a, b) => a + b, 0).toFixed(3) };
}
const r3 = x => +x.toFixed(3);

function validateTrials(trials, opts = {}) {
  const byRuntime = { node26: [], node22: [] };
  for (const t of trials) {
    assert(t && typeof t === "object", "trial must be an object");
    assert(JOB_IDS.includes(t.job), "unknown job " + t.job);
    assert(t.route === "L" || t.route === "P", "unknown route " + t.route);
    assert(t.runtime === "v26.14.0" || t.runtime === "v22.24.0", "unexpected runtime " + t.runtime);
    assert(t.browser === "160.0.8195.19", "unexpected browser " + t.browser);
    assert(t.base === base, "wrong base");
    assert(t.pass === true, "trial did not pass: " + t.job + " " + t.route);
    assert.equal(t.qmax, QMAX[t.job], "qmax mismatch");
    assert.equal(t.seed, SEEDS[t.job], "seed mismatch");
    const tag = t.runtime === "v26.14.0" ? "node26" : "node22";
    if (opts.currentIdentity) {
      for (const f of Object.keys(CURRENT_HASHES)) {
        assert(t.identity && t.identity[f], "identity missing " + f);
        assert.equal(t.identity[f].lf, CURRENT_HASHES[f], "trial identity differs from current LF source: " + f);
      }
    }
    const qmax = t.qmax;
    const checkTrace = (res, len, label) => {
      assert(res && Array.isArray(res.trace) && res.trace.length === len, label + " trace length");
      assert.equal(res.count, len, label + " count");
      assert.equal(res.traceHash, hash(JSON.stringify(res.trace)), label + " trace hash");
      res.trace.forEach((fp, i) => {
        assert(Array.isArray(fp) && fp.length === 8, label + " fingerprint shape");
        assert.equal(fp[0], len === 4 ? 16 + i : i, label + " quarter order");
      });
      assert(Array.isArray(res.samples), label + " samples");
      if (len === 4) assert.equal(res.samples.length, 3, label + " continuation samples");
      else assert.equal(res.samples.length, qmax, label + " direct samples");
    };
    checkTrace(t.node, qmax + 1, "direct node"); checkTrace(t.chrome, qmax + 1, "direct chrome");
    if (t.route === "P") {
      assert.deepEqual(t.node.trace, t.chrome.trace, "cross-host direct trace mismatch " + t.job);
      assert(t.reference && t.reference.ch32Gold !== undefined && t.reference.crossHostEqual === true, "P reference metadata missing");
      checkTrace(t.toNode, 4, "toNode"); checkTrace(t.toBrowser, 4, "toBrowser");
      assert.deepEqual(t.toNode.trace, t.node.trace.slice(16, 20), "toNode differs from direct " + t.job);
      assert.deepEqual(t.toBrowser.trace, t.node.trace.slice(16, 20), "toBrowser differs from direct " + t.job);
      assert.equal(t.node.envelopes.length, qmax + 1, "direct node envelopes");
      assert.equal(t.chrome.envelopes.length, qmax + 1, "direct chrome envelopes");
      for (const [host, res] of [["node", t.node], ["chrome", t.chrome]]) {
        res.envelopes.forEach((e, i) => {
          assert.equal(e.q, i, "envelope quarter");
          assert.equal(e.route, "portable"); assert.equal(e.version, "ch32-experiment-1"); assert.equal(e.seed, SEEDS[t.job]);
          assert.equal(e.payloadSha256, res.trace[i][2], "envelope payload hash vs trace " + host);
          assert(e.bytes > e.payloadBytes, "envelope must carry payload bytes");
        });
        assert(res.stats && res.stats.sin && Number.isFinite(res.stats.sin.calls), "portable cache stats missing " + host);
        assert(Number.isFinite(res.rss) && Number.isFinite(res.heap) && res.rss > 0 && res.heap > 0, "memory missing " + host);
      }
      assert(t.toNode.envelopes.every(e => e.route === "portable" && e.seed === SEEDS[t.job]), "continuation envelopes invalid");
      assert(t.toBrowser.envelopes.every(e => e.route === "portable" && e.seed === SEEDS[t.job]), "continuation envelopes invalid");
    } else {
      assert.equal(t.defaultSavePlain, true, "legacy default save not plain");
      checkTrace(t.sameHostNode, 4, "sameHostNode"); checkTrace(t.sameHostChrome, 4, "sameHostChrome");
      assert.deepEqual(t.sameHostNode.trace, t.node.trace.slice(16, 20), "legacy node continuation differs " + t.job);
      assert.deepEqual(t.sameHostChrome.trace, t.chrome.trace.slice(16, 20), "legacy chrome continuation differs " + t.job);
      assert(typeof t.baselineTraceSha256 === "string" && t.baselineTraceSha256.length === 64, "baseline hash missing");
      if (t.baselineGenerated) {
        assert(t.baseline && t.baseline.node && t.baseline.chrome, "baseline data missing when generated");
        assert.deepEqual(t.baseline.node.trace, t.node.trace, "legacy routed node differs baseline trace");
        assert.deepEqual(t.baseline.chrome.trace, t.chrome.trace, "legacy routed chrome differs baseline trace");
      } else assert.equal(t.baseline, null, "baseline data should be null when reused");
      for (const host of ["node", "chrome"]) {
        const res = t[host];
        assert(Number.isFinite(res.rss) && Number.isFinite(res.heap) && res.rss > 0 && res.heap > 0, "memory missing " + host);
        assert.equal(res.stats, null, "legacy route must not have portable cache stats");
      }
    }
    byRuntime[tag].push(t);
  }
  if (opts.requireComplete) {
    assert.equal(trials.length, 48, "expected 48 trials");
    assert.equal(byRuntime.node26.length, 32, "expected 32 Node26 trials");
    assert.equal(byRuntime.node22.length, 16, "expected 16 Node22 trials");
    for (const tag of ["node26", "node22"]) {
      const ts = byRuntime[tag];
      for (let j = 0; j < JOB_IDS.length; j++) {
        const job = JOB_IDS[j];
        const jt = ts.filter(t => t.job === job).sort((a, b) => a.at.localeCompare(b.at));
        assert.equal(jt.length, EXPECT_ORDER[tag][j].length, "trial count for " + tag + " " + job);
        assert.deepEqual(jt.map(t => t.route), EXPECT_ORDER[tag][j], "order mismatch for " + tag + " " + job);
      }
      for (const job of JOB_IDS) {
        const ls = ts.filter(t => t.job === job && t.route === "L");
        assert(ls.every(t => t.baselineTraceSha256 === ls[0].baselineTraceSha256), "inconsistent legacy baseline hash " + job + " " + tag);
        assert.equal(ls.filter(t => t.baselineGenerated).length, 1, "baseline should be generated exactly once per runtime/job " + tag + " " + job);
        const lNode = ls[0].node.trace, lChrome = ls[0].chrome.trace;
        for (const t of ls) { assert.deepEqual(t.node.trace, lNode, "legacy node trace differs across repeats"); assert.deepEqual(t.chrome.trace, lChrome, "legacy chrome trace differs across repeats"); }
        const ps = ts.filter(t => t.job === job && t.route === "P");
        const pNode = ps[0].node.trace, pChrome = ps[0].chrome.trace;
        for (const t of ps) {
          assert.deepEqual(t.node.trace, pNode, "portable node trace differs across runtime/repeats " + job);
          assert.deepEqual(t.chrome.trace, pChrome, "portable chrome trace differs across runtime/repeats " + job);
          assert.deepEqual(t.node.trace, pChrome, "portable cross-host trace differs " + job);
          assert.deepEqual(t.toNode.trace, pNode.slice(16, 20), "portable toNode differs across repeats " + job);
          assert.deepEqual(t.toBrowser.trace, pNode.slice(16, 20), "portable toBrowser differs across repeats " + job);
        }
      }
    }
  }
  return { trials: trials.length, node26: byRuntime.node26.length, node22: byRuntime.node22.length, jobs: new Set(trials.map(t => t.job)).size };
}

function summarizeAll(trials) {
  const out = { runtimes: {}, jobs: {} };
  for (const tag of ["node26", "node22"]) {
    const runtime = tag === "node26" ? "v26.14.0" : "v22.24.0";
    out.runtimes[tag] = {};
    for (const route of ["L", "P"]) {
      const ts = trials.filter(t => t.runtime === runtime && t.route === route);
      out.runtimes[tag][route] = {};
      for (const host of ["node", "chrome"]) {
        const samples = ts.flatMap(t => t[host].samples);
        const rss = ts.map(t => t[host].rss / 1048576), heap = ts.map(t => t[host].heap / 1048576);
        let cache = null;
        if (route === "P") {
          let calls = 0, hits = 0, evicted = 0, peak = 0;
          for (const t of ts) for (const s of Object.values(t[host].stats)) { calls += s.calls; hits += s.hits; evicted += s.evicted; peak = Math.max(peak, s.peak); }
          cache = { calls, hits, evicted, peakMax: peak, hitRate: calls ? r3(hits / calls) : 0 };
        }
        out.runtimes[tag][route][host] = {
          trials: ts.length, quarters: samples.length,
          stepMs: summarize(samples.map(s => s[0])),
          serializeMs: summarize(samples.map(s => s[1])),
          routerSaveMs: summarize(samples.map(s => s[2] || 0)),
          rssMedianMiB: r3(median(rss.slice().sort((a, b) => a - b))), rssMaxMiB: r3(Math.max(...rss)),
          heapMedianMiB: r3(median(heap.slice().sort((a, b) => a - b))), heapMaxMiB: r3(Math.max(...heap)),
          cache
        };
      }
    }
  }
  for (const job of JOB_IDS) {
    out.jobs[job] = { q: QMAX[job], rows: {} };
    for (const tag of ["node26", "node22"]) {
      const runtime = tag === "node26" ? "v26.14.0" : "v22.24.0";
      for (const route of ["L", "P"]) {
        const ts = trials.filter(t => t.job === job && t.runtime === runtime && t.route === route);
        if (!ts.length) continue;
        out.jobs[job].rows[tag + "-" + route] = {};
        for (const host of ["node", "chrome"]) {
          const sm = ts.flatMap(t => t[host].samples);
          const rss = ts.map(t => t[host].rss / 1048576);
          out.jobs[job].rows[tag + "-" + route][host] = {
            trials: ts.length, stepMedianMs: summarize(sm.map(s => s[0])).median, stepMeanMs: summarize(sm.map(s => s[0])).mean,
            serializeMedianMs: summarize(sm.map(s => s[1])).median, rssMedianMiB: r3(median(rss.slice().sort((a, b) => a - b))), rssMaxMiB: r3(Math.max(...rss))
          };
        }
      }
    }
  }
  return out;
}

function routerOverhead() {
  const harness = require("../../tests/harness");
  const g = harness.newGame("PA", "D", 520219);
  const payload = g.run("saveText()");
  const meta = { ruleset: router.SPEC.ruleset, version: router.SPEC.version, seed: 520219 };
  const wrapped = router.save(payload, meta);
  assert(wrapped.ok, "benchmark envelope failed");
  const env = wrapped.text;
  const bench = fn => {
    for (let i = 0; i < 10; i++) fn();
    const times = [];
    for (let i = 0; i < 120; i++) { const t = process.hrtime.bigint(); fn(); times.push(Number(process.hrtime.bigint() - t) / 1000); }
    const s = times.sort((a, b) => a - b);
    return { meanUs: r3(s.reduce((a, b) => a + b, 0) / s.length), medianUs: r3(median(s)), p95Us: r3(s[Math.ceil(0.95 * s.length) - 1]) };
  };
  return {
    payloadBytes: Buffer.byteLength(payload), envelopeBytes: Buffer.byteLength(env), iterations: 120, runtime: process.version,
    openLegacy: bench(() => { const o = router.open(payload); if (!o.ok) throw Error(o.code); }),
    openPortable: bench(() => { const o = router.open(env); if (!o.ok) throw Error(o.code); }),
    saveLegacyPassthrough: bench(() => { const o = router.save(payload); if (!o.ok || o.text !== payload) throw Error("bad passthrough"); }),
    savePortableEnvelope: bench(() => { const o = router.save(payload, meta); if (!o.ok) throw Error(o.code); }),
    createRoute: bench(() => { const o = router.createRoute(meta); if (!o.ok) throw Error(o.code); })
  };
}

function analyze() {
  const diff = protectedDiff();
  assert.equal(diff, "", "protected paths changed: " + diff);
  const controls = JSON.parse(read("docs/ch38/controls.json"));
  const browserControls = JSON.parse(read("docs/ch38/browser-controls.json"));
  const routerLf = CURRENT_HASHES["docs/ch38/router.cjs"];
  assert.equal(controls.routerLfSha256, routerLf, "controls router hash mismatch");
  assert.equal(browserControls.routerLfSha256, routerLf, "browser controls router hash mismatch");
  assert.equal(controls.passedCount, controls.caseCount, "controls failed");
  assert.equal(browserControls.passedCount, browserControls.caseCount, "browser controls failed");
  const n26 = loadDir("docs/ch38/raw/node26"), n22 = loadDir("docs/ch38/raw/node22");
  const trials = [...n26, ...n22];
  const validation = validateTrials(trials, { requireComplete: true, currentIdentity: true });
  const summary = summarizeAll(trials);
  const original = ["PA", "AZ", "WI", "CO", "GA"];
  const results = {
    meta: {
      task: "CH38", base, branch: "freebuff/portable-ruleset-routing-1217", generatedAt: new Date().toISOString(),
      host: { platform: process.platform, arch: process.arch, release: osRelease() },
      protocol: "Windows Node 26.14.0/22.24.0 + Playwright 1.65.2 Chromium 160.0.8195.19 offline; L=legacy default plain save, P=explicit portable envelope version ch32-experiment-1 with CH33 cache limit 4096; 8 careers incl CH32/CH35 holdouts",
      recommendation: "HOLD production enablement; ACCEPT isolated prototype as a bounded routing reference for follow-up. Legacy default path is unchanged and portable opt-in path is exact on Windows, but CH23 is FB2-authored, Linux Node 24/Chromium 158 remains unverified, and no production integration/migration is enabled."
    },
    identity: { protectedDiff: diff, files: CURRENT_HASHES, controlsRouterRaw: controls.routerRawSha256, browserControlsRouterRaw: browserControls.routerRawSha256 },
    validation,
    parity: {
      originalFive: original, holdouts: ["CO", "GA", "H1", "H2", "H3"],
      note: "P direct and continuation compared at run time with CH32 gold (original five) and CH35 arm-B independent preregistered raw traces (all eight); L compared with original production baseline on each host/runtime. Analyzer re-checks all repeated traces, cross-host equality for P, continuation slices and baseline hashes."
    },
    controls: { pure: controls, browser: browserControls },
    routerOverhead: routerOverhead(),
    ...summary
  };
  fs.writeFileSync(path.join(root, "docs/ch38/results.json"), JSON.stringify(results, null, 1) + "\n");
  return results;
}
function osRelease() { try { return require("node:os").release(); } catch { return ""; } }

if (require.main === module) {
  const r = analyze();
  console.log(JSON.stringify({ validation: r.validation, overhead: r.routerOverhead, node26: Object.fromEntries(["L", "P"].map(k => [k, Object.fromEntries(["node", "chrome"].map(h => [h, { step: r.runtimes.node26[k][h].stepMs, rss: r.runtimes.node26[k][h].rssMedianMiB, heap: r.runtimes.node26[k][h].heapMedianMiB }]))])), node22: Object.fromEntries(["L", "P"].map(k => [k, Object.fromEntries(["node", "chrome"].map(h => [h, { step: r.runtimes.node22[k][h].stepMs, rss: r.runtimes.node22[k][h].rssMedianMiB, heap: r.runtimes.node22[k][h].heapMedianMiB }]))])) }, null, 1));
}
module.exports = { base, JOB_IDS, QMAX, SEEDS, CURRENT_HASHES, loadDir, validateTrials, summarizeAll, analyze, protectedDiff, routerOverhead };
