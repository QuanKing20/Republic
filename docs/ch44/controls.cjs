"use strict";
// CH44 candidate differential controls. QA only.
const assert = require("node:assert/strict");
const path = require("node:path"), fs = require("node:fs");
const root = path.join(__dirname, "..", "..");
const math = require("../../tools/qa/ch32/math.cjs");
const mathOpt = require("./math-opt.cjs");
const cache = require("../ch33/cache.cjs");
const cacheOpt = require("./cache-opt.cjs");
const wrapPower = require("./power-opt.cjs");
const { power } = require("../../tools/qa/ch23/rules.cjs");
const router = require("../ch38/router.cjs");
const routerOpt = require("./router-opt.cjs");
const crypto = require("node:crypto");

const out = { math: { compared: 0, failures: 0, cases: [] }, cache: {}, power: {}, router: {} };
function failMath(key, x, a, b) {
  out.math.failures++;
  out.math.cases.push({ key, x: String(x), base: String(a), opt: String(b) });
}
function checkMath(key, x) {
  let a, b, ea, eb;
  try { a = math[key](x); } catch (e) { ea = e.constructor.name + ":" + e.message; }
  try { b = mathOpt[key](x); } catch (e) { eb = e.constructor.name + ":" + e.message; }
  out.math.compared++;
  if (ea || eb) { if (ea !== eb) failMath(key, x, ea, eb); return; }
  if (!Object.is(a, b)) failMath(key, x, a, b);
}
const valid = [];
for (const key of Object.keys(math)) {
  valid.push([key, 0], [key, -0], [key, 1], [key, -1], [key, 0.5], [key, -0.5], [key, 2], [key, -2], [key, 0.999999999999], [key, 2 ** -28], [key, 2 ** -55], [key, 2 ** -60], [key, Math.PI / 4], [key, 10], [key, 100], [key, 700], [key, 709.9], [key, -745], [key, Infinity], [key, -Infinity], [key, Number.MIN_VALUE], [key, 2 ** -1022]);
  if (key === "log" || key === "log10" || key === "sqrt") valid.push([key, 1e-300], [key, 1e300]);
  if (key === "sqrt") valid.push([key, 2], [key, 3], [key, 1e-310]);
  if (key === "tanh") valid.push([key, 19.9], [key, -19.9], [key, 0.1]);
  for (const bad of [NaN, "1", undefined, null, 2n]) {
    let ea, eb;
    try { math[key](bad); } catch (e) { ea = e.constructor.name; }
    try { mathOpt[key](bad); } catch (e) { eb = e.constructor.name; }
    out.math.compared++;
    if (ea !== eb) failMath(key, bad, ea, eb);
  }
  let s = 123456789;
  for (let i = 0; i < 4000; i++) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const u = s / 4294967296;
    const x = key === "log" || key === "log10" || key === "sqrt" ? 10 ** (u * 600 - 300) : (u * 2 - 1) * Math.pow(10, (i % 8) - 3);
    valid.push([key, x]);
  }
}
// Out-of-range controls.
for (const x of [2 ** 60 + 1, -(2 ** 60) - 1, 1e300]) valid.push(["sin", x], ["cos", x]);
for (const [key, x] of valid) checkMath(key, x);
assert.equal(out.math.failures, 0, "math differential failures: " + JSON.stringify(out.math.cases.slice(0, 5)));

// Cache: same returned values as uncached for a trace of repeated/mixed inputs,
// plus bounded table and single-lookup semantics.
{
  const input = [];
  let s = 7;
  for (let i = 0; i < 30000; i++) {
    s = (Math.imul(s, 1103515245) + 12345) >>> 0;
    input.push(((s / 4294967296) * 2 - 1) * (i % 50 === 0 ? 0 : (i % 7) + 0.5));
  }
  const base = Object.assign({}, math);
  const a = Object.assign({}, math), b = Object.assign({}, math);
  const sa = cache(a, 4096), sb = cacheOpt(b, 4096);
  for (const x of input) {
    assert.ok(Object.is(a.sin(x), b.sin(x)), "cache sin mismatch");
    assert.ok(Object.is(a.exp(x / 10), b.exp(x / 10)), "cache exp mismatch");
    assert.ok(Object.is(a.sqrt(Math.abs(x)), b.sqrt(Math.abs(x))), "cache sqrt mismatch");
  }
  out.cache = { samples: input.length, baseCalls: sa.sin.calls, optCalls: sb.sin.calls, baseHits: sa.sin.hits, optHits: sb.sin.hits, baseEvicted: sa.sin.evicted, optEvicted: sb.sin.evicted, optPeak: sb.sin.peak, optFifoDeletes: sb.sin.fifoDeletes };
  assert.equal(sb.sin.peak <= 4096, true);
}

// Power cache: identical results to uncached CH23 power incl. -0 and throws.
{
  const wrapped = wrapPower(power, 64);
  const inputs = [];
  let s = 99;
  for (let i = 0; i < 5000; i++) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const x = (s / 4294967296) * 100 + 0.001;
    inputs.push([x, 1.25], [x, 0.35], [x, 3], [-x, 2], [-0, 3], [0, 3], [1, 5], [2, 6], [0.5, i % 5 + 1]);
  }
  for (const [x, y] of inputs) {
    const a = power(x, y), b = wrapped.fn(x, y);
    assert.ok(Object.is(a, b), "power mismatch " + x + "," + y + " " + a + " vs " + b);
  }
  for (const [x, y] of [[-1, 0.5], [NaN, 2], [0, -1], [Infinity, 2]]) {
    let ea, eb;
    try { power(x, y); } catch (e) { ea = e.message; }
    try { wrapped.fn(x, y); } catch (e) { eb = e.message; }
    assert.equal(ea, eb, "power error mismatch");
  }
  assert.ok(wrapped.stats.size <= 64 && wrapped.stats.peak <= 64, "power cache unbounded");
  out.power = { stats: wrapped.stats, controls: inputs.length };
}

// Router candidate: exact decision equality and exact envelope bytes on valid
// and adversarial payloads, including escaping edge cases and every CH38 code.
{
  const routeMeta = { ruleset: "portable", version: "ch32-experiment-1", seed: 520219 };
  const base = JSON.stringify({ app: "republic", v: 11, G: { a: 1 }, R: 2 });
  const payloads = [
    base,
    JSON.stringify({ app: "republic", v: 11, G: { txt: 'he said "hi" \\ slash' }, R: [1, 2] }),
    JSON.stringify({ app: "republic", v: 11, G: { u: "café ☃ 𝄞 \u2028\u2029" }, R: null }),
    JSON.stringify({ app: "republic", v: 11, G: { ctl: "\u0001\t\n" }, R: false }),
    JSON.stringify({ app: "republic", v: 11, G: {}, R: 0 }) + " ",
    JSON.stringify({ app: "republic", v: 11, G: {}, R: 0 }) + "\n",
    JSON.stringify({ app: "republic", v: 10, G: {}, R: 0 }),
    JSON.stringify({ app: "republic", v: 11, G: {}, R: 0, route: {} }),
    JSON.stringify({ app: "other", v: 11 }),
    "{not json", "", JSON.stringify([1, 2]), "null"
  ];
  let compared = 0;
  for (const p of payloads) {
    const a = router.save(p, routeMeta), b = routerOpt.save(p, routeMeta);
    assert.deepEqual(b, a, "router save decision differs for " + p.slice(0, 30));
    if (a.ok) { assert.equal(b.text, a.text, "router envelope bytes differ"); assert.equal(JSON.stringify(a), JSON.stringify(b)); }
    const c = router.save(p), d = routerOpt.save(p);
    assert.deepEqual(d, c);
    compared++;
  }
  for (const p of payloads) {
    for (const expected of [undefined, null, { ruleset: "legacy" }, { ruleset: "portable", version: "ch32-experiment-1", seed: 520219 }, { ruleset: "portable", seed: 1 }, { ruleset: "portable", version: "wrong" }, {}]) {
      const a = router.open(p, { expected }), b = routerOpt.open(p, { expected });
      assert.deepEqual(b, a, "router open decision differs");
      compared++;
    }
  }
  const validEnv = router.save(base, routeMeta).text;
  for (const expected of [{ ruleset: "portable", version: "ch32-experiment-1", seed: 520219 }, { ruleset: "legacy" }, { seed: 9 }, { ruleset: "portable", version: "x" }]) {
    assert.deepEqual(routerOpt.open(validEnv, { expected }), router.open(validEnv, { expected }));
    compared++;
  }
  // Invalid route metadata controls.
  for (const meta of [null, {}, { ruleset: "portable", version: "ch32-experiment-1" }, { ruleset: "portable", version: "ch32-experiment-1", seed: 0 }, { ruleset: "x", version: "ch32-experiment-1", seed: 1 }, { ruleset: "portable", version: "x", seed: 1 }, { ruleset: "portable", version: "ch32-experiment-1", seed: 1, extra: 1 }]) {
    assert.deepEqual(routerOpt.save(base, meta), router.save(base, meta));
    assert.deepEqual(routerOpt.createRoute(meta), router.createRoute(meta));
    compared++;
  }
  // Legacy and routed backend dispatcher equivalence.
  const calls = [];
  const mk = r => r.createRouter({ loadLegacy: p => { calls.push(["L", p.length]); return true; }, loadPortable: (p, m) => { calls.push(["P", p.length, m.seed]); return true; } });
  for (const [p, opt] of [[base, undefined], [validEnv, { ruleset: "portable", version: "ch32-experiment-1", seed: 520219 }], ["{bad", undefined], [validEnv, { expected: "x" }]]) {
    const ra = mk(router).open(p, opt ? { expected: opt } : undefined);
    const rb = mk(routerOpt).open(p, opt ? { expected: opt } : undefined);
    assert.deepEqual(rb, ra);
    compared++;
  }
  out.router = { compared, payloads: payloads.length, envelopeBytes: validEnv.length };
}
console.log(JSON.stringify(out, null, 1));
