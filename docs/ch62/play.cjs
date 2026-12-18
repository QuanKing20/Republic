"use strict";
// CH62 QA single-career runner for isolated candidate arms or legacy production.
// Node uses tests/harness OR the built candidate src dir; Chromium uses the local candidate
// server (separate /src and /index.html) or production server. Never modifies production.
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const ROOT = path.resolve(__dirname, "../..");
const { ARMS } = require("./build.cjs");
const { loadCandidate } = require("./lib/harness.cjs");
const { startServer, startProductionServer } = require("./lib/server.cjs");
const hash = x => crypto.createHash("sha256").update(x).digest("hex");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const BRAIN_SCHEMA = "ch62-driver-brain/1";
function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith("--")) throw Error("unexpected argument " + a);
    const k = a.slice(2), v = argv[i + 1];
    if (v === undefined || v.startsWith("--")) out[k] = true; else { out[k] = v; i++; }
  }
  return out;
}
function stateExpr() {
  return `(()=>{const c=["SH","SS","USH","USS"].filter(ch=>members(ch).some(m=>m.P)).length;return {q:G.n.q,held:c+(G.gov&&G.gov.P?1:0)+(G.prs&&G.prs.P?1:0),age:plAge(),cash:Math.round(G.cash||0),off:G.off,run:G.run,en:G.en?{yr:G.en.yr,k:G.en.k}:null,obs:G.obs?Object.keys(G.obs).length:0};})()`;
}
function summaryNode(bot, st) {
  const ev = bot.m.elections || [], won = ev.filter(e => e.won), lost = ev.filter(e => !e.won);
  const first = {}; for (const o of (bot.m.office || [])) if (!(o.name in first)) first[o.name] = o.q;
  return { ...st, q: bot.g.run("G.n.q"), elections: ev.length, won: won.length, lost: lost.length,
    wonOffices: won.map(e => e.office), lostOffices: lost.map(e => e.office), first,
    bills: { ...bot.m.bills }, funnelKeys: Object.keys(bot.m.funnel || {}).length,
    errors: bot.errors.length, errs: bot.errors.slice(0, 3).map(e => e.actual) };
}
function brainExportNode(bot) {
  const intel = require(path.join(ROOT, "tools/qa/lab/intel.js"));
  const b = intel.of(bot);
  return { schema: BRAIN_SCHEMA, note: "QA driver state checkpoint, separate from the game save", state: {
    penalty: JSON.parse(JSON.stringify(b.penalty || {})), lessons: JSON.parse(JSON.stringify(b.lessons || [])),
    seen: Array.from(b.seen || []), q: b.q, blocked: JSON.parse(JSON.stringify(b.blocked || {})),
    ui: { ich: bot.g.run("ICH") }
  } };
}
function brainImportNode(bot, doc) {
  if (!doc || doc.schema !== BRAIN_SCHEMA || !doc.state) throw Error("Invalid driver brain checkpoint schema");
  const intel = require(path.join(ROOT, "tools/qa/lab/intel.js"));
  const b = intel.of(bot), s = doc.state;
  b.penalty = JSON.parse(JSON.stringify(s.penalty || {})); b.lessons = JSON.parse(JSON.stringify(s.lessons || []));
  b.seen = new Set(s.seen || []); b.q = s.q; b.blocked = JSON.parse(JSON.stringify(s.blocked || {}));
  if (s.ui && typeof s.ui.ich === "string") bot.g.run("ICH=__qaData", s.ui.ich);
  return { q: b.q, seen: b.seen.size, lessons: b.lessons.length, penaltyKeys: Object.keys(b.penalty).length, uiIch: !!(s.ui && typeof s.ui.ich === "string") };
}
function syncResumeObserver(bot) {
  // QA observer baseline only: do not count an election that already happened before the loaded quarter.
  const en = bot.g.run("G.en&&G.en.yr?({yr:G.en.yr,pl:G.en.pl,w:G.en.w,k:G.en.k,t:G.en.title,none:G.en.none,seen:G.en.seen}):null");
  bot.lastEn = en || null;
  const ob = bot.state(); bot.lastOff = ob.off === undefined ? "?" : ob.off;
}
function canonicalTraceEntry(e) { return { q: e.q, bytes: e.bytes, sha256: e.sha256, rng: e.rng, off: e.off, change: e.change, elections: e.elections, en: e.en, obs: e.obs, state: e.state, env: e.env }; }

async function runNode(job, arm, mode, resume, inputPath, q16out, brainout, brainInPath, dumpq, dumpout) {
  const isCand = mode === "candidate";
  if (isCand && !ARMS[arm]) throw Error("Unknown arm " + arm);
  const version = isCand ? ARMS[arm].version : null;
  const harness = require(path.join(ROOT, "tests/harness.js"));
  if (isCand) {
    harness.load = function ch60NodeLoad(skip) {
      const g = loadCandidate(arm, skip);
      g.run("RepublicRouting.enable(__qaData)", { ruleset: "portable", version, seed: job.sd });
      return g;
    };
  }
  const { Bot } = require(path.join(ROOT, "tools/qa/play/bot.js"));
  const { STRATEGIES } = require(path.join(ROOT, "tools/qa/play/strategies.js"));
  const s = STRATEGIES[job.strategy];
  if (!s || s.controlled || s.setup) throw Error("unexpected non-natural strategy " + job.strategy);
  const tAll = performance.now();
  const bot = new Bot({ st: job.st, pt: job.pt, sd: job.sd, start: s.start, se: s.se || "comp", ...(s.age ? { age: s.age } : {}) }, { label: `${job.strategy}/${job.st}/${job.pt}/${job.sd}`, controlled: false });
  if (bot.crashed || bot.errors.length) throw Error("newGame failed: " + JSON.stringify(bot.errors.map(e => e.actual)));
  if (isCand) {
    const cur = bot.g.run("RepublicRouting.current()");
    if (cur.ruleset !== "candidate" || cur.version !== version || cur.seed !== job.sd) throw Error("candidate not active: " + JSON.stringify(cur));
  }
  const qStart = resume ? 16 : 0, qEnd = resume ? Math.min(19, job.q) : job.q;
  let openMs = null, loadMs = null, brainRestored = null;
  if (resume) {
    const raw = fs.readFileSync(path.resolve(inputPath), "utf8");
    const t0 = performance.now();
    let payload = raw;
    if (isCand) {
      const d = bot.g.run("RepublicRouting.open(__qaData.text,{expected:__qaData.expected})", { text: raw, expected: { ruleset: "portable", version, seed: job.sd } });
      if (!d.ok) throw Error("route open rejected " + d.code + ": " + d.message);
      if (d.route !== "candidate" || d.seed !== job.sd || d.version !== version || d.ruleset !== "portable" || d.schema !== "republic-route/1") throw Error("bad candidate route decision");
      payload = d.payload;
      bot.g.run("RepublicRouting.enable(__qaData)", d.metadata);
    }
    openMs = performance.now() - t0;
    const tl = performance.now();
    if (!bot.g.run("loadText(__qaData)", payload)) throw Error("loadText refused resume payload");
    loadMs = performance.now() - tl;
    if (brainInPath) brainRestored = brainImportNode(bot, JSON.parse(fs.readFileSync(path.resolve(brainInPath), "utf8")));
    syncResumeObserver(bot);
  }
  const trace = [], perQuarter = [];
  let prevOff = bot.state().off, stepsMs = 0, maxPayload = 0, maxEnv = 0, payloadTotal = 0, envTotal = 0;
  let brainWritten = null;
  const snap = (q) => {
    const payload = bot.g.run("saveText()");
    let text = payload, env = null;
    if (isCand) {
      const saved = bot.g.run("RepublicRouting.save(__qaData.payload,__qaData.meta)", { payload, meta: { ruleset: "portable", version, seed: job.sd } });
      if (!saved.ok || saved.route !== "candidate" || saved.payload !== payload) throw Error("candidate route save failed " + (saved && saved.code));
      text = saved.text;
      env = { bytes: Buffer.byteLength(text, "utf8"), sha256: hash(text) };
      maxEnv = Math.max(maxEnv, env.bytes); envTotal += env.bytes;
      if (q === 16 && q16out) { fs.mkdirSync(path.dirname(path.resolve(q16out)), { recursive: true }); fs.writeFileSync(path.resolve(q16out), text, "utf8"); }
    } else if (q === 16 && q16out) { fs.mkdirSync(path.dirname(path.resolve(q16out)), { recursive: true }); fs.writeFileSync(path.resolve(q16out), payload, "utf8"); }
    if (dumpout && q === dumpq) { fs.mkdirSync(path.dirname(path.resolve(dumpout)), { recursive: true }); fs.writeFileSync(path.resolve(dumpout), payload, "utf8"); }
    const bytes = Buffer.byteLength(payload, "utf8"), sha256 = hash(payload);
    maxPayload = Math.max(maxPayload, bytes); payloadTotal += bytes;
    const rng = bot.g.run("[R,G.sx.r]");
    const st = bot.g.run(stateExpr());
    const change = prevOff !== st.off ? { from: prevOff, to: st.off } : null; prevOff = st.off;
    const elections = (bot.m.elections || []).filter(e => e.q === q).map(e => ({ office: e.office, yr: e.yr, won: !!e.won }));
    trace.push({ q, bytes, sha256, rng, off: st.off, change, elections, en: st.en, obs: st.obs, state: st, env });
    return { q, payload, text, bytes };
  };
  snap(qStart);
  for (let q = qStart + 1; q <= qEnd; q++) {
    const t0 = performance.now();
    try { s.quarter(bot, q - 1); } catch (e) { bot.exception("strategy " + job.strategy, e); }
    bot.tick(); stepsMs += performance.now() - t0;
    if (bot.crashed || bot.errors.length) throw Error(`bot failed at q=${q}: ` + JSON.stringify(bot.errors.map(e => e.actual)));
    const r = snap(q);
    perQuarter.push({ q, advance: true, bytes: r.bytes, envBytes: r.text !== r.payload ? Buffer.byteLength(r.text, "utf8") : null, ms: +(performance.now() - t0).toFixed(2) });
    if (q === 16 && brainout) {
      const doc = brainExportNode(bot);
      fs.mkdirSync(path.dirname(path.resolve(brainout)), { recursive: true });
      fs.writeFileSync(path.resolve(brainout), JSON.stringify(doc), "utf8");
      brainWritten = { sha256: hash(JSON.stringify(doc)), bytes: Buffer.byteLength(JSON.stringify(doc)), q: doc.state.q, seen: doc.state.seen.length, lessons: doc.state.lessons.length, penaltyKeys: Object.keys(doc.state.penalty).length };
    }
  }
  const st = bot.g.run(stateExpr());
  const summary = summaryNode(bot, st);
  if (summary.errors) throw Error("career errors: " + JSON.stringify(summary.errs));
  return { schema: "ch62-run/1", job, arm: isCand ? arm : null, version, mode, host: "node", runtime: process.version, v8: process.versions.v8, platform: process.platform, arch: process.arch,
    resume, qStart, qEnd, openMs, loadMs, brainRestored, brainWritten, trace, summary,
    cacheStats: isCand ? bot.g.run("ch60CacheStats()") : null, peakRssKb: process.resourceUsage().maxRSS,
    timings: { totalMs: +(performance.now() - tAll).toFixed(1), stepsMs: +stepsMs.toFixed(1), perQuarter },
    sizes: { maxPayload, meanPayload: Math.round(payloadTotal / trace.length), maxEnvelope: maxEnv || null, meanEnvelope: maxEnv ? Math.round(envTotal / trace.length) : null },
    pass: true, at: new Date().toISOString() };
}

function browserBundle(arm, mode) {
  const wrap = file => "((module)=>{" + read(file) + "\n;return module.exports})({exports:{}})";
  const engine = read("tools/qa/diag/engine.js");
  const i0 = engine.indexOf("class Collector {"), i1 = engine.indexOf("\n}", i0) + 2;
  if (i0 < 0 || i1 < 2) throw Error("Collector source not found");
  const collector = engine.slice(i0, i1);
  const version = mode === "candidate" ? ARMS[arm].version : null;
  const browserFn = function browserPlayer() {
    function gstate() {
      const g = window.__ch60Bot.g;
      return g.run(`(()=>{const c=["SH","SS","USH","USS"].filter(ch=>members(ch).some(m=>m.P)).length;return {q:G.n.q,held:c+(G.gov&&G.gov.P?1:0)+(G.prs&&G.prs.P?1:0),age:plAge(),cash:Math.round(G.cash||0),off:G.off,run:G.run,en:G.en?{yr:G.en.yr,k:G.en.k}:null,obs:G.obs?Object.keys(G.obs).length:0};})()`);
    }
    window.ch60ExportBrain = function () {
      const b = window.__ch60Intel.of(window.__ch60Bot);
      return { schema: "ch62-driver-brain/1", note: "QA driver state checkpoint, separate from the game save", state: {
        penalty: JSON.parse(JSON.stringify(b.penalty || {})), lessons: JSON.parse(JSON.stringify(b.lessons || [])),
        seen: Array.from(b.seen || []), q: b.q, blocked: JSON.parse(JSON.stringify(b.blocked || {})),
        ui: { ich: window.__ch60Bot.g.run("ICH") }
      } };
    };
    window.ch60ImportBrain = function (doc) {
      if (!doc || doc.schema !== "ch62-driver-brain/1" || !doc.state) throw Error("Invalid driver brain checkpoint schema");
      const b = window.__ch60Intel.of(window.__ch60Bot), s = doc.state;
      b.penalty = JSON.parse(JSON.stringify(s.penalty || {})); b.lessons = JSON.parse(JSON.stringify(s.lessons || []));
      b.seen = new Set(s.seen || []); b.q = s.q; b.blocked = JSON.parse(JSON.stringify(s.blocked || {}));
      if (s.ui && typeof s.ui.ich === "string") window.__ch60Bot.g.run("ICH=__qaData", s.ui.ich);
      return { q: b.q, seen: b.seen.size, lessons: b.lessons.length, penaltyKeys: Object.keys(b.penalty).length, uiIch: !!(s.ui && typeof s.ui.ich === "string") };
    };
    window.ch60Start = function (job, mode, route, inputText, brainDoc) {
      window.__ch60Job = job; window.__ch60Mode = mode; window.__ch60Route = route;
      const s = STRATEGIES[job.strategy];
      if (!s || s.controlled || s.setup) throw Error("unexpected strategy");
      const bot = new Bot({ st: job.st, pt: job.pt, sd: job.sd, start: s.start, se: s.se || "comp", ...(s.age ? { age: s.age } : {}) }, { label: `${job.strategy}/${job.st}/${job.pt}/${job.sd}`, controlled: false });
      window.__ch60Bot = bot; window.__ch60S = s;
      if (bot.crashed || bot.errors.length) throw Error("newGame failed " + JSON.stringify(bot.errors.map(e => e.actual)));
      if (mode === "candidate") {
        const cur = bot.g.run("RepublicRouting.current()");
        if (cur.ruleset !== "candidate" || cur.version !== route.version || cur.seed !== job.sd) throw Error("candidate not active " + JSON.stringify(cur));
      }
      let openMs = null, loadMs = null, brainRestored = null;
      if (inputText !== null && inputText !== undefined) {
        const t0 = performance.now();
        let payload = inputText;
        if (mode === "candidate") {
          const d = bot.g.run("RepublicRouting.open(__qaData.text,{expected:__qaData.expected})", { text: inputText, expected: { ruleset: "portable", version: route.version, seed: job.sd } });
          if (!d.ok) throw Error("route open rejected " + d.code + ": " + d.message);
          if (d.route !== "candidate" || d.seed !== job.sd || d.version !== route.version || d.ruleset !== "portable" || d.schema !== "republic-route/1") throw Error("bad candidate route decision");
          payload = d.payload; bot.g.run("RepublicRouting.enable(__qaData)", d.metadata);
        }
        openMs = performance.now() - t0;
        const tl = performance.now();
        if (!bot.g.run("loadText(__qaData)", payload)) throw Error("loadText refused resume payload");
        loadMs = performance.now() - tl;
        if (brainDoc) brainRestored = window.ch60ImportBrain(brainDoc);
        const en = bot.g.run("G.en&&G.en.yr?({yr:G.en.yr,pl:G.en.pl,w:G.en.w,k:G.en.k,t:G.en.title,none:G.en.none,seen:G.en.seen}):null");
        bot.lastEn = en || null; const ob = bot.state(); bot.lastOff = ob.off === undefined ? "?" : ob.off;
      }
      window.__ch60PrevOff = bot.state().off;
      return { openMs, loadMs, brainRestored };
    };
    window.ch60Step = function (q, advance) {
      const bot = window.__ch60Bot, s = window.__ch60S, job = window.__ch60Job, mode = window.__ch60Mode, route = window.__ch60Route;
      let stepMs = 0;
      if (advance) {
        const t0 = performance.now();
        try { s.quarter(bot, q - 1); } catch (e) { bot.exception("strategy " + job.strategy, e); }
        bot.tick(); stepMs = performance.now() - t0;
        if (bot.crashed || bot.errors.length) throw Error(`bot failed at q=${q}: ` + JSON.stringify(bot.errors.map(e => e.actual)));
      }
      const qActual = bot.g.run("G.n.q");
      if (qActual !== q) throw Error("quarter mismatch " + qActual + " vs " + q);
      const payload = bot.g.run("saveText()");
      let text = payload, env = null;
      if (mode === "candidate") {
        const saved = bot.g.run("RepublicRouting.save(__qaData.payload,__qaData.meta)", { payload, meta: { ruleset: "portable", version: route.version, seed: job.sd } });
        if (!saved.ok || saved.route !== "candidate" || saved.payload !== payload) throw Error("candidate route save failed " + (saved && saved.code));
        text = saved.text; env = { bytes: text.length, sha256: null };
      }
      const rng = bot.g.run("[R,G.sx.r]");
      const st = gstate();
      const off = st.off;
      const change = window.__ch60PrevOff !== off ? { from: window.__ch60PrevOff, to: off } : null; window.__ch60PrevOff = off;
      const elections = (bot.m.elections || []).filter(e => e.q === q).map(e => ({ office: e.office, yr: e.yr, won: !!e.won }));
      return { q, payload, text, rng, off, change, elections, en: st.en, obs: st.obs, state: st, stepMs };
    };
    window.ch60Finish = function () {
      const bot = window.__ch60Bot, st = gstate();
      const ev = bot.m.elections || [], won = ev.filter(e => e.won), lost = ev.filter(e => !e.won);
      const first = {}; for (const o of (bot.m.office || [])) if (!(o.name in first)) first[o.name] = o.q;
      return { ...st, q: bot.g.run("G.n.q"), elections: ev.length, won: won.length, lost: lost.length,
        wonOffices: won.map(e => e.office), lostOffices: lost.map(e => e.office), first,
        bills: { ...bot.m.bills }, funnelKeys: Object.keys(bot.m.funnel || {}).length,
        errors: bot.errors.length, errs: bot.errors.slice(0, 3).map(e => e.actual) };
    };
  };
  return `(()=>{
 const modules=Object.create(null);
 const require=id=>{if(!modules[id])throw Error("unexpected QA dependency "+id);return modules[id]};
 modules["../../../tests/harness.js"]={load:()=>{const g={run(code,data){
  if(arguments.length===1)return window.eval(code);
  if(Object.hasOwn(window,"__qaData"))throw Error("nested data");
  window.__qaData=JSON.parse(JSON.stringify(data));
  try{return window.eval(code)}finally{delete window.__qaData}
 }}; if(window.__ch60Mode==="candidate"){const j=window.__ch60Job,r=window.__ch60Route;g.run("RepublicRouting.enable(__qaData)",{ruleset:"portable",version:r.version,seed:j.sd});} return g;}};
 modules["../diag"]={Collector:${collector}};
 modules["../lab/funnel"]=${wrap("tools/qa/lab/funnel.js")};
 modules["../lab/intel"]=${wrap("tools/qa/lab/intel.js")};
 const {Bot}=${wrap("tools/qa/play/bot.js")};
 const {STRATEGIES}=${wrap("tools/qa/play/strategies.js")};
 window.__ch60Intel=modules["../lab/intel"]; window.__ch60BotClass=Bot; window.__ch60Strategies=STRATEGIES;
 (${browserFn.toString()})();
})();`;
}

async function runChrome(job, arm, mode, resume, inputPath, q16out, brainout, brainInPath, dumpq, dumpout) {
  const isCand = mode === "candidate";
  if (isCand && !ARMS[arm]) throw Error("Unknown arm " + arm);
  const version = isCand ? ARMS[arm].version : null;
  const { chromium } = require("playwright");
  const server = isCand ? await startServer(arm) : await startProductionServer();
  const executablePath = process.env.CHROME || chromium.executablePath();
  const browser = await chromium.launch({ executablePath, args: ["--disable-gpu"] });
  const ctx = await browser.newContext({ serviceWorkers: "block", viewport: { width: 1440, height: 900 } });
  const errors = [];
  const tAll = performance.now();
  try {
    const p = await ctx.newPage();
    p.on("pageerror", e => errors.push(e.message));
    await p.route("**/*", route => {
      const u = route.request().url();
      if (u.startsWith(server.url) || u.startsWith("data:") || u.startsWith("blob:")) return route.continue();
      errors.push("external request " + u); return route.abort();
    });
    await p.addInitScript({ content: `if (typeof window.process === "undefined") window.process = { env: {} };` });
    await p.goto(server.url + "/index.html");
    await p.addScriptTag({ content: browserBundle(arm, mode) });
    const raw = resume ? fs.readFileSync(path.resolve(inputPath), "utf8") : null;
    const brainDoc = brainInPath ? JSON.parse(fs.readFileSync(path.resolve(brainInPath), "utf8")) : null;
    const routeMeta = isCand ? { ruleset: "portable", version } : null;
    const start = await p.evaluate(([j, m, route, inp, brain]) => window.ch60Start(j, m, route, inp, brain), [job, mode, routeMeta, raw, brainDoc]);
    const qStart = resume ? 16 : 0, qEnd = resume ? Math.min(19, job.q) : job.q;
    const trace = [], perQuarter = [];
    let payloadMax = 0, payloadTotal = 0, envMax = 0, envTotal = 0, stepsMs = 0, brainWritten = null;
    const doStep = async (q, advance) => {
      const t0 = performance.now();
      const r = await p.evaluate(([qq, adv]) => window.ch60Step(qq, adv), [q, advance]);
      const bytes = Buffer.byteLength(r.payload, "utf8"), sha256 = hash(r.payload);
      let env = null;
      if (isCand) {
        env = { bytes: Buffer.byteLength(r.text, "utf8"), sha256: hash(r.text) };
        envMax = Math.max(envMax, env.bytes); envTotal += env.bytes;
        if (q === 16 && q16out) { fs.mkdirSync(path.dirname(path.resolve(q16out)), { recursive: true }); fs.writeFileSync(path.resolve(q16out), r.text, "utf8"); }
      } else if (q === 16 && q16out) { fs.mkdirSync(path.dirname(path.resolve(q16out)), { recursive: true }); fs.writeFileSync(path.resolve(q16out), r.payload, "utf8"); }
      if (dumpout && q === dumpq) { fs.mkdirSync(path.dirname(path.resolve(dumpout)), { recursive: true }); fs.writeFileSync(path.resolve(dumpout), r.payload, "utf8"); }
      payloadMax = Math.max(payloadMax, bytes); payloadTotal += bytes;
      trace.push({ q, bytes, sha256, rng: r.rng, off: r.off, change: r.change, elections: r.elections, en: r.en, obs: r.obs, state: r.state, env });
      perQuarter.push({ q, advance: !!advance, bytes, envBytes: env ? env.bytes : null, ms: +(r.stepMs || 0).toFixed(2) });
      stepsMs += r.stepMs || 0;
      if (advance) perQuarter[perQuarter.length - 1].wallMs = +(performance.now() - t0).toFixed(2);
    };
    await doStep(qStart, false);
    for (let q = qStart + 1; q <= qEnd; q++) {
      await doStep(q, true);
      if (q === 16 && brainout) {
        const doc = await p.evaluate(() => window.ch60ExportBrain());
        fs.mkdirSync(path.dirname(path.resolve(brainout)), { recursive: true });
        fs.writeFileSync(path.resolve(brainout), JSON.stringify(doc), "utf8");
        brainWritten = { sha256: hash(JSON.stringify(doc)), bytes: Buffer.byteLength(JSON.stringify(doc)), q: doc.state.q, seen: doc.state.seen.length, lessons: doc.state.lessons.length, penaltyKeys: Object.keys(doc.state.penalty).length };
      }
    }
    const summary = await p.evaluate(() => window.ch60Finish());
    if (summary.errors) throw Error("browser career errors: " + JSON.stringify(summary.errs));
    if (errors.length) throw Error("browser errors: " + JSON.stringify(errors));
    return { schema: "ch62-run/1", job, arm: isCand ? arm : null, version, mode, host: "chrome", runtime: process.version, v8: process.versions.v8, platform: process.platform, arch: process.arch,
      browser: browser.version(), browserPath: executablePath, resume, qStart, qEnd, openMs: start.openMs, loadMs: start.loadMs, brainRestored: start.brainRestored, brainWritten, trace, summary,
      timings: { totalMs: +(performance.now() - tAll).toFixed(1), stepsMs: +stepsMs.toFixed(1), perQuarter },
      sizes: { maxPayload: payloadMax, meanPayload: Math.round(payloadTotal / trace.length), maxEnvelope: envMax || null, meanEnvelope: envMax ? Math.round(envTotal / trace.length) : null },
      pass: true, at: new Date().toISOString() };
  } finally {
    await browser.close().catch(() => {});
    await server.close().catch(() => {});
  }
}

if (require.main === module) {
  const args = parseArgs(process.argv.slice(2));
  const job = JSON.parse(fs.readFileSync(path.resolve(args.job), "utf8"));
  const arm = args.arm || "ct", mode = args.mode || "candidate", host = args.host || "node";
  const resume = args.input && args.input !== "none" ? true : false;
  const dumpq = args.dumpq !== undefined ? Number(args.dumpq) : -1, dumpout = args.dumpout || null;
  const fn = host === "node"
    ? runNode(job, arm, mode, resume, args.input || null, args.q16out || null, args.brainout || null, args.brainin || null, dumpq, dumpout)
    : runChrome(job, arm, mode, resume, args.input || null, args.q16out || null, args.brainout || null, args.brainin || null, dumpq, dumpout);
  Promise.resolve(fn).then(r => {
    if (args.out) { fs.mkdirSync(path.dirname(path.resolve(args.out)), { recursive: true }); fs.writeFileSync(path.resolve(args.out), JSON.stringify(r) + "\n"); }
    console.log(JSON.stringify({ job: job.id || job.strategy, arm, mode, host, runtime: r.runtime, resume, q: r.qEnd, pass: r.pass, traceHash: hash(JSON.stringify(r.trace.map(canonicalTraceEntry))), summary: r.summary, timings: r.timings && { totalMs: r.timings.totalMs, stepsMs: r.timings.stepsMs }, brainWritten: r.brainWritten, brainRestored: r.brainRestored }));
  }).catch(e => { console.error(e && e.stack || String(e)); process.exitCode = 1; });
}
module.exports = { hash, parseArgs, canonicalTraceEntry, BRAIN_SCHEMA };
