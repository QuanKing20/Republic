"use strict";
const math = require("../../tools/qa/ch32/math.cjs"), opt = require("./math-opt.cjs");
const router = require("../ch38/router.cjs"), ro = require("./router-opt.cjs");
const xs = [];
let s = 12345;
for (let i = 0; i < 200000; i++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; xs.push((s / 4294967296) * 6 - 3); }
for (const key of ["sin", "exp", "log", "tanh", "sqrt"]) {
  const inp = key === "log" || key === "sqrt" ? xs.map(x => Math.abs(x) + 1e-6) : xs.map(x => key === "exp" ? x / 2 : x);
  let t = performance.now(), a = 0; for (const x of inp) a += math[key](x); const tm = performance.now() - t;
  t = performance.now(); let b = 0; for (const x of inp) b += opt[key](x); const to = performance.now() - t;
  console.log(key, "base", tm.toFixed(1), "opt", to.toFixed(1), "equal", Object.is(a, b));
}
const payload = JSON.stringify({ app: "republic", v: 11, G: { x: 'a"b\\c'.repeat(200000) }, R: 1 });
const meta = { ruleset: "portable", version: "ch32-experiment-1", seed: 1 };
const env = JSON.stringify({ app: "republic-route", schema: "republic-route/1", route: meta, payload });
function time(name, fn, reps = 5) {
  const ts = [];
  let out;
  for (let i = 0; i < reps; i++) { const t = performance.now(); out = fn(); ts.push(performance.now() - t); }
  ts.sort((a, b) => a - b);
  console.log(name, "median", ts[reps >> 1].toFixed(2), "len", out && out.text ? out.text.length : (out && out.length || 0));
}
time("router base save", () => router.save(payload, meta));
time("router opt save", () => ro.save(payload, meta));
time("stringify env", () => JSON.stringify({ app: "republic-route", schema: "republic-route/1", route: meta, payload }));
const prefix = '{"app":"republic-route","schema":"republic-route/1","route":{"ruleset":"portable","version":"ch32-experiment-1","seed":1},"payload":"';
time("manual replace", () => ({ text: prefix + payload.replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"}' }));
time("split/join", () => ({ text: prefix + payload.split('"').join('\\"').split("\\").join("\\\\") + '"}' }));
time("replaceAll", () => ({ text: prefix + payload.replaceAll("\\", "\\\\").replaceAll('"', '\\"') + '"}' }));
const fast = prefix + payload.replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"}';
console.log("fast equal", fast === env);
