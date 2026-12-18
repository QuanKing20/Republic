"use strict";
// CH44 bounded profiling probe. QA only; no production edits.
// Runs one instrumented P pass on an existing career, Node only, verifies the
// CH32 gold trace, then microbenches the CH38 envelope router on a real Q16 save.
const fs = require("node:fs"), path = require("node:path"), os = require("node:os");
const { hash, root } = require("../../tools/qa/ch20-lib.cjs");
const ch23 = require("../../tools/qa/ch23/adapter.cjs");
const ch32 = require("../../tools/qa/ch32/adapter.cjs");
const router = require("../ch38/router.cjs");
const harness = require("../../tests/harness");
const refCh32 = require("../ch32/careers.json");
const { performance } = require("node:perf_hooks");

const FUNCS = ["exp", "log", "log10", "sin", "cos", "sqrt", "tanh"];
const jobs = [
  { id: "PA", st: "PA", pt: "D", strategy: "cautious", sd: 520219, q: 32, gold: 0 },
  { id: "AZ", st: "AZ", pt: "R", strategy: "chaos", sd: 660239, q: 32, gold: 1 }
];

const originalHarnessLoad = harness.load;
let activeMode = "legacy", activeSeed = 1;

function makeMetrics() {
  const math = {};
  for (const key of FUNCS) math[key] = { calls: 0, hits: 0, misses: 0, evicted: 0, clears: 0, ms: 0, hitMs: 0, missMs: 0 };
  return {
    math,
    power: { calls: 0, ms: 0 },
    choice: { calls: 0, ms: 0, press: 0, shift: 0 },
    routerSave: { calls: 0, ms: 0 },
    serialize: { calls: 0, ms: 0 },
    step: { calls: 0, ms: 0 }
  };
}

// Same semantics as docs/ch33/cache.cjs, with timing and counters added.
function installProfiledCache(math, limit, metrics) {
  for (const key of FUNCS) {
    const f = math[key], table = new Map(), m = metrics.math[key];
    math[key] = x => {
      m.calls++;
      if (!limit || x === 0) {
        m.misses++;
        const t = performance.now();
        const y = f(x);
        m.missMs += performance.now() - t;
        return y;
      }
      if (table.has(x)) {
        m.hits++;
        const t = performance.now();
        const y = table.get(x);
        m.hitMs += performance.now() - t;
        return y;
      }
      m.misses++;
      const t = performance.now();
      const y = f(x);
      m.missMs += performance.now() - t;
      if (table.size === limit) {
        m.evicted += table.size;
        m.clears++;
        table.clear();
      }
      table.set(x, y);
      return y;
    };
  }
}

harness.load = function ch44ProfileLoad() {
  if (activeMode === "legacy") return originalHarnessLoad();
  return ch23.create("portable", activeSeed, () => {
    let g;
    const originalLoadVM = ch32.loadVM;
    const saved = [];
    ch32.loadVM = fn => {
      g = originalLoadVM(fn);
      return g;
    };
    try {
      g = ch32.loadVM(() => originalHarnessLoad());
      return g;
    } finally { ch32.loadVM = originalLoadVM; }
  });
};
const { Bot } = require("../../tools/qa/play/bot");
const { STRATEGIES } = require("../../tools/qa/play/strategies");

function goldFp(row, q) {
  const r = row.direct[q].node;
  return [q, r.utf8, r.sha256, ...r.rng, r.off, r.change, r.elections];
}

function runProfile(job) {
  activeMode = "portable";
  activeSeed = job.sd;
  const s = STRATEGIES[job.strategy];
  const metrics = makeMetrics();
  const bot = new Bot({ st: job.st, pt: job.pt, sd: job.sd, start: s.start, se: s.se || "comp" });
  const check = () => { if (bot.dead || bot.crashed || bot.errors.length) throw Error(JSON.stringify(bot.errors.map(e => e.actual))); };
  check();
  const g = bot.g;
  const math = g.ctx.Math;
  const baseFns = {};
  for (const key of FUNCS) baseFns[key] = math[key];
  installProfiledCache(math, 4096, metrics);

  const power = g.ctx.labPower;
  g.ctx.labPower = function measuredPower(x, y) {
    metrics.power.calls++;
    const t = performance.now();
    try { return power(x, y); } finally { metrics.power.ms += performance.now() - t; }
  };
  const choices = g.ctx.labChoices;
  if (choices) {
    const wrapped = {};
    for (const method of ["press", "shift"]) {
      const fn = choices[method];
      wrapped[method] = function measuredChoice(...args) {
        metrics.choice.calls++;
        if (method === "press") metrics.choice.press++; else metrics.choice.shift++;
        const t = performance.now();
        try { return fn.apply(choices, args); } finally { metrics.choice.ms += performance.now() - t; }
      };
    }
    g.ctx.labChoices = wrapped;
  }

  const meta = { ruleset: "portable", version: "ch32-experiment-1", seed: job.sd };
  const row = refCh32.rows[job.gold];
  const trace = [], samples = [];
  let q16Payload = null, q16Env = null;
  let previous = bot.state().off;
  for (let q = 0; q <= job.q; q++) {
    let stepMs = 0;
    if (q > 0) {
      const t = performance.now();
      s.quarter(bot, q - 1); bot.tick(); check();
      stepMs = performance.now() - t;
      metrics.step.calls++;
      metrics.step.ms += stepMs;
    }
    if (bot.q !== q) throw Error("quarter mismatch " + bot.q + " vs " + q);
    const saveT = performance.now();
    const payload = g.run("saveText()");
    const routeT = performance.now();
    const saved = router.save(payload, meta);
    if (!saved.ok) throw Error("portable save rejected: " + saved.code);
    metrics.routerSave.calls++;
    metrics.routerSave.ms += performance.now() - routeT;
    metrics.serialize.calls++;
    metrics.serialize.ms += performance.now() - saveT;
    const text = saved.text;
    if (q === 16) { q16Payload = payload; q16Env = text; }
    const rng = g.run("[R,G.sx.r]");
    if (!rng.every(Number.isFinite)) throw Error("missing stream");
    const off = bot.state().off;
    const change = previous !== off ? { from: previous, to: off } : null;
    previous = off;
    const bytes = Buffer.from(payload, "utf8");
    const fp = [q, bytes.length, hash(bytes), ...rng, off, change, bot.m.elections.filter(e => e.q === q)];
    const gp = goldFp(row, q);
    if (JSON.stringify(fp) !== JSON.stringify(gp)) throw Error("gold mismatch " + job.id + " q=" + q + "\n" + JSON.stringify(fp) + "\n" + JSON.stringify(gp));
    trace.push(fp);
    if (q > 0) samples.push([+stepMs.toFixed(3), +(metrics.routerSave.ms).toFixed(3)]);
  }
  return { job, metrics, trace, samples, q16Payload, q16Env };
}

function median(xs) {
  const a = xs.slice().sort((x, y) => x - y), n = a.length;
  return n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2;
}
function bench(fn, reps) {
  const out = [];
  for (let i = 0; i < reps; i++) {
    const t = performance.now();
    fn();
    out.push(performance.now() - t);
  }
  return { median: median(out), min: Math.min(...out), max: Math.max(...out), reps };
}

const out = { runtime: process.version, v8: process.versions.v8, platform: process.platform, arch: process.arch, at: new Date().toISOString(), jobs: [] };
for (const job of jobs) {
  const r = runProfile(job);
  const meta = { ruleset: "portable", version: "ch32-experiment-1", seed: job.sd };
  const payload = r.q16Payload, env = r.q16Env;
  const envelope = { app: "republic-route", schema: "republic-route/1", route: meta, payload };
  const micro = {
    payloadBytes: Buffer.byteLength(payload),
    envelopeBytes: Buffer.byteLength(env),
    routerOpen: bench(() => { const d = router.open(env, { expected: meta }); if (!d.ok) throw Error(d.code); }, 7),
    routerSave: bench(() => { const d = router.save(payload, meta); if (!d.ok) throw Error(d.code); }, 7),
    parsePayload: bench(() => JSON.parse(payload), 7),
    parseEnvelopeOuter: bench(() => JSON.parse(env), 7),
    stringifyEnvelope: bench(() => JSON.stringify(envelope), 7)
  };
  const m = r.metrics, steps = r.samples.map(x => x[0]);
  const sumStep = steps.reduce((a, b) => a + b, 0);
  const sumPower = m.power.ms, sumChoice = m.choice.ms;
  let sumMath = 0, sumHit = 0, sumMiss = 0;
  for (const k of FUNCS) { sumMath += m.math[k].ms; sumHit += m.math[k].hitMs; sumMiss += m.math[k].missMs; }
  out.jobs.push({
    job: job.id, st: job.st, pt: job.pt, strategy: job.strategy, seed: job.sd, qmax: job.q,
    traceHash: hash(JSON.stringify(r.trace)),
    step: { totalMs: +sumStep.toFixed(1), medianMs: +median(steps).toFixed(3) },
    attribution: {
      powerMs: +sumPower.toFixed(1), powerCalls: m.power.calls,
      mathByFn: m.math,
      mathTotalMs: +sumMath.toFixed(1), mathHitMs: +sumHit.toFixed(1), mathMissMs: +sumMiss.toFixed(1),
      choiceMs: +sumChoice.toFixed(1), choiceCalls: m.choice.calls, press: m.choice.press, shift: m.choice.shift,
      routerSaveMs: +m.routerSave.ms.toFixed(1),
      serializeTotalMs: +m.serialize.ms.toFixed(1),
      remainderMs: +(sumStep - sumPower - sumMath - sumChoice).toFixed(1),
      note: "Instrumented P pass; per-call timing overhead included in math/power/choice. Remainder = step - instrumented components, so remainder is negative only if overlap/overhead accounting fails."
    },
    micro
  });
}
console.log(JSON.stringify(out, null, 1));
