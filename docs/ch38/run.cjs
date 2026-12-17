"use strict";
// CH38 isolated routing qualification runner. QA only. No production edits.
// Runs legacy default (L) and explicit portable envelope (P) paths in Node and Chromium.
const fs = require("node:fs"), path = require("node:path"), os = require("node:os"), vm = require("node:vm");
const assert = require("node:assert/strict"), { execFileSync } = require("node:child_process");
const { pathToFileURL } = require("node:url");
const { hash, root } = require("../../tools/qa/ch20-lib.cjs");
const ch23 = require("../../tools/qa/ch23/adapter.cjs");
const ch32 = require("../../tools/qa/ch32/adapter.cjs");
const install = require("../ch33/cache.cjs");
const router = require("./router.cjs");
const harness = require("../../tests/harness");
const { chromium } = require("playwright");
const refCh32 = require("../ch32/careers.json");

const base = "b19a291d5514e0e16bc38d89b3d1b9aeb3a1e3cd";
const LIMIT = 4096;
const jobs = [
  ...refCh32.rows.map((row, i) => ({ ...row.job, id: row.job.st, gold: i })),
  { id: "H1", st: "FL", pt: "R", strategy: "cautious", sd: 314159, q: 32, parity: true, holdout: true },
  { id: "H2", st: "NY", pt: "D", strategy: "chaos", sd: 271828, q: 32, parity: true, holdout: true },
  { id: "H3", st: "OH", pt: "R", strategy: "grassroots", sd: 161803, q: 48, parity: true, holdout: true }
];
const routeMeta = seed => ({ ruleset: router.SPEC.ruleset, version: router.SPEC.version, seed });
const read = f => fs.readFileSync(path.join(root, f), "utf8");
const lf = x => Buffer.from(String(x).replace(/\r\n/g, "\n"), "utf8");
const lfHash = f => hash(lf(read(f)));
const runtimeTag = () => process.version.startsWith("v26") ? "node26" : process.version.startsWith("v22") ? "node22" : "other-" + process.version;

function sourceIdentity() {
  const expected = {
    "docs/ch33/cache.cjs": "1e1ec932dddb2b6ec2a4ce1ef457f674cd1e80f782df2d24ecb2617dd4175baf",
    "docs/ch32/careers.json": "2349df59951eead89eacc6aa70b50843a665f2152199d06ae0a051d89f7913a9",
    "docs/ch28/run.cjs": "054199f68d756fe766f1337349eabcfae6dbda7ac02b1ededdcb2b87aca47785",
    "tools/qa/ch32/math.cjs": refCh32.contract.math,
    "tools/qa/ch32/adapter.cjs": refCh32.contract.adapter,
    "tools/qa/ch23/rules.cjs": null,
    "tools/qa/ch23/adapter.cjs": null,
    "tests/career-holdout.test.js": null,
    "docs/ch38/router.cjs": null,
    "docs/ch38/run.cjs": null
  };
  const out = {};
  for (const [f, exp] of Object.entries(expected)) {
    const h = lfHash(f);
    if (exp) assert.equal(h, exp, "canonical LF source receipt changed: " + f);
    out[f] = { lf: h, raw: hash(fs.readFileSync(path.join(root, f))) };
  }
  return out;
}
function protectedDiff() {
  const out = execFileSync("git", ["diff", "--name-only", base, "--", "src", "assets", "index.html", "tests", "tools", "workflows", "package.json", ".github", "docs/ch32", "docs/ch33", "docs/ch35"], { cwd: root, encoding: "utf8" }).trim();
  assert.equal(out, "", "protected paths changed from base: " + out);
  return out;
}

function psPeak(pids) {
  const script = path.join(root, "docs/ch35/peak.ps1");
  const out = execFileSync("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", script, pids.join(",")], { encoding: "utf8", timeout: 20000 });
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
    return { rss: page.peak, rendererSum: rows.reduce((s, r) => s + r.peak, 0), rendererCount: renderers.length, rendererPid: page.pid };
  } finally { await cdp.detach(); }
}

// Prepare untouched legacy copy and CH23-transformed portable copy once per trial.
function prepare() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ch38-"));
  const legacyTmp = path.join(tmp, "legacy"), portableTmp = path.join(tmp, "portable");
  for (const d of [legacyTmp, portableTmp]) {
    fs.mkdirSync(d, { recursive: true });
    for (const f of ["index.html", "src", "assets"]) fs.cpSync(path.join(root, f), path.join(d, f), { recursive: true });
  }
  const scripts = new Map(), old = vm.runInContext;
  try {
    vm.runInContext = function (code, ctx, opt) {
      if (opt && opt.filename) scripts.set(opt.filename, code);
      return old(code, ctx, opt);
    };
    ch23.create("portable", 1, () => originalHarnessLoad());
  } finally { vm.runInContext = old; }
  const changed = [];
  for (const [name, code] of scripts) {
    if (code !== read("src/" + name)) {
      assert(read("index.html").includes('src="src/' + name + '"'));
      fs.writeFileSync(path.join(portableTmp, "src", name), code);
      changed.push(name);
    }
  }
  assert.equal(changed.length, 14, "unexpected transformed source count");
  return { tmp, legacyTmp, portableTmp, changed };
}

// Node loading: legacy uses original game; portable uses CH23 adapter + CH32 math + CH33 cache.
const originalHarnessLoad = harness.load;
let activeMode = "legacy", activeSeed = 1;
const statsByGame = new WeakMap();
harness.load = function ch38Load() {
  if (activeMode === "legacy") return originalHarnessLoad();
  return ch23.create("portable", activeSeed, () => {
    let stats;
    const originalLoadVM = ch32.loadVM;
    ch32.loadVM = fn => {
      const g = originalLoadVM(fn);
      stats = install(g.ctx.Math, LIMIT);
      return g;
    };
    try {
      const g = ch32.loadVM(() => originalHarnessLoad());
      statsByGame.set(g, stats);
      return g;
    } finally { ch32.loadVM = originalLoadVM; }
  });
};
const { Bot } = require("../../tools/qa/play/bot");
const { STRATEGIES } = require("../../tools/qa/play/strategies");

function nodePlayer(job, mode, input, meta) {
  activeMode = mode === "portable" ? "portable" : "legacy";
  activeSeed = job.sd;
  const s = STRATEGIES[job.strategy];
  if (s.controlled || s.setup || s.age) throw Error("unexpected strategy");
  const bot = new Bot({ st: job.st, pt: job.pt, sd: job.sd, start: s.start, se: s.se || "comp" });
  const check = () => { if (bot.dead || bot.crashed || bot.errors.length) throw Error(JSON.stringify(bot.errors.map(e => e.actual))); };
  check();
  const stats = mode === "portable" ? statsByGame.get(bot.g) : null;
  let loadMs = null, openMs = null;
  if (input !== null) {
    const t = performance.now();
    let payload = input;
    if (mode !== "legacy-baseline") {
      const o = performance.now();
      const expected = mode === "portable" ? { ruleset: router.SPEC.ruleset, version: router.SPEC.version, seed: job.sd } : { ruleset: "legacy" };
      const d = router.open(input, { expected });
      if (!d.ok) throw Error("route rejected: " + d.code + " " + d.message);
      payload = d.payload;
      openMs = performance.now() - o;
    }
    if (!bot.g.run("loadText(__qaData)", payload)) throw Error("load refused");
    if (job.parity) bot.lastEn = bot.g.run("G.en && {yr:G.en.yr,k:G.en.k}");
    loadMs = performance.now() - t;
  }
  let previous = bot.state().off;
  const step = (q, advance) => {
    const t = performance.now();
    if (advance) { s.quarter(bot, q - 1); bot.tick(); check(); }
    const stepMs = performance.now() - t;
    if (bot.q !== q) throw Error("quarter mismatch " + bot.q + " vs " + q);
    const saveStart = performance.now();
    const payload = bot.g.run("saveText()");
    const routeStart = performance.now();
    let text = payload;
    if (mode === "portable") {
      const saved = router.save(payload, meta);
      if (!saved.ok) throw Error("portable route save rejected: " + saved.code);
      text = saved.text;
    } else if (mode === "legacy-routed") {
      const saved = router.save(payload);
      if (!saved.ok || saved.route !== "legacy" || saved.text !== payload) throw Error("legacy route altered default save");
    }
    const routerSave = performance.now() - routeStart;
    const serialize = performance.now() - saveStart;
    const rng = bot.g.run("[R,G.sx.r]");
    if (!rng.every(Number.isFinite)) throw Error("missing stream");
    const off = bot.state().off;
    const change = previous !== off ? { from: previous, to: off } : null;
    previous = off;
    return { q, text, payload, rng, step: stepMs, serialize, routerSave, loadMs: advance ? null : loadMs, openMs: advance ? null : openMs,
      elections: bot.m.elections.filter(e => e.q === q), off, change };
  };
  step.stats = stats;
  return step;
}

// Browser player: same natural Bot and strategy, executing inside the real page realm.
function browserPlayer(job, mode, input, meta, Bot, STRATEGIES) {
  const s = STRATEGIES[job.strategy];
  if (s.controlled || s.setup || s.age) throw Error("unexpected strategy");
  const bot = new Bot({ st: job.st, pt: job.pt, sd: job.sd, start: s.start, se: s.se || "comp" });
  const check = () => { if (bot.dead || bot.crashed || bot.errors.length) throw Error(JSON.stringify(bot.errors.map(e => e.actual))); };
  check();
  let loadMs = null, openMs = null;
  if (input !== null) {
    const t = performance.now();
    let payload = input;
    if (mode !== "legacy-baseline") {
      const o = performance.now();
      const expected = mode === "portable" ? { ruleset: "portable", version: "ch32-experiment-1", seed: job.sd } : { ruleset: "legacy" };
      const d = RepublicRouting.open(input, { expected });
      if (!d.ok) throw Error("route rejected: " + d.code + " " + d.message);
      payload = d.payload;
      openMs = performance.now() - o;
    }
    if (!bot.g.run("loadText(__qaData)", payload)) throw Error("load refused");
    bot.lastEn = bot.g.run("G.en && {yr:G.en.yr,k:G.en.k}");
    loadMs = performance.now() - t;
  }
  let previous = bot.state().off;
  return (q, advance) => {
    const t = performance.now();
    if (advance) { s.quarter(bot, q - 1); bot.tick(); check(); }
    const stepMs = performance.now() - t;
    if (bot.q !== q) throw Error("quarter mismatch " + bot.q + " vs " + q);
    const saveStart = performance.now();
    const payload = bot.g.run("saveText()");
    const routeStart = performance.now();
    let text = payload;
    if (mode === "portable") {
      const saved = RepublicRouting.save(payload, meta);
      if (!saved.ok) throw Error("portable route save rejected: " + saved.code);
      text = saved.text;
    } else if (mode === "legacy-routed") {
      const saved = RepublicRouting.save(payload);
      if (!saved.ok || saved.route !== "legacy" || saved.text !== payload) throw Error("legacy route altered default save");
    }
    const routerSave = performance.now() - routeStart;
    const serialize = performance.now() - saveStart;
    const rng = bot.g.run("[R,G.sx.r]");
    if (!rng.every(Number.isFinite)) throw Error("missing stream");
    const off = bot.state().off;
    const change = previous !== off ? { from: previous, to: off } : null;
    previous = off;
    return { q, text, payload, rng, step: stepMs, serialize, routerSave, loadMs: advance ? null : loadMs, openMs: advance ? null : openMs,
      elections: bot.m.elections.filter(e => e.q === q), off, change };
  };
}

const wrap = file => "((module)=>{" + read(file) + "\n;return module.exports})({exports:{}})";
function bundle() {
  return `(()=>{
 const modules=Object.create(null);
 const require=id=>{if(!modules[id])throw Error("unexpected QA dependency "+id);return modules[id]};
 modules["../../../tests/harness.js"]={load:()=>({run(code,data){
  if(arguments.length===1)return window.eval(code);
  if(Object.hasOwn(window,"__qaData"))throw Error("nested data");
  window.__qaData=JSON.parse(JSON.stringify(data));
  try{return window.eval(code)}finally{delete window.__qaData}
 }})};
 modules["../diag"]={Collector:${require("../../tools/qa/diag").Collector.toString()}};
 modules["../lab/funnel"]=${wrap("tools/qa/lab/funnel.js")};
 const {Bot}=${wrap("tools/qa/play/bot.js")};
 const {STRATEGIES}=${wrap("tools/qa/play/strategies.js")};
 window.ch38Start=(job,mode,input,meta)=>{window.ch38Step=(${browserPlayer.toString()})(job,mode,input,meta,Bot,STRATEGIES)};
})();`;
}
const routerGlobal = () => "window.RepublicRouting=(function(){const module={exports:{}};" + read("docs/ch38/router.cjs") + "\nreturn module.exports;})();";

async function web(browser, job, mode, input, fn) {
  const prep = currentPrep;
  const ctx = await browser.newContext({ offline: true, serviceWorkers: "block", viewport: { width: 1440, height: 900 } });
  const errors = [];
  try {
    const p = await ctx.newPage();
    p.on("pageerror", e => errors.push(e.message));
    p.on("request", r => { if (/^https?:/.test(r.url())) errors.push("external request"); });
    if (mode === "portable") {
      const init = ch32.script + "\nwindow.ch33Stats=(" + install.toString() + ")(Math," + LIMIT + ");\n" +
        read("tools/qa/ch23/rules.cjs") + "\n" + routerGlobal() +
        "\nwindow.labPower=RepublicPortableRules.power;window.labChoices=RepublicPortableRules.choice('portable'," + job.sd + ");";
      await p.addInitScript({ content: init });
    } else if (mode === "legacy-routed") {
      await p.addInitScript({ content: routerGlobal() });
    }
    const dir = mode === "portable" ? prep.portableTmp : prep.legacyTmp;
    await p.goto(pathToFileURL(path.join(dir, "index.html")).href);
    if (mode === "portable") assert(await p.evaluate(() => PFL === PLIB && PFL.length > 0 && typeof labPower === "function"));
    await p.addScriptTag({ content: bundle() });
    const meta = mode === "portable" ? routeMeta(job.sd) : null;
    await p.evaluate(([j, m, i, mt]) => window.ch38Start(j, m, i, mt), [job, mode, input, meta]);
    await fn((q, a) => p.evaluate(([n, b]) => window.ch38Step(n, b), [q, a]), p);
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
}

function baseDirFor(refDir, jobIndex, host) {
  return path.join(refDir, "legacy", runtimeTag(), String(jobIndex), host);
}
function portableRefPath(refDir, jobIndex, q) {
  return path.join(refDir, "portable", String(jobIndex), "q" + q + ".save");
}

async function measure(host, jobIndex, mode, input, run, page, browser, refDir) {
  const job = jobs[jobIndex];
  const session = page && await page.context().newCDPSession(page);
  const samples = [], trace = [], envelopes = [];
  let heap = 0, sampledRss = 0;
  try {
    const qStart = input ? 16 : 0, qEnd = input ? 19 : job.q;
    for (let q = qStart; q <= qEnd; q++) {
      const advance = q > qStart;
      const r = await run(q, advance);
      const used = page ? (await session.send("Runtime.getHeapUsage")).usedSize : process.memoryUsage().heapUsed;
      heap = Math.max(heap, used);
      if (!page) sampledRss = Math.max(sampledRss, process.memoryUsage().rss);
      const payloadBytes = Buffer.from(r.payload, "utf8");
      const fp = [q, payloadBytes.length, hash(payloadBytes), ...r.rng, r.off, r.change, r.elections];
      if (mode === "portable") {
        const p = portableRefPath(refDir, jobIndex, q);
        if (fs.existsSync(p)) assert(payloadBytes.equals(fs.readFileSync(p)), "portable payload bytes mismatch at q=" + q + " " + host);
        else { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, payloadBytes, { mode: 0o600 }); }
        const envBytes = Buffer.from(r.text, "utf8");
        const dec = router.open(r.text, { expected: { ruleset: router.SPEC.ruleset, version: router.SPEC.version, seed: job.sd } });
        assert(dec.ok, "saved envelope rejected: " + dec.code);
        assert.equal(dec.payload, r.payload, "envelope payload changed");
        assert.equal(dec.route, "portable"); assert.equal(dec.version, router.SPEC.version); assert.equal(dec.seed, job.sd);
        envelopes.push({ q, bytes: envBytes.length, sha256: hash(envBytes), payloadBytes: payloadBytes.length, payloadSha256: hash(payloadBytes), route: dec.route, version: dec.version, seed: dec.seed });
      } else {
        const p = host === "node" ? path.join(baseDirFor(refDir, jobIndex, "node"), "q" + q + ".save") : path.join(baseDirFor(refDir, jobIndex, "chrome"), "q" + q + ".save");
        if (mode === "legacy-baseline") {
          fs.mkdirSync(path.dirname(p), { recursive: true });
          fs.writeFileSync(p, payloadBytes, { mode: 0o600 });
        } else {
          assert(fs.existsSync(p), "missing legacy baseline bytes at q=" + q + " " + host);
          assert(payloadBytes.equals(fs.readFileSync(p)), "legacy routed bytes differ from baseline at q=" + q + " " + host);
        }
      }
      trace.push(fp);
      if (advance) samples.push([+r.step.toFixed(3), +r.serialize.toFixed(3), +(r.routerSave || 0).toFixed(3)]);
    }
  } finally {
    if (session && session.detach) await session.detach().catch(() => {});
  }
  const finalStats = page ? (mode === "portable" ? await page.evaluate(() => window.ch33Stats) : null) : (mode === "portable" ? (run.stats || null) : null);
  if (mode === "portable") assert(finalStats && finalStats.sin && Number.isFinite(finalStats.sin.calls), "missing cache stats");
  let mem;
  if (page) {
    const rss = await browserRss(browser);
    mem = { heap, rss: rss.rss, rendererSum: rss.rendererSum, rendererCount: rss.rendererCount, rendererPid: rss.rendererPid };
  } else mem = { heap, rss: nodePeak(), sampledRss };
  return { host, samples, trace, count: trace.length, traceHash: hash(JSON.stringify(trace)), stats: finalStats, envelopes, ...mem };
}

function ch35Reference(jobIndex) {
  const tag = runtimeTag();
  const dir = path.join(root, "docs/ch35/raw", tag);
  const prefix = String(jobIndex) + "-B-";
  const files = fs.readdirSync(dir).filter(f => f.startsWith(prefix) && f.endsWith(".json")).sort();
  assert(files.length > 0, "missing CH35 arm-B reference for job " + jobIndex + " " + tag);
  const rel = "docs/ch35/raw/" + tag + "/" + files[0];
  const full = path.join(root, rel), raw = fs.readFileSync(full), data = JSON.parse(raw.toString("utf8"));
  assert.equal(data.arm, "B"); assert.equal(data.pass, true); assert.equal(data.job, jobs[jobIndex].id);
  return { path: rel, sha256Raw: hash(raw), job: data.job, runtime: data.runtime, browser: data.browser,
    trace: { node: data.node.trace, chrome: data.chrome.trace, toNode: data.toNode.trace, toBrowser: data.toBrowser.trace } };
}
function goldFp(row, field, host, q) {
  const key = host === "chrome" ? "browser" : host;
  const r = field === "direct" ? row.direct[q][key] : row[field][q - 16];
  return [q, r.utf8, r.sha256, ...r.rng, r.off, r.change, r.elections];
}
function compareTrace(actual, refTrace, goldRow, field, host, label) {
  assert.equal(actual.length, refTrace.length, label + " length");
  for (let i = 0; i < actual.length; i++) {
    const q = actual[i][0];
    assert.deepEqual(actual[i], refTrace[i], label + " CH35 reference mismatch at q=" + q);
    if (goldRow) assert.deepEqual(actual[i], goldFp(goldRow, field, host, q), label + " CH32 gold mismatch at q=" + q);
  }
}

async function trial(jobIndex, route, outDir, refDir) {
  const job = jobs[jobIndex];
  assert(job, "unknown job index");
  assert(route === "L" || route === "P", "route must be L or P");
  protectedDiff();
  const identity = sourceIdentity();
  const prep = prepare();
  currentPrep = prep;
  fs.mkdirSync(outDir, { recursive: true });
  let browser = null, result = null;
  try {
    let routeResult;
    if (route === "P") {
      const ref = ch35Reference(jobIndex);
      const gold = job.gold !== undefined ? refCh32.rows[job.gold] : null;
      const meta = routeMeta(job.sd);
      const nodeRun = nodePlayer(job, "portable", null, meta);
      const node = await measure("node", jobIndex, "portable", null, nodeRun, null, null, refDir);
      compareTrace(node.trace, ref.trace.node, gold, "direct", "node", "portable node direct");
      browser = await chromium.launch({ executablePath: process.env.CHROME || chromium.executablePath(), args: ["--disable-gpu"] });
      let chrome;
      await web(browser, job, "portable", null, async (run, p) => { chrome = await measure("chrome", jobIndex, "portable", null, run, p, browser, refDir); });
      compareTrace(chrome.trace, ref.trace.chrome, gold, "direct", "chrome", "portable chrome direct");
      assert.deepEqual(node.trace, chrome.trace, "portable direct cross-host trace mismatch");
      const q16file = portableRefPath(refDir, jobIndex, 16);
      const saved16 = router.save(fs.readFileSync(q16file, "utf8"), meta);
      assert(saved16.ok, "failed to wrap q16 payload");
      const env16 = saved16.text;
      const envEntry = node.envelopes.find(e => e.q === 16);
      assert(envEntry && envEntry.sha256 === hash(Buffer.from(env16, "utf8")), "q16 envelope hash mismatch");
      let toNode;
      const toNodeRun = nodePlayer(job, "portable", env16, meta);
      toNode = await measure("node", jobIndex, "portable", env16, toNodeRun, null, null, refDir);
      compareTrace(toNode.trace, ref.trace.toNode, gold, "browserToNode", "node", "portable browser->node");
      assert.deepEqual(toNode.trace, node.trace.slice(16, 20), "portable toNode differs from direct q16-19");
      let toBrowser;
      await web(browser, job, "portable", env16, async (run, p) => { toBrowser = await measure("chrome", jobIndex, "portable", env16, run, p, browser, refDir); });
      compareTrace(toBrowser.trace, ref.trace.toBrowser, gold, "nodeToBrowser", "chrome", "portable node->browser");
      assert.deepEqual(toBrowser.trace, node.trace.slice(16, 20), "portable toBrowser differs from direct q16-19");
      routeResult = { node, chrome, toNode, toBrowser, reference: { ch35: ref.path, ch35RawSha256: ref.sha256Raw, ch35Runtime: ref.runtime, ch35Browser: ref.browser, ch32Gold: !!gold, crossHostEqual: true, q16Envelope: { bytes: Buffer.byteLength(env16), sha256: hash(Buffer.from(env16, "utf8")) } } };
    } else {
      const tag = runtimeTag();
      const baseDir = path.join(refDir, "legacy", tag, String(jobIndex));
      const baseMetaPath = path.join(baseDir, "baseline.json");
      let baseMeta, baseline = null;
      if (fs.existsSync(baseMetaPath)) baseMeta = JSON.parse(fs.readFileSync(baseMetaPath, "utf8"));
      else {
        fs.rmSync(baseDir, { recursive: true, force: true });
        const nodeBase = await measure("node", jobIndex, "legacy-baseline", null, nodePlayer(job, "legacy-baseline", null, null), null, null, refDir);
        browser = await chromium.launch({ executablePath: process.env.CHROME || chromium.executablePath(), args: ["--disable-gpu"] });
        let chromeBase;
        await web(browser, job, "legacy-baseline", null, async (run, p) => { chromeBase = await measure("chrome", jobIndex, "legacy-baseline", null, run, p, browser, refDir); });
        baseMeta = { job: job.id, runtime: process.version, browser: browser.version(), node: nodeBase, chrome: chromeBase };
        fs.writeFileSync(baseMetaPath, JSON.stringify(baseMeta, null, 1) + "\n");
        baseline = { node: nodeBase, chrome: chromeBase };
      }
      const nodeRouted = await measure("node", jobIndex, "legacy-routed", null, nodePlayer(job, "legacy-routed", null, null), null, null, refDir);
      assert.deepEqual(nodeRouted.trace, baseMeta.node.trace, "routed legacy Node trace differs from baseline");
      if (!browser) browser = await chromium.launch({ executablePath: process.env.CHROME || chromium.executablePath(), args: ["--disable-gpu"] });
      let chromeRouted;
      await web(browser, job, "legacy-routed", null, async (run, p) => { chromeRouted = await measure("chrome", jobIndex, "legacy-routed", null, run, p, browser, refDir); });
      assert.deepEqual(chromeRouted.trace, baseMeta.chrome.trace, "routed legacy Chrome trace differs from baseline");
      // Verify default save is plain production JSON, not an envelope.
      for (const host of ["node", "chrome"]) {
        const q0 = JSON.parse(fs.readFileSync(path.join(baseDir, host, "q0.save"), "utf8"));
        assert.deepEqual(Object.keys(q0).sort(), ["G", "R", "app", "v"]); assert.equal(q0.app, "republic"); assert.equal(q0.v, 11);
      }
      const nodeQ16 = fs.readFileSync(path.join(baseDir, "node", "q16.save"), "utf8");
      const chromeQ16 = fs.readFileSync(path.join(baseDir, "chrome", "q16.save"), "utf8");
      const sameHostNode = await measure("node", jobIndex, "legacy-routed", nodeQ16, nodePlayer(job, "legacy-routed", nodeQ16, null), null, null, refDir);
      assert.deepEqual(sameHostNode.trace, baseMeta.node.trace.slice(16, 20), "legacy routed same-host Node continuation differs");
      let sameHostChrome;
      await web(browser, job, "legacy-routed", chromeQ16, async (run, p) => { sameHostChrome = await measure("chrome", jobIndex, "legacy-routed", chromeQ16, run, p, browser, refDir); });
      assert.deepEqual(sameHostChrome.trace, baseMeta.chrome.trace.slice(16, 20), "legacy routed same-host Chrome continuation differs");
      routeResult = { node: nodeRouted, chrome: chromeRouted, sameHostNode, sameHostChrome,
        baselinePath: path.join("legacy", tag, String(jobIndex), "baseline.json"),
        baselineGenerated: !!baseline, baseline: baseline ? { node: baseline.node, chrome: baseline.chrome } : null,
        baselineTraceSha256: hash(JSON.stringify({ node: baseMeta.node.trace, chrome: baseMeta.chrome.trace })),
        defaultSavePlain: true };
    }
    result = {
      job: job.id, st: job.st, pt: job.pt, strategy: job.strategy, seed: job.sd, qmax: job.q, holdout: !!job.holdout,
      route, base, identity, changedSources: prep.changed, runtime: process.version, v8: process.versions.v8,
      platform: process.platform, arch: process.arch, playwright: require("playwright/package.json").version,
      browser: browser.version(), browserPath: process.env.CHROME || chromium.executablePath(),
      ...routeResult, pass: true, at: new Date().toISOString()
    };
  } finally {
    if (browser) await browser.close().catch(() => {});
    try { fs.rmSync(prep.tmp, { recursive: true, force: true }); } catch {}
  }
  const file = path.join(outDir, jobIndex + "-" + route + "-" + process.version.replace(/\D/g, "") + "-" + Date.now() + ".json");
  fs.writeFileSync(file, JSON.stringify(result, null, 1) + "\n");
  return result;
}
let currentPrep = null;

if (require.main === module) {
  const [mode, ...args] = process.argv.slice(2);
  if (mode === "trial") {
    const [i, route, outDir, refDir] = args;
    trial(Number(i), route, outDir, refDir).then(r => {
      console.log(JSON.stringify({ job: r.job, route: r.route, runtime: r.runtime, browser: r.browser, pass: r.pass }));
    }).catch(e => { console.error(e && e.stack || String(e)); process.exit(1); });
  } else {
    console.error("usage: node docs/ch38/run.cjs trial <jobIndex> <L|P> <outDir> <refDir>");
    process.exit(2);
  }
}
module.exports = { jobs, base, routeMeta, sourceIdentity, protectedDiff, prepare, web, measure, nodePlayer, trial };
