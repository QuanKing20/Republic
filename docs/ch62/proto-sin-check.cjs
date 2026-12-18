"use strict";
// Verify prototype guarded double-double sine equals CH32/CT on a deterministic grid, and time it.
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const ROOT = path.resolve(__dirname, "../..");
const { loadCandidate } = require("./lib/harness.cjs");
const g = loadCandidate("opt");
vm.runInContext(fs.readFileSync(path.join(ROOT, "docs/ch62/runtime/proto-fast-sin.cjs"), "utf8"), g.ctx, { filename: "proto-fast-sin.cjs" });
const orig = g.ctx.CH62_PROTO_SIN_ORIG, fast = g.ctx.CH62_PROTO_SIN, mathSin = g.ctx.CH62_MATH.sin;
let s = 0x9e3779b9;
const next = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
const inputs = [];
for (let i = 0; i < 30000; i++) {
  const scale = [1, 10, 100, 560, 1000, 10000, 60000, 1e6, 1e8, 1e9][i % 10];
  inputs.push((next() * 2 - 1) * scale);
}
for (let i = 0; i < 3000; i++) inputs.push((next() * 2 - 1) * 0.0001);
inputs.push(0, -0, 0.0001, -0.0001, 123.456, 560.6208, 573.6106000000001, 65535.9, 65536.1, 1e6);
let diff = 0, fallback = 0, tested = 0, first = null;
const tOrig = performance.now();
const refs = inputs.map(x => orig(x));
const tRef = performance.now() - tOrig;
const tNew = performance.now();
const got = inputs.map(x => fast(x));
const tFast = performance.now() - tNew;
for (let i = 0; i < inputs.length; i++) {
  const r = refs[i], v = got[i];
  if (v === null) { fallback++; continue; }
  tested++;
  if (!Object.is(r, v)) { diff++; if (!first) first = { x: inputs[i], ref: r, got: v }; }
}
console.log(JSON.stringify({ inputs: inputs.length, tested, fallback, diff, first, origMs: +tRef.toFixed(2), protoMs: +tFast.toFixed(2), stats: fast.stats }));
if (diff) process.exitCode = 1;
