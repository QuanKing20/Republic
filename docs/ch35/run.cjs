"use strict";
// CH35 independent qualification runner. QA only. Reuses untouched CH28 driver,
// CH32 adapter/math and CH33 cache module. New files live under docs/ch35 so the
// CH28 driver's git-diff guard (which excludes only tools/qa/ch32) stays valid.
const fs = require("node:fs"), path = require("node:path"), os = require("node:os");
const assert = require("node:assert/strict"), crypto = require("node:crypto");
const { execFileSync } = require("node:child_process");
const { hash, root } = require("../../tools/qa/ch20-lib.cjs");

process.argv.push("--ch32");
const driver = require("../ch28/run.cjs");
const parity = require("../../tools/qa/ch32/adapter.cjs");
const install = require("../ch33/cache.cjs");
const ref = require("../ch32/careers.json");
const { chromium } = require("playwright");

const base = "f65e43133ddf8468802c5e3e154075a0aef0a68e";
const jobs = [
  ...ref.rows.map((row, i) => ({ ...row.job, id: row.job.st, gold: i })),
  { id: "H1", st: "FL", pt: "R", strategy: "cautious", sd: 314159, q: 32, parity: true, holdout: true },
  { id: "H2", st: "NY", pt: "D", strategy: "chaos", sd: 271828, q: 32, parity: true, holdout: true },
  { id: "H3", st: "OH", pt: "R", strategy: "grassroots", sd: 161803, q: 48, parity: true, holdout: true }
];

const read = f => fs.readFileSync(path.join(root, f), "utf8");
const lf = x => Buffer.from(String(x).replace(/\r\n/g, "\n"), "utf8");
const lfHash = f => hash(lf(read(f)));
function sourceIdentity() {
  const files = {
    "docs/ch33/run.cjs": "0e0e56f2b333177a17fcf36b7dfd31c1f2009c86985946d73052175a9adbe40c",
    "docs/ch33/cache.cjs": "1e1ec932dddb2b6ec2a4ce1ef457f674cd1e80f782df2d24ecb2617dd4175baf",
    "docs/ch32/careers.json": "2349df59951eead89eacc6aa70b50843a665f2152199d06ae0a051d89f7913a9",
    "docs/ch28/run.cjs": "054199f68d756fe766f1337349eabcfae6dbda7ac02b1ededdcb2b87aca47785",
    "tools/qa/ch32/math.cjs": ref.contract.math,
    "tools/qa/ch32/adapter.cjs": ref.contract.adapter,
    "tools/qa/ch23/rules.cjs": null,
    "tools/qa/ch23/adapter.cjs": null,
    "tests/career-holdout.test.js": null
  };
  const out = {};
  for (const [f, expected] of Object.entries(files)) {
    const h = lfHash(f);
    if (expected) assert.equal(h, expected, "canonical LF source receipt changed: " + f);
    out[f] = { lf: h, raw: hash(fs.readFileSync(path.join(root, f))) };
  }
  return out;
}

const fingerprint = r => [r.q, r.utf8, r.sha256, ...r.rng, r.off, r.change, r.elections];
const traceFromRun = (q, r) => {
  const bytes = Buffer.from(r.text);
  return [q, bytes.length, hash(bytes), ...r.rng, r.off, r.change, r.elections];
};
function assertGold(actual, expected, label) {
  assert.deepEqual(actual, fingerprint(expected), "CH32 gold mismatch: " + label);
}

function psPeak(pids) {
  const script = path.join(__dirname, "peak.ps1");
  const out = execFileSync("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", script, pids.join(",")],
    { encoding: "utf8", timeout: 20000 });
  const rows = [];
  for (const line of out.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const [pid, peak, ...rest] = line.split("\t");
    if (/^\d+$/.test(pid)) rows.push({ pid: Number(pid), peak: Number(peak), cmd: rest.join("\t") });
  }
  return rows;
}
function nodePeak() {
  const rows = psPeak([process.pid]);
  const row = rows.find(r => r.pid === process.pid);
  assert(row && Number.isFinite(row.peak), "node peak memory unavailable");
  return row.peak;
}
async function browserRss(browser) {
  const cdp = await browser.newBrowserCDPSession();
  try {
    const info = (await cdp.send("SystemInfo.getProcessInfo")).processInfo;
    const renderers = info.filter(x => x.type === "renderer").map(x => x.id);
    assert(renderers.length > 0, "no renderer process");
    const rows = psPeak(renderers);
    const main = rows.filter(r => !/--top-chrome-webui\b/.test(r.cmd));
    const candidates = main.length ? main : rows;
    const page = candidates.reduce((a, b) => b.peak > a.peak ? b : a, candidates[0]);
    return { rss: page.peak, rendererSum: rows.reduce((s, r) => s + r.peak, 0), rendererCount: renderers.length,
      rendererPid: page.pid };
  } finally { await cdp.detach(); }
}

async function trial(jobIndex, arm, outDir, refDir) {
  const job = jobs[jobIndex];
  assert(job, "unknown job index");
  assert(arm === "A" || arm === "B", "arm must be A or B");
  const limit = arm === "B" ? 4096 : 0;
  driver.verify();
  const identity = sourceIdentity();
  assert.equal(identity["docs/ch33/run.cjs"].lf, "0e0e56f2b333177a17fcf36b7dfd31c1f2009c86985946d73052175a9adbe40c");
  assert.equal(identity["docs/ch33/cache.cjs"].lf, "1e1ec932dddb2b6ec2a4ce1ef457f674cd1e80f782df2d24ecb2617dd4175baf");
  assert.equal(identity["docs/ch32/careers.json"].lf, ref.contract ? "2349df59951eead89eacc6aa70b50843a665f2152199d06ae0a051d89f7913a9" : "");
  assert.equal(identity["docs/ch28/run.cjs"].lf, "054199f68d756fe766f1337349eabcfae6dbda7ac02b1ededdcb2b87aca47785");
  if (job.gold !== undefined) assert.deepEqual({ ...job, id: undefined, gold: undefined }, { ...ref.rows[job.gold].job, id: undefined, gold: undefined });
  const inv = parity.inventory(f => read(f));
  assert.equal(inv.rule, ref.contract.rule);
  assert.deepEqual(inv.counts, ref.contract.counts);
  assert.equal(inv.catalog, ref.contract.catalog);
  assert.equal(lfHash("tools/qa/ch32/math.cjs"), ref.contract.math);
  assert.equal(lfHash("tools/qa/ch32/adapter.cjs"), ref.contract.adapter);

  const jobRef = path.join(refDir, String(jobIndex));
  fs.mkdirSync(jobRef, { recursive: true });
  fs.mkdirSync(outDir, { recursive: true });
  const gold = job.gold !== undefined ? ref.rows[job.gold] : null;
  let stats, browser, result;

  try {
    const originalLoadVM = parity.loadVM;
    parity.loadVM = fn => {
      const g = originalLoadVM(fn);
      stats = install(g.ctx.Math, limit);
      return g;
    };
    parity.script += "\nwindow.ch33Stats=(" + install.toString() + ")(Math," + limit + ");";

    const transfers = {};
    async function measure(host, input, run, page) {
      const session = page && await page.context().newCDPSession(page);
      const samples = [], trace = [];
      let heap = 0, sampledRss = 0;
      const qStart = input ? 16 : 0, qEnd = input ? 19 : job.q;
      for (let q = qStart; q <= qEnd; q++) {
        const advance = q > qStart;
        const r = await run(q, advance);
        const used = page ? (await session.send("Runtime.getHeapUsage")).usedSize : process.memoryUsage().heapUsed;
        heap = Math.max(heap, used);
        if (!page) sampledRss = Math.max(sampledRss, process.memoryUsage().rss);
        const bytes = Buffer.from(r.text);
        const file = path.join(jobRef, "q" + q + ".save");
        if (fs.existsSync(file)) assert(bytes.equals(fs.readFileSync(file)), "save bytes mismatch at q=" + q + " " + host + " arm=" + arm);
        else fs.writeFileSync(file, r.text, { flag: "wx", mode: 0o600 });
        const fp = [q, bytes.length, hash(bytes), ...r.rng, r.off, r.change, r.elections];
        if (!input) {
          if (gold) assertGold(fp, gold.direct[q][host], host + " direct q=" + q);
          if (q === 16) transfers[host] = r.text;
        } else if (gold) {
          const expected = host === "node" ? gold.browserToNode[q - 16] : gold.nodeToBrowser[q - 16];
          assertGold(fp, expected, host + " import q=" + q);
        }
        if (advance) samples.push([+r.step.toFixed(3), +r.serialize.toFixed(3)]);
        trace.push(fp);
      }
      if (page && session && session.detach) await session.detach().catch(() => {});
      const finalStats = page ? await page.evaluate(() => window.ch33Stats) : stats;
      assert(finalStats && finalStats.sin && Number.isFinite(finalStats.sin.calls), "missing cache stats");
      let mem;
      if (page) {
        const rss = await browserRss(browser);
        mem = { heap, rss: rss.rss, rendererSum: rss.rendererSum, rendererCount: rss.rendererCount, rendererPid: rss.rendererPid };
      } else {
        mem = { heap, rss: nodePeak(), sampledRss };
      }
      return { samples, trace, count: trace.length, traceHash: hash(JSON.stringify(trace)), stats: finalStats, ...mem };
    }

    const node = await measure("node", null, driver.node(job, null), null);
    driver.prepare();
    browser = await chromium.launch({ executablePath: process.env.CHROME || chromium.executablePath(), args: ["--disable-gpu"] });
    async function web(input) {
      let r;
      await driver.web(browser, job, input, async (run, p) => { r = await measure("browser", input, run, p); });
      return r;
    }
    const chrome = await web(null);
    assert.deepEqual(node.trace, chrome.trace, "direct cross-host trace mismatch");
    const directByQ = new Map(node.trace.map(x => [x[0], x]));
    const toBrowser = await web(transfers.node);
    const toNode = await measure("node", transfers.browser, driver.node(job, transfers.browser), null);
    for (const [name, res] of [["toNode", toNode], ["toBrowser", toBrowser]]) {
      for (const fp of res.trace) {
        assert.deepEqual(fp, directByQ.get(fp[0]), name + " continuation differs from direct path at q=" + fp[0]);
      }
    }
    result = {
      job: job.id, st: job.st, pt: job.pt, strategy: job.strategy, seed: job.sd, qmax: job.q,
      holdout: !!job.holdout, arm, limit, base, identity,
      runtime: process.version, v8: process.versions.v8, platform: process.platform, arch: process.arch,
      playwright: require("playwright/package.json").version, browser: browser.version(),
      browserPath: process.env.CHROME || chromium.executablePath(),
      node, chrome, toNode, toBrowser,
      directTraceHash: hash(JSON.stringify(node.trace)), directCrossHostEqual: true,
      transitionsEqual: true, pass: true, at: new Date().toISOString()
    };
  } finally {
    if (browser) await browser.close().catch(() => {});
    try { fs.rmSync(driver.tmp, { recursive: true, force: true }); } catch {}
  }
  const file = path.join(outDir, jobIndex + "-" + arm + "-" + process.version.replace(/\D/g, "") + "-" + Date.now() + ".json");
  fs.writeFileSync(file, JSON.stringify(result, null, 1) + "\n");
  return result;
}

if (require.main === module) {
  const [mode, ...args] = process.argv.slice(2);
  if (mode === "trial") {
    const [i, arm, outDir, refDir] = args;
    trial(Number(i), arm, outDir, refDir).then(r => {
      console.log(JSON.stringify({
        file: null, job: r.job, arm: r.arm, runtime: r.runtime, browser: r.browser,
        nodeStepSum: r.node.samples.reduce((s, x) => s + x[0], 0),
        chromeStepSum: r.chrome.samples.reduce((s, x) => s + x[0], 0),
        nodeRss: r.node.rss, chromeRss: r.chrome.rss,
        nodeStats: r.node.stats, chromeStats: r.chrome.stats
      }));
    }).catch(e => { console.error(e && e.stack || String(e)); process.exit(1); });
  } else {
    console.error("usage: node docs/ch35/run.cjs trial <jobIndex> <A|B> <outDir> <refDir>");
    process.exit(2);
  }
}
module.exports = { jobs, base, sourceIdentity, lfHash, fingerprint, trial };
