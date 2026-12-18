"use strict";
// CH62 diagnostic: compare native Math results under Node 22 vs Node 26 to isolate host-math dependence.
const funcs = ["exp", "log", "log10", "sin", "cos", "sqrt", "tanh"];
let s = 0x12345678;
const next = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
const out = { runtime: process.version, v8: process.versions.v8, functions: {}, powDiffs: 0, sampleCount: 0 };
for (const fn of funcs) out.functions[fn] = { diffs: 0, first: [], hash: 2166136261 };
const hashNum = (h, v) => { const b = Buffer.alloc(8); b.writeDoubleLE(v); for (let i = 0; i < 8; i++) { h ^= b[i]; h = Math.imul(h, 16777619); } return h >>> 0; };
for (let i = 0; i < 5000; i++) {
  const x = next() * (i % 3 === 0 ? 1e8 : 1000);
  const y = next() * 12;
  for (const fn of funcs) {
    const v = fn === "log" || fn === "log10" || fn === "sqrt" || fn === "tanh" ? Math[fn](x + 1e-9) : Math[fn](x);
    out.functions[fn].hash = hashNum(out.functions[fn].hash, v);
  }
  const p = Math.pow(x + 1e-9, y);
  out.functions.pow = out.functions.pow || { diffs: 0, first: [], hash: 2166136261 };
  out.functions.pow.hash = hashNum(out.functions.pow.hash, p);
  out.sampleCount++;
}
console.log(JSON.stringify(out));
