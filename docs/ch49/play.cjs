"use strict";
// CH49 QA single-career player. Runs the real game through the natural scripted Bot in Node or Chromium.
// Modes: baseline (unrouted legacy), legacy (routed legacy passthrough exact), candidate (explicit opt-in C).
// Emits every-quarter payload bytes/SHA, RNG streams, office/election/observer summary, route envelope bytes/SHA.
// No production activation; does not edit tests.
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const { pathToFileURL } = require("node:url");
const ROOT = path.resolve(__dirname, "../..");
const ROUTE = Object.freeze({ ruleset: "portable", version: "ch49-deterministic-candidate-1" });
const hash = x => crypto.createHash("sha256").update(x).digest("hex");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith("--")) throw Error("unexpected argument " + a);
    const k = a.slice(2), v = argv[i + 1];
    if (v === undefined || v.startsWith("--")) { out[k] = true; }
    else { out[k] = v; i++; }
  }
  return out;
}

function gameStateExpr() {
  return `(()=>{const c=["SH","SS","USH","USS"].filter(ch=>members(ch).some(m=>m.P)).length;
    return {q:G.n.q,held:c+(G.gov&&G.gov.P?1:0)+(G.prs&&G.prs.P?1:0),age:plAge(),cash:Math.round(G.cash||0),
      off:G.off,run:G.run,en:G.en?{yr:G.en.yr,k:G.en.k}:null,obs:G.obs?Object.keys(G.obs).length:0};})()`;
}

function nodeSummary(bot) {
  const ev = bot.m.elections || [];
  const won = ev.filter(e => e.won), lost = ev.filter(e => !e.won);
  const state = bot.g.run(gameStateExpr());
  const first = {};
  for (const o of (bot.m.office || [])) if (!(o.name in first)) first[o.name] = o.q;
  const funnel = bot.m.funnel || {};
  return { ...state, elections: ev.length, won: won.length, lost: lost.length,
    wonOffices: won.map(e => e.office), lostOffices: lost.map(e => e.office), first,
    bills: { ...bot.m.bills }, funnelKeys: Object.keys(funnel).length,
    errors: bot.errors.length, errs: bot.errors.slice(0, 3).map(e => e.actual) };
}

function summaryExpr() {
  return `(()=>{const ev=(__ch49Bot.m.elections||[]),won=ev.filter(e=>e.won),lost=ev.filter(e=>!e.won);
    const first={};for(const o of (__ch49Bot.m.office||[]))if(!(o.name in first))first[o.name]=o.q;
    return {q:G.n.q,held:__ch49State().held,age:__ch49State().age,cash:__ch49State().cash,off:__ch49State().off,
      run:__ch49State().run,en:__ch49State().en,obs:__ch49State().obs,elections:ev.length,won:won.length,lost:lost.length,
      wonOffices:won.map(e=>e.office),lostOffices:lost.map(e=>e.office),first,bills:{...__ch49Bot.m.bills},
      funnelKeys:Object.keys(__ch49Bot.m.funnel||{}).length,errors:__ch49Bot.errors.length,
      errs:__ch49Bot.errors.slice(0,3).map(e=>e.actual)};})()`;
}

async function runNode(job, mode, resume, inputPath, q16out, dumpq, dumpout) {
  const harness = require(path.join(ROOT, "tests/harness.js"));
  const originalLoad = harness.load;
  if (mode !== "baseline") {
    harness.load = function ch49Load(skip) {
      const g = originalLoad(skip);
      if (mode === "candidate") g.run("RepublicRouting.enable(__qaData)", { ...ROUTE, seed: job.sd });
      return g;
    };
  }
  const { Bot } = require(path.join(ROOT, "tools/qa/play/bot.js"));
  const { STRATEGIES } = require(path.join(ROOT, "tools/qa/play/strategies.js"));
  const s = STRATEGIES[job.strategy];
  if (!s) throw Error("unknown strategy " + job.strategy);
  if (s.controlled || s.setup) throw Error("unexpected non-natural strategy " + job.strategy);
  const tAll = performance.now();
  const bot = new Bot({ st: job.st, pt: job.pt, sd: job.sd, start: s.start, se: s.se || "comp", ...(s.age ? { age: s.age } : {}) }, { label: `${job.strategy}/${job.st}/${job.pt}/${job.sd}`, controlled: false });
  if (bot.crashed || bot.errors.length) throw Error("newGame failed: " + JSON.stringify(bot.errors.map(e => e.actual)));
  if (mode === "candidate") {
    const cur = bot.g.run("RepublicRouting.current()");
    if (cur.ruleset !== "candidate" || cur.version !== ROUTE.version || cur.seed !== job.sd) throw Error("candidate not active: " + JSON.stringify(cur));
  } else if (mode === "legacy") {
    const cur = bot.g.run("RepublicRouting.current()");
    if (cur.ruleset !== "legacy") throw Error("legacy default changed: " + JSON.stringify(cur));
  }
  const qStart = resume ? 16 : 0, qEnd = resume ? Math.min(19, job.q) : job.q;
  let openMs = null, loadMs = null;
  if (resume) {
    const raw = fs.readFileSync(path.resolve(inputPath), "utf8");
    const t0 = performance.now();
    let payload = raw;
    if (mode !== "baseline") {
      const expected = mode === "candidate" ? { ...ROUTE, seed: job.sd } : { ruleset: "legacy" };
      const d = bot.g.run("RepublicRouting.open(__qaData.text,{expected:__qaData.expected})", { text: raw, expected });
      if (!d.ok) throw Error("route open rejected " + d.code + ": " + d.message);
      if (mode === "candidate") {
        if (d.route !== "candidate" || d.seed !== job.sd || d.version !== ROUTE.version || d.ruleset !== ROUTE.ruleset || d.schema !== "republic-route/1") throw Error("bad candidate route decision");
      } else {
        if (d.route !== "legacy" || d.payload !== raw) throw Error("legacy route altered default save");
      }
      payload = d.payload;
      if (d.route === "candidate") {
        const en = bot.g.run("RepublicRouting.enable(__qaData)", d.metadata);
        if (en.ruleset !== "candidate" || en.seed !== job.sd) throw Error("resume enable failed");
      }
    }
    openMs = performance.now() - t0;
    const tl = performance.now();
    if (!bot.g.run("loadText(__qaData)", payload)) throw Error("loadText refused resume payload");
    loadMs = performance.now() - tl;
  }
  const trace = [], perQuarter = [];
  let prevOff = bot.state().off;
  let maxPayload = 0, maxEnv = 0, payloadTotal = 0, envTotal = 0;
  let stepsMs = 0, serializeMs = 0, routeMs = 0;
  const snap = (q, advance) => {
    const qActual = bot.g.run("G.n.q");
    if (qActual !== q) throw Error(`quarter mismatch at ${q}: actual ${qActual}`);
    const payload = bot.g.run("saveText()");
    const bytes = Buffer.byteLength(payload, "utf8");
    const payloadSha = hash(payload);
    let text = payload, env = null;
    const ts = performance.now();
    if (mode === "legacy") {
      const saved = bot.g.run("RepublicRouting.save(__qaData)", payload);
      if (!saved.ok || saved.route !== "legacy" || saved.text !== payload || saved.payload !== payload) throw Error("legacy route altered default save");
    } else if (mode === "candidate") {
      const saved = bot.g.run("RepublicRouting.save(__qaData.payload,{ruleset:__qaData.ruleset,version:__qaData.version,seed:__qaData.seed})", { payload, ...ROUTE, seed: job.sd });
      if (!saved.ok || saved.route !== "candidate" || saved.payload !== payload) throw Error("candidate route save failed: " + (saved && saved.code));
      const dec = bot.g.run("RepublicRouting.open(__qaData.text,{expected:{ruleset:__qaData.ruleset,version:__qaData.version,seed:__qaData.seed}})", { text: saved.text, ...ROUTE, seed: job.sd });
      if (!dec.ok || dec.route !== "candidate" || dec.payload !== payload || dec.seed !== job.sd || dec.version !== ROUTE.version) throw Error("candidate envelope round trip failed: " + (dec && dec.code));
      text = saved.text; env = { bytes: Buffer.byteLength(text, "utf8"), sha256: hash(text) };
      maxEnv = Math.max(maxEnv, env.bytes); envTotal += env.bytes;
    }
    const routeSave = performance.now() - ts;
    serializeMs += routeSave; routeMs += routeSave; // serialize includes route in candidate; record separately below
    maxPayload = Math.max(maxPayload, bytes); payloadTotal += bytes;
    if (q === 16 && q16out) { fs.mkdirSync(path.dirname(path.resolve(q16out)), { recursive: true }); fs.writeFileSync(path.resolve(q16out), text, "utf8"); }
    if (dumpout && q === dumpq) { fs.mkdirSync(path.dirname(path.resolve(dumpout)), { recursive: true }); fs.writeFileSync(path.resolve(dumpout), payload, "utf8"); }
    const rng = bot.g.run("[R,G.sx.r]");
    if (!rng.every(Number.isFinite)) throw Error("non-finite RNG at q=" + q);
    const state = bot.g.run(gameStateExpr());
    const off = state.off;
    const change = prevOff !== off ? { from: prevOff, to: off } : null;
    prevOff = off;
    const elections = (bot.m.elections || []).filter(e => e.q === q).map(e => ({ office: e.office, yr: e.yr, won: !!e.won }));
    trace.push({ q, bytes, sha256: payloadSha, rng, off, change, elections, en: state.en, obs: state.obs, state });
    perQuarter.push({ q, advance: !!advance, bytes, envBytes: env ? env.bytes : null, ms: +(performance.now() - ts).toFixed(2) });
  };
  snap(qStart, false);
  for (let q = qStart + 1; q <= qEnd; q++) {
    if (q === 17 && process.env.CH49_RESET_QA === "1") bot.__brain = null;
    const t0 = performance.now();
    try { s.quarter(bot, q - 1); } catch (e) { bot.exception("strategy " + job.strategy, e); }
    bot.tick();
    stepsMs += performance.now() - t0;
    if (bot.crashed) throw Error("bot crashed at q=" + q + ": " + JSON.stringify(bot.errors.map(e => e.actual)));
    if (bot.errors.length) throw Error("bot error at q=" + q + ": " + JSON.stringify(bot.errors.map(e => e.actual)));
    snap(q, true);
  }
  const summary = nodeSummary(bot);
  if (summary.errors) throw Error("career errors: " + JSON.stringify(summary.errs));
  return { job, mode, host: "node", root: ROOT, runtime: process.version, v8: process.versions.v8, platform: process.platform, arch: process.arch,
    resume, qStart, qEnd, openMs, loadMs, trace, summary,
    timings: { totalMs: +(performance.now() - tAll).toFixed(1), stepsMs: +stepsMs.toFixed(1), serializeRouteMs: +routeMs.toFixed(1), perQuarter },
    sizes: { maxPayload, meanPayload: Math.round(payloadTotal / trace.length), maxEnvelope: maxEnv || null, meanEnvelope: maxEnv ? Math.round(envTotal / trace.length) : null },
    pass: true, at: new Date().toISOString() };
}

function browserPlayer() {
  function gstate() {
    const g = window.__ch49Bot.g;
    const r = g.run("(()=>{const c=[\"SH\",\"SS\",\"USH\",\"USS\"].filter(ch=>members(ch).some(m=>m.P)).length;return {held:c+(G.gov&&G.gov.P?1:0)+(G.prs&&G.prs.P?1:0),age:plAge(),cash:Math.round(G.cash||0),off:G.off,run:G.run,en:G.en?{yr:G.en.yr,k:G.en.k}:null,obs:G.obs?Object.keys(G.obs).length:0};})()");
    return r;
  }
  window.ch49Start = function (job, mode, route, inputText) {
    window.__ch49Job = job; window.__ch49Mode = mode; window.__ch49Route = route;
    const s = STRATEGIES[job.strategy];
    if (!s || s.controlled || s.setup) throw Error("unexpected strategy");
    const bot = new Bot({ st: job.st, pt: job.pt, sd: job.sd, start: s.start, se: s.se || "comp", ...(s.age ? { age: s.age } : {}) }, { label: `${job.strategy}/${job.st}/${job.pt}/${job.sd}`, controlled: false });
    window.__ch49Bot = bot; window.__ch49S = s;
    if (bot.crashed || bot.errors.length) throw Error("newGame failed " + JSON.stringify(bot.errors.map(e => e.actual)));
    if (mode === "candidate") {
      const cur = bot.g.run("RepublicRouting.current()");
      if (cur.ruleset !== "candidate" || cur.version !== route.version || cur.seed !== job.sd) throw Error("candidate not active");
    }
    let openMs = null, loadMs = null;
    if (inputText !== null && inputText !== undefined) {
      const t0 = performance.now();
      let payload = inputText;
      if (mode !== "baseline") {
        const expected = mode === "candidate" ? { ...route, seed: job.sd } : { ruleset: "legacy" };
        const d = bot.g.run("RepublicRouting.open(__qaData.text,{expected:__qaData.expected})", { text: inputText, expected });
        if (!d.ok) throw Error("route open rejected " + d.code + ": " + d.message);
        if (mode === "candidate") {
          if (d.route !== "candidate" || d.seed !== job.sd || d.version !== route.version || d.ruleset !== route.ruleset || d.schema !== "republic-route/1") throw Error("bad candidate route decision");
        } else if (d.route !== "legacy" || d.payload !== inputText) throw Error("legacy route altered default save");
        payload = d.payload;
        if (d.route === "candidate") bot.g.run("RepublicRouting.enable(__qaData)", d.metadata);
      }
      openMs = performance.now() - t0;
      const tl = performance.now();
      if (!bot.g.run("loadText(__qaData)", payload)) throw Error("loadText refused resume payload");
      loadMs = performance.now() - tl;
    }
    window.__ch49PrevOff = bot.state().off;
    return { openMs, loadMs };
  };
  window.ch49Step = function (q, advance, q16Write) {
    const bot = window.__ch49Bot, s = window.__ch49S, job = window.__ch49Job, mode = window.__ch49Mode;
    let stepMs = 0;
    if (advance) {
      if (q === 17 && window.__ch49ResetQA) bot.__brain = null;
      const t0 = performance.now();
      try { s.quarter(bot, q - 1); } catch (e) { bot.exception("strategy " + job.strategy, e); }
      bot.tick();
      stepMs = performance.now() - t0;
      if (bot.crashed || bot.errors.length) throw Error("bot failed at q=" + q + ": " + JSON.stringify(bot.errors.map(e => e.actual)));
    }
    const qActual = bot.g.run("G.n.q");
    if (qActual !== q) throw Error("quarter mismatch " + qActual + " vs " + q);
    const payload = bot.g.run("saveText()");
    let text = payload, envBytes = null;
    if (mode === "legacy") {
      const saved = bot.g.run("RepublicRouting.save(__qaData)", payload);
      if (!saved.ok || saved.route !== "legacy" || saved.text !== payload || saved.payload !== payload) throw Error("legacy route altered default save");
    } else if (mode === "candidate") {
      const saved = bot.g.run("RepublicRouting.save(__qaData.payload,{ruleset:__qaData.ruleset,version:__qaData.version,seed:__qaData.seed})", { payload, ruleset: window.__ch49Route.ruleset, version: window.__ch49Route.version, seed: job.sd });
      if (!saved.ok || saved.route !== "candidate" || saved.payload !== payload) throw Error("candidate route save failed " + (saved && saved.code));
      text = saved.text; envBytes = text.length;
    }
    const rng = bot.g.run("[R,G.sx.r]");
    const st = gstate();
    const off = st.off;
    const change = window.__ch49PrevOff !== off ? { from: window.__ch49PrevOff, to: off } : null;
    window.__ch49PrevOff = off;
    const elections = (bot.m.elections || []).filter(e => e.q === q).map(e => ({ office: e.office, yr: e.yr, won: !!e.won }));
    return { q, payload, text, envBytes, rng, off, change, elections, en: st.en, obs: st.obs, state: st, stepMs };
  };
  window.ch49Finish = function () {
    const bot = window.__ch49Bot;
    const st = gstate();
    const ev = bot.m.elections || [], won = ev.filter(e => e.won), lost = ev.filter(e => !e.won);
    const first = {}; for (const o of (bot.m.office || [])) if (!(o.name in first)) first[o.name] = o.q;
    return { ...st, q: bot.g.run("G.n.q"), elections: ev.length, won: won.length, lost: lost.length,
      wonOffices: won.map(e => e.office), lostOffices: lost.map(e => e.office), first,
      bills: { ...bot.m.bills }, funnelKeys: Object.keys(bot.m.funnel || {}).length,
      errors: bot.errors.length, errs: bot.errors.slice(0, 3).map(e => e.actual) };
  };
}

const wrap = file => "((module)=>{" + read(file) + "\n;return module.exports})({exports:{}})";
function bundle() {
  const engine = read("tools/qa/diag/engine.js");
  const i0 = engine.indexOf("class Collector {"), i1 = engine.indexOf("\n}", i0) + 2;
  if (i0 < 0 || i1 < 2) throw Error("Collector source not found");
  const collector = engine.slice(i0, i1);
  return `(()=>{
 const modules=Object.create(null);
 const require=id=>{if(!modules[id])throw Error("unexpected QA dependency "+id);return modules[id]};
 modules["../../../tests/harness.js"]={load:()=>{const g={run(code,data){
  if(arguments.length===1)return window.eval(code);
  if(Object.hasOwn(window,"__qaData"))throw Error("nested data");
  window.__qaData=JSON.parse(JSON.stringify(data));
  try{return window.eval(code)}finally{delete window.__qaData}
 }}; if(window.__ch49Mode==="candidate"){const j=window.__ch49Job; g.run("RepublicRouting.enable(__qaData)",{ruleset:"portable",version:"ch49-deterministic-candidate-1",seed:j.sd});} return g;}};
 modules["../diag"]={Collector:${collector}};
 modules["../lab/funnel"]=${wrap("tools/qa/lab/funnel.js")};
 modules["../lab/intel"]=${wrap("tools/qa/lab/intel.js")};
 const {Bot}=${wrap("tools/qa/play/bot.js")};
 const {STRATEGIES}=${wrap("tools/qa/play/strategies.js")};
 window.ch49BotClass=Bot; window.ch49Strategies=STRATEGIES;
 (${browserPlayer.toString()})();
})();`;
}

async function runChrome(job, mode, resume, inputPath, q16out, dumpq, dumpout) {
  const { chromium } = require("playwright");
  const browser = await chromium.launch({ executablePath: process.env.CHROME || chromium.executablePath(), args: ["--disable-gpu"] });
  const ctx = await browser.newContext({ offline: true, serviceWorkers: "block", viewport: { width: 1440, height: 900 } });
  const errors = [];
  const tAll = performance.now();
  try {
    const p = await ctx.newPage();
    p.on("pageerror", e => errors.push(e.message));
    p.on("request", r => { if (/^https?:/.test(r.url())) errors.push("external request " + r.url()); });
    await p.addInitScript({ content: `window.__ch49Boot=1; if (typeof window.process === "undefined") window.process = { env: {} };` });
    await p.goto(pathToFileURL(path.join(ROOT, "index.html")).href);
    await p.addScriptTag({ content: bundle() });
    const raw = resume ? fs.readFileSync(path.resolve(inputPath), "utf8") : null;
    const start = await p.evaluate(([j, m, route, inp]) => { window.ch49Start(j, m, route, inp); return {ok:true}; }, [job, mode, ROUTE, raw]);
    if (!start.ok) throw Error("browser start failed");
    const qStart = resume ? 16 : 0, qEnd = resume ? Math.min(19, job.q) : job.q;
    const trace = [], perQuarter = [];
    let payloadMax = 0, payloadTotal = 0, envMax = 0, envTotal = 0, stepsMs = 0;
    const doStep = async (q, advance) => {
      const r = await p.evaluate(([qq, adv]) => window.ch49Step(qq, adv), [q, advance]);
      const payloadBytes = Buffer.byteLength(r.payload, "utf8"), payloadSha = hash(r.payload);
      const envBytes = r.text !== r.payload ? Buffer.byteLength(r.text, "utf8") : null;
      const envSha = envBytes !== null ? hash(r.text) : null;
      if (envBytes !== null) { envMax = Math.max(envMax, envBytes); envTotal += envBytes; }
      payloadMax = Math.max(payloadMax, payloadBytes); payloadTotal += payloadBytes;
      if (q === 16 && q16out) { fs.mkdirSync(path.dirname(path.resolve(q16out)), { recursive: true }); fs.writeFileSync(path.resolve(q16out), r.text, "utf8"); }
      if (dumpout && q === dumpq) { fs.mkdirSync(path.dirname(path.resolve(dumpout)), { recursive: true }); fs.writeFileSync(path.resolve(dumpout), r.payload, "utf8"); }
      trace.push({ q, bytes: payloadBytes, sha256: payloadSha, rng: r.rng, off: r.off, change: r.change, elections: r.elections, en: r.en, obs: r.obs, state: r.state, env: envBytes !== null ? { bytes: envBytes, sha256: envSha } : null });
      perQuarter.push({ q, advance: !!advance, bytes: payloadBytes, envBytes, ms: +(r.stepMs || 0).toFixed(1) });
      stepsMs += r.stepMs || 0;
    };
    await doStep(qStart, false);
    for (let q = qStart + 1; q <= qEnd; q++) await doStep(q, true);
    const summary = await p.evaluate(() => window.ch49Finish());
    if (summary.errors) throw Error("browser career errors: " + JSON.stringify(summary.errs));
    if (errors.length) throw Error("browser errors: " + JSON.stringify(errors));
    const cur = mode === "baseline" ? null : await p.evaluate(() => ({ mode: window.__ch49Mode, route: window.RepublicRouting.current() }));
    return { job, mode, host: "chrome", root: ROOT, runtime: process.version, v8: process.versions.v8, platform: process.platform, arch: process.arch,
      browser: browser.version(), browserPath: process.env.CHROME || chromium.executablePath(),
      resume, qStart, qEnd, openMs: null, loadMs: null, trace, summary,
      timings: { totalMs: +(performance.now() - tAll).toFixed(1), stepsMs: +stepsMs.toFixed(1), perQuarter },
      sizes: { maxPayload: payloadMax, meanPayload: Math.round(payloadTotal / trace.length), maxEnvelope: envMax || null, meanEnvelope: envMax ? Math.round(envTotal / trace.length) : null },
      pass: true, at: new Date().toISOString() };
  } finally {
    await browser.close().catch(() => {});
  }
}

if (require.main === module) {
  const args = parseArgs(process.argv.slice(2));
  const job = JSON.parse(fs.readFileSync(path.resolve(args.job), "utf8"));
  const mode = args.mode || "legacy", host = args.host || "node";
  const resume = args.input === "none" ? false : !!args.input;
  const inputPath = resume ? args.input : null;
  const q16out = args.q16out || null;
  const dumpq = args.dumpq !== undefined ? Number(args.dumpq) : -1;
  const dumpout = args.dumpout || null;
  const out = args.out || null;
  const fn = host === "node" ? runNode(job, mode, resume, inputPath, q16out, dumpq, dumpout) : runChrome(job, mode, resume, inputPath, q16out, dumpq, dumpout);
  Promise.resolve(fn).then(r => {
    if (out) { fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true }); fs.writeFileSync(path.resolve(out), JSON.stringify(r, null, 1) + "\n"); }
    console.log(JSON.stringify({ job: job.id || job.strategy, mode, host, resume, q: r.qEnd, pass: r.pass, traceHash: hash(JSON.stringify(r.trace)), summary: r.summary }));
  }).catch(e => { console.error(e && e.stack || String(e)); process.exit(1); });
}
module.exports = { ROUTE, hash, parseArgs };
