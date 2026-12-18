"use strict";
// CH44 bounded pilot runner. QA only; no production edits.
// Arms: L = original production path; P = CH38 baseline; O = CH44 candidate.
// Bounded panel: PA, AZ (existing oracle) and fresh holdout H44.
const fs = require("node:fs"), path = require("node:path"), os = require("node:os"), vm = require("node:vm");
const assert = require("node:assert/strict"), { execFileSync, spawnSync } = require("node:child_process");
const { pathToFileURL } = require("node:url");
const { hash, root } = require("../../tools/qa/ch20-lib.cjs");
const ch23 = require("../../tools/qa/ch23/adapter.cjs");
const ch32 = require("../../tools/qa/ch32/adapter.cjs");
const installCache = require("../ch33/cache.cjs");
const mathOpt = require("./math-opt.cjs");
const installOptCache = require("./cache-opt.cjs");
const wrapPower = require("./power-opt.cjs");
const router = require("../ch38/router.cjs");
const routerOpt = require("./router-opt.cjs");
const harness = require("../../tests/harness");
const refCh32 = require("../ch32/careers.json");
let chromium = null;
try { chromium = require("playwright").chromium; } catch (e) { /* Node-only profiling does not need Playwright */ }

const base = "5a273e2bc0b168b17258a77786e16acdca7f90d5";
const LIMIT = 4096;
const FUNCS = ["exp", "log", "log10", "sin", "cos", "sqrt", "tanh"];
const jobs = [
  { key: "PA", st: "PA", pt: "D", strategy: "cautious", sd: 520219, q: 32, gold: 0, ch38: 0, ch35: 0, holdout: false },
  { key: "AZ", st: "AZ", pt: "R", strategy: "chaos", sd: 660239, q: 32, gold: 1, ch38: 1, ch35: 1, holdout: false },
  { key: "H44", st: "TX", pt: "D", strategy: "statesman", sd: 440417, q: 24, gold: null, ch38: null, ch35: null, holdout: true }
];
const routeMeta = seed => ({ ruleset: router.SPEC.ruleset, version: router.SPEC.version, seed });
const read = f => fs.readFileSync(path.join(root, f), "utf8");
const lf = x => Buffer.from(String(x).replace(/\r\n/g, "\n"), "utf8");
const lfHash = f => hash(lf(read(f)));
// Router optimization experiment was rejected (custom escaping was slower);
// all arms use the unchanged CH38 router so envelope bytes and fail-closed
// behavior remain identical.
const RouterFor = () => router;

function sourceIdentity() {
  const files = [
    "docs/ch44/run.cjs", "docs/ch44/math-opt.cjs", "docs/ch44/cache-opt.cjs",
    "docs/ch44/power-opt.cjs", "docs/ch44/router-opt.cjs", "docs/ch44/probe.cjs",
    "docs/ch38/router.cjs", "docs/ch33/cache.cjs", "docs/ch32/careers.json",
    "tools/qa/ch32/math.cjs", "tools/qa/ch32/adapter.cjs", "tools/qa/ch23/rules.cjs",
    "tools/qa/ch23/adapter.cjs", "tests/career-holdout.test.js"
  ];
  const out = {};
  for (const f of files) out[f] = { lf: lfHash(f), raw: hash(fs.readFileSync(path.join(root, f))) };
  return out;
}
function protectedDiff() {
  const out = execFileSync("git", ["diff", "--name-only", base, "--", "src", "assets", "index.html", "tests", "tools", "workflows", "package.json", ".github", "docs/ch32", "docs/ch33", "docs/ch35", "docs/ch38"], { cwd: root, encoding: "utf8" }).trim();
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
  const row = psPeak([process.pid]).find(r => r.pid === process.pid);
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

// Prepare untouched legacy copy and CH23-transformed portable copy once.
function prepare() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ch44-"));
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

const originalHarnessLoad = harness.load;
let activeArm = "L", activeSeed = 1;
const statsByGame = new WeakMap();
harness.load = function ch44Load() {
  if (activeArm === "L") return originalHarnessLoad();
  return ch23.create("portable", activeSeed, () => {
    const originalLoadVM = ch32.loadVM;
    ch32.loadVM = fn => {
      const g = originalLoadVM(fn);
      let stats;
      if (activeArm === "P") {
        stats = installCache(g.ctx.Math, LIMIT);
      } else {
        for (const key of FUNCS) g.ctx.Math[key] = mathOpt[key];
        const mathStats = installOptCache(g.ctx.Math, LIMIT);
        const pw = wrapPower(g.ctx.labPower, LIMIT);
        g.ctx.labPower = pw.fn;
        stats = { math: mathStats, power: pw.stats };
      }
      statsByGame.set(g, stats);
      return g;
    };
    try { return ch32.loadVM(() => originalHarnessLoad()); } finally { ch32.loadVM = originalLoadVM; }
  });
};
const { Bot } = require("../../tools/qa/play/bot");
const { STRATEGIES } = require("../../tools/qa/play/strategies");

function nodePlayer(job, arm, input) {
  activeArm = arm;
  activeSeed = job.sd;
  const s = STRATEGIES[job.strategy];
  if (s.controlled || s.setup) throw Error("unexpected strategy");
  const bot = new Bot({ st: job.st, pt: job.pt, sd: job.sd, start: s.start, se: s.se || "comp", ...(s.age !== undefined ? { age: s.age } : {}) });
  const check = () => { if (bot.dead || bot.crashed || bot.errors.length) throw Error(JSON.stringify(bot.errors.map(e => e.actual))); };
  check();
  const R = RouterFor(arm);
  const meta = routeMeta(job.sd);
  const stats = arm === "P" || arm === "O" ? statsByGame.get(bot.g) : null;
  let loadMs = null, openMs = null;
  if (input !== null) {
    const t = performance.now();
    let payload = input;
    const o = performance.now();
    const expected = arm === "L" ? { ruleset: "legacy" } : { ruleset: router.SPEC.ruleset, version: router.SPEC.version, seed: job.sd };
    const d = R.open(input, { expected });
    if (!d.ok) throw Error("route rejected: " + d.code + " " + d.message);
    payload = d.payload;
    openMs = performance.now() - o;
    if (!bot.g.run("loadText(__qaData)", payload)) throw Error("load refused");
    bot.lastEn = bot.g.run("G.en && {yr:G.en.yr,k:G.en.k}");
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
    if (arm === "P" || arm === "O") {
      const saved = R.save(payload, meta);
      if (!saved.ok) throw Error(arm + " route save rejected: " + saved.code);
      text = saved.text;
    } else {
      const saved = R.save(payload);
      if (!saved.ok || saved.route !== "legacy" || saved.text !== payload) throw Error("legacy route altered default save");
      if (q === 0) {
        const obj = JSON.parse(payload);
        assert.deepEqual(Object.keys(obj).sort(), ["G", "R", "app", "v"]);
        assert.equal(obj.app, "republic"); assert.equal(obj.v, 11);
      }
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

function browserPlayer(job, arm, input, Bot, STRATEGIES) {
  const s = STRATEGIES[job.strategy];
  if (s.controlled || s.setup) throw Error("unexpected strategy");
  const bot = new Bot({ st: job.st, pt: job.pt, sd: job.sd, start: s.start, se: s.se || "comp", ...(s.age !== undefined ? { age: s.age } : {}) });
  const check = () => { if (bot.dead || bot.crashed || bot.errors.length) throw Error(JSON.stringify(bot.errors.map(e => e.actual))); };
  check();
  let loadMs = null, openMs = null;
  if (input !== null) {
    const t = performance.now();
    let payload = input;
    const o = performance.now();
    const expected = arm === "L" ? { ruleset: "legacy" } : { ruleset: "portable", version: "ch32-experiment-1", seed: job.sd };
    const d = RepublicRouting.open(input, { expected });
    if (!d.ok) throw Error("route rejected: " + d.code + " " + d.message);
    payload = d.payload;
    openMs = performance.now() - o;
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
    if (arm === "P" || arm === "O" || arm === "portable") {
      const meta = { ruleset: "portable", version: "ch32-experiment-1", seed: job.sd };
      const saved = RepublicRouting.save(payload, meta);
      if (!saved.ok) throw Error("portable route save rejected: " + saved.code);
      text = saved.text;
    } else {
      const saved = RepublicRouting.save(payload);
      if (!saved.ok || saved.route !== "legacy" || saved.text !== payload) throw Error("legacy route altered default save");
      if (q === 0) {
        const obj = JSON.parse(payload);
        if (Object.keys(obj).sort().join(",") !== "G,R,app,v" || obj.app !== "republic" || obj.v !== 11) throw Error("legacy save altered");
      }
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
 window.ch44Start=(job,arm,input)=>{window.ch44Step=(${browserPlayer.toString()})(job,arm,input,Bot,STRATEGIES)};
})();`;
}
const routerGlobal = () => "window.RepublicRouting=(function(){const module={exports:{}};" + read("docs/ch38/router.cjs") + "\nreturn module.exports;})();";
const routerOptGlobal = () => "window.RepublicRouting=(function(){const module={exports:{}};" + read("docs/ch44/router-opt.cjs") + "\nreturn module.exports;})();";

async function web(browser, job, arm, input, refDir) {
  const prep = currentPrep;
  const ctx = await browser.newContext({ offline: true, serviceWorkers: "block", viewport: { width: 1440, height: 900 } });
  const errors = [];
  try {
    const p = await ctx.newPage();
    p.on("pageerror", e => errors.push(e.message));
    p.on("request", r => { if (/^https?:/.test(r.url())) errors.push("external request"); });
    if (arm === "P") {
      const init = ch32.script + "\nwindow.ch33Stats=(" + installCache.toString() + ")(Math," + LIMIT + ");\n" +
        read("tools/qa/ch23/rules.cjs") + "\n" + routerGlobal() +
        "\nwindow.labPower=RepublicPortableRules.power;window.labChoices=RepublicPortableRules.choice('portable'," + job.sd + ");";
      await p.addInitScript({ content: init });
    } else if (arm === "O") {
      const init = read("docs/ch44/math-opt.cjs") + "\nwindow.ch44Stats=(" + installOptCache.toString() + ")(Math," + LIMIT + ");\n" +
        read("tools/qa/ch23/rules.cjs") + "\n" + routerGlobal() +
        "\nwindow.ch44Power=(" + wrapPower.toString() + ")(RepublicPortableRules.power," + LIMIT + ");window.ch44PowerStats=window.ch44Power.stats;window.labPower=window.ch44Power.fn;window.labChoices=RepublicPortableRules.choice('portable'," + job.sd + ");";
      await p.addInitScript({ content: init });
    } else {
      await p.addInitScript({ content: routerGlobal() });
    }
    const dir = arm === "L" ? prep.legacyTmp : prep.portableTmp;
    await p.goto(pathToFileURL(path.join(dir, "index.html")).href);
    if (arm !== "L") assert(await p.evaluate(() => PFL === PLIB && PFL.length > 0 && typeof labPower === "function"));
    await p.addScriptTag({ content: bundle() });
    await p.evaluate(([j, a, i]) => window.ch44Start(j, a, i), [job, arm, input]);
    return { page: p, errors };
  } catch (e) { await ctx.close(); throw e; }
}

function goldFp(row, field, host, q) {
  const key = host === "chrome" ? "browser" : host;
  const r = field === "direct" ? row.direct[q][key] : row[field][q - 16];
  return [q, r.utf8, r.sha256, ...r.rng, r.off, r.change, r.elections];
}
function compareTrace(actual, refTrace, goldRow, field, host, label) {
  assert.equal(actual.length, refTrace.length, label + " length");
  for (let i = 0; i < actual.length; i++) {
    assert.deepEqual(actual[i], refTrace[i], label + " reference mismatch at q=" + actual[i][0]);
    if (goldRow) assert.deepEqual(actual[i], goldFp(goldRow, field, host, actual[i][0]), label + " CH32 gold mismatch at q=" + actual[i][0]);
  }
}
function ch35Reference(jobIndex) {
  const dir = path.join(root, "docs/ch35/raw/node26");
  const prefix = String(jobIndex) + "-B-";
  const files = fs.readdirSync(dir).filter(f => f.startsWith(prefix) && f.endsWith(".json")).sort();
  assert(files.length > 0, "missing CH35 arm-B reference for job " + jobIndex);
  const rel = "docs/ch35/raw/node26/" + files[0];
  const raw = fs.readFileSync(path.join(root, rel)), data = JSON.parse(raw.toString("utf8"));
  assert.equal(data.arm, "B"); assert.equal(data.pass, true); assert.equal(data.job, jobs[jobIndex].key === "H44" ? "H44" : jobs[jobIndex].key);
  return { path: rel, job: data.job, trace: { node: data.node.trace, chrome: data.chrome.trace, toNode: data.toNode.trace, toBrowser: data.toBrowser.trace } };
}
function ch38LegacyReference(jobIndex) {
  const dir = path.join(root, "docs/ch38/raw/node26");
  const prefix = String(jobIndex) + "-L-";
  const files = fs.readdirSync(dir).filter(f => f.startsWith(prefix) && f.endsWith(".json")).sort();
  assert(files.length > 0, "missing CH38 legacy reference for job " + jobIndex);
  const rel = "docs/ch38/raw/node26/" + files[0];
  const data = JSON.parse(fs.readFileSync(path.join(root, rel), "utf8"));
  assert.equal(data.route, "L"); assert.equal(data.pass, true);
  return { path: rel, trace: { node: data.node.trace, chrome: data.chrome.trace }, sameHost: { node: data.sameHostNode.trace, chrome: data.sameHostChrome.trace } };
}

async function measure(host, job, arm, input, run, page, browser, refDir) {
  const session = page && await page.context().newCDPSession(page);
  const samples = [], trace = [];
  let heap = 0, sampledRss = 0, q16Payload = null;
  try {
    const qStart = input ? 16 : 0, qEnd = input ? 19 : job.q;
    for (let q = qStart; q <= qEnd; q++) {
      const advance = q > qStart;
      const r = await run(q, advance);
      const used = page ? (await session.send("Runtime.getHeapUsage")).usedSize : process.memoryUsage().heapUsed;
      heap = Math.max(heap, used);
      if (!page) sampledRss = Math.max(sampledRss, process.memoryUsage().rss);
      if (q === 16 && input === null) q16Payload = r.payload;
      const payloadBytes = Buffer.from(r.payload, "utf8");
      const fp = [q, payloadBytes.length, hash(payloadBytes), ...r.rng, r.off, r.change, r.elections];
      trace.push(fp);
      if (advance) samples.push([+r.step.toFixed(3), +r.serialize.toFixed(3), +(r.routerSave || 0).toFixed(3), +(r.loadMs || 0).toFixed(3), +(r.openMs || 0).toFixed(3)]);
    }
  } finally {
    if (session && session.detach) await session.detach().catch(() => {});
  }
  const finalStats = page
    ? (arm === "P" ? await page.evaluate(() => window.ch33Stats) : arm === "O" ? await page.evaluate(() => ({ math: window.ch44Stats, power: window.ch44PowerStats })) : null)
    : (arm === "P" || arm === "O" ? (run.stats || null) : null);
  let mem;
  if (page) {
    const rss = await browserRss(browser);
    mem = { heap, rss: rss.rss, rendererSum: rss.rendererSum, rendererCount: rss.rendererCount, rendererPid: rss.rendererPid };
  } else mem = { heap, rss: nodePeak(), sampledRss };
  return { host, samples, trace, count: trace.length, traceHash: hash(JSON.stringify(trace)), stats: finalStats, q16Payload, ...mem };
}

function readRef(file, fallback) {
  if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, "utf8"));
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(fallback, null, 1) + "\n");
  return null;
}

async function single(jobKey, arm, host, refDir, outFile) {
  const job = jobs.find(j => j.key === jobKey);
  assert(job, "unknown job " + jobKey);
  assert(["L", "P", "O"].includes(arm), "bad arm"); assert(["node", "chrome"].includes(host), "bad host");
  protectedDiff();
  const identity = sourceIdentity();
  const prep = prepare();
  currentPrep = prep;
  let browser = null, result = null;
  try {
    let direct, continuation, contInput;
    if (host === "node") {
      direct = await measure("node", job, arm, null, nodePlayer(job, arm, null), null, null, refDir);
      const R = RouterFor(arm), meta = routeMeta(job.sd);
      if (arm === "L") contInput = direct.q16Payload;
      else {
        const saved = R.save(direct.q16Payload, meta);
        assert(saved.ok, "q16 wrap failed");
        contInput = saved.text;
      }
      continuation = await measure("node", job, arm, contInput, nodePlayer(job, arm, contInput), null, null, refDir);
    } else {
      assert(chromium, "playwright unavailable");
      browser = await chromium.launch({ executablePath: process.env.CHROME || chromium.executablePath(), args: ["--disable-gpu"] });
      const webRun = await web(browser, job, arm, null, refDir);
      const step = makeBrowserStep(webRun.page);
      direct = await measure("chrome", job, arm, null, step, webRun.page, browser, refDir);
      assert.deepEqual(webRun.errors, []);
      const R = RouterFor(arm), meta = routeMeta(job.sd);
      if (arm === "L") contInput = direct.q16Payload;
      else {
        const saved = R.save(direct.q16Payload, meta);
        assert(saved.ok, "q16 wrap failed");
        contInput = saved.text;
      }
      const webRun2 = await web(browser, job, arm, contInput, refDir);
      const step2 = makeBrowserStep(webRun2.page);
      continuation = await measure("chrome", job, arm, contInput, step2, webRun2.page, browser, refDir);
      assert.deepEqual(webRun2.errors, []);
      await webRun.page.context().close();
      await webRun2.page.context().close();
    }
    const hostField = host;
    assert.equal(direct.trace.length, job.q + 1, "direct trace length");
    assert.equal(continuation.trace.length, 4, "continuation trace length");
    assert.deepEqual(continuation.trace, direct.trace.slice(16, 20), "continuation differs from direct q16-19");
    let oracle;
    if (arm === "L" && job.ch38 !== null) {
      const ref = ch38LegacyReference(job.ch38);
      compareTrace(direct.trace, ref.trace[host], null, null, host, "legacy " + job.key + " " + host);
      compareTrace(continuation.trace, ref.sameHost[host], null, null, host, "legacy continuation " + job.key + " " + host);
      oracle = { kind: "published-ch38-legacy-trace", path: ref.path, sameHostTrace: true };
    } else if (arm !== "L" && job.ch35 !== null) {
      const ref = ch35Reference(job.ch35), gold = refCh32.rows[job.gold];
      compareTrace(direct.trace, ref.trace[host], gold, "direct", host, "portable " + job.key + " " + host);
      compareTrace(continuation.trace, host === "node" ? ref.trace.toNode : ref.trace.toBrowser, gold, host === "node" ? "browserToNode" : "nodeToBrowser", host, "portable continuation " + job.key + " " + host);
      oracle = { kind: "ch32-gold+ch35-armB-trace", ch35: ref.path, ch32Gold: job.gold };
    } else if (arm === "L") {
      const file = path.join(refDir, "legacy-" + job.key + "-" + host + ".json");
      const trace = { direct: direct.trace };
      const prev = readRef(file, trace);
      if (prev) assert.deepEqual(trace, prev, "legacy holdout trace differs from first baseline");
      oracle = { kind: "fresh-per-host-legacy-baseline", ref: "legacy-" + job.key + "-" + host + ".json", baselineCreated: !prev };
    } else {
      const file = path.join(refDir, "portable-" + job.key + ".json");
      const trace = { direct: direct.trace };
      const prev = readRef(file, trace);
      if (prev) assert.deepEqual(trace, prev, "portable holdout trace differs from first portable reference");
      oracle = { kind: "fresh-portable-cross-host-reference", ref: "portable-" + job.key + ".json", referenceCreated: !prev, crossHost: true };
    }
    result = {
      job: job.key, st: job.st, pt: job.pt, strategy: job.strategy, seed: job.sd, qmax: job.q, holdout: !!job.holdout,
      arm, host, base, identity, changedSources: prep.changed, runtime: process.version, v8: process.versions.v8,
      platform: process.platform, arch: process.arch, playwright: chromium ? require("playwright/package.json").version : null,
      browser: browser ? browser.version() : null, browserPath: process.env.CHROME || (chromium ? chromium.executablePath() : null),
      direct, continuation: { count: continuation.count, traceHash: continuation.traceHash, trace: continuation.trace, stats: continuation.stats }, oracle,
      pass: true, at: new Date().toISOString()
    };
  } finally {
    if (browser) await browser.close().catch(() => {});
    try { fs.rmSync(prep.tmp, { recursive: true, force: true }); } catch {}
  }
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, JSON.stringify(result, null, 1) + "\n");
  return result;
}
let currentPrep = null;

// Browser direct runs use the same arm/mode on the page-created step.
function makeBrowserStep(page) { return (q, advance) => page.evaluate(([n, b]) => window.ch44Step(n, b), [q, advance]); }

async function batch(options) {
  const outRoot = path.join(root, "docs/ch44/raw");
  fs.rmSync(outRoot, { recursive: true, force: true });
  const refDir = path.join(os.tmpdir(), "ch44-ref-" + process.pid + "-" + Date.now());
  fs.mkdirSync(refDir, { recursive: true });
  const seq = ["L", "P", "O", "O", "P", "L"];
  const runs = [];
  for (const host of ["node", "chrome"]) {
    for (const job of jobs) {
      for (let i = 0; i < seq.length; i++) {
        const arm = seq[i];
        const outFile = path.join(outRoot, host, job.key + "-" + arm + "-" + (i + 1) + ".json");
        const t = Date.now();
        const r = spawnSync(process.execPath, [path.join(__dirname, "run.cjs"), "single", job.key, arm, host, refDir, outFile], { cwd: root, env: process.env, encoding: "utf8", timeout: 600000 });
        if (r.status !== 0) throw Error("run failed " + job.key + " " + arm + " " + host + ":\n" + r.stderr + "\n" + r.stdout);
        runs.push({ host, job: job.key, arm, pos: i + 1, file: path.relative(root, outFile).split(path.sep).join("/"), wallMs: Date.now() - t });
        console.log("done", host, job.key, arm, i + 1, ((Date.now() - t) / 1000).toFixed(1) + "s");
      }
    }
  }
  const meta = { base, sequence: seq, refDirRemoved: true, runtime: process.version, browser: process.env.CHROME || null, runs, at: new Date().toISOString() };
  fs.rmSync(refDir, { recursive: true, force: true });
  fs.writeFileSync(path.join(outRoot, "_batch.json"), JSON.stringify(meta, null, 1) + "\n");
  console.log("batch complete", runs.length, "runs");
}

if (require.main === module) {
  const [mode, ...args] = process.argv.slice(2);
  if (mode === "single") {
    const [jobKey, arm, host, refDir, outFile] = args;
    single(jobKey, arm, host, refDir, outFile).then(r => console.log(JSON.stringify({ job: r.job, arm: r.arm, host: r.host, pass: r.pass }))).catch(e => { console.error(e && e.stack || String(e)); process.exit(1); });
  } else if (mode === "batch") {
    batch().catch(e => { console.error(e && e.stack || String(e)); process.exit(1); });
  } else {
    console.error("usage: node docs/ch44/run.cjs single <job> <L|P|O> <node|chrome> <refDir> <outFile> | batch");
    process.exit(2);
  }
}
module.exports = { jobs, routeMeta, sourceIdentity, protectedDiff, prepare, single, batch };
