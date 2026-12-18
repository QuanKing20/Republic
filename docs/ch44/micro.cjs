"use strict";
const S = 1n << 224n, scale = Number(S);
const view = new DataView(new ArrayBuffer(8));
const fixedA = x => BigInt(x * scale);
function fixedB(x) {
  view.setFloat64(0, x);
  const hi = view.getUint32(0), lo = view.getUint32(4);
  const exp = (hi >>> 20) & 0x7ff;
  if (!exp || exp === 0x7ff) return BigInt(x * scale);
  const mant = ((1n << 52n) | ((BigInt(hi & 0xfffff) << 32n) | BigInt(lo))) << BigInt(exp + 149);
  return (hi >>> 31) ? -mant : mant;
}
const outA = x => Number(x) / scale;
const xs = [];
for (let i = 0; i < 300000; i++) xs.push((Math.random() * 2 - 1) * Math.pow(10, (i % 8) - 3));
let bad = 0;
for (const x of xs) { const a = fixedA(x), b = fixedB(x); if (a !== b) bad++; }
console.log("mismatch", bad);
for (const [name, fn] of [["bigint-mul-conv", fixedA], ["bits", fixedB]]) {
  let t = performance.now(); let sum = 0n;
  for (let r = 0; r < 3; r++) for (const x of xs) sum += fn(x);
  console.log(name, ((performance.now() - t) / 3).toFixed(2), "ms", sum.toString().slice(0, 12));
}
for (const [name, fn] of [["out", outA]]) {
  let t = performance.now(); let sum = 0;
  for (let r = 0; r < 3; r++) for (const x of xs) sum += fn(fixedA(x));
  console.log(name, ((performance.now() - t) / 3).toFixed(2), "ms", sum);
}
// nearest division bench
const HALF_PI = 42348585195346540338387124098107435583764847522647170112325361827148n;
const nearest = x => (x + (x < 0n ? -HALF_PI / 2n : HALF_PI / 2n)) / HALF_PI;
let t = performance.now(); let s = 0n;
for (let r = 0; r < 3; r++) for (const x of xs) s += nearest(fixedA(x));
console.log("nearest", ((performance.now() - t) / 3).toFixed(2), "ms", s.toString().slice(0, 12));
