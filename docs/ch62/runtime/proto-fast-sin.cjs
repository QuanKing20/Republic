// CH62-R1 prototype: guarded double-double sine fast path (pure IEEE double arithmetic).
// Exact CT reference remains CH32 224-bit trig; uncertain or out-of-range inputs fall back to CH32.
// No native Math.sin/Math.pow or approximation tolerance is used.
var CH62_PROTO_SIN = (function () {
  const SPLIT = 134217729; // 2^27 + 1
  const HI = 1.5707963267948966; // nearest double to pi/2
  const LO = 6.123233995736766e-17; // pi/2 - HI, next double-double term
  const GUARD = 2 ** -64; // |x|<=2^32 reduction/series error bound < 2^-73, leaving >9 bits margin
  const RANGE = 2 ** 32;
  const dv = new DataView(new ArrayBuffer(8));
  const stats = { calls: 0, fast: 0, zero: 0, outOfRange: 0, small: 0, guardFallback: 0 };
  function twoSum(a, b) { const s = a + b, bb = s - a; return [s, (a - (s - bb)) + (b - bb)]; }
  function split(a) { const c = SPLIT * a, hi = c - (c - a); return [hi, a - hi]; }
  function twoProd(a, b) { const p = a * b; const sa = split(a), sb = split(b); return [p, ((sa[0] * sb[0] - p) + sa[0] * sb[1] + sa[1] * sb[0]) + sa[1] * sb[1]]; }
  function ddAdd(a, b) { const s = twoSum(a[0], b[0]), t = twoSum(a[1], b[1]); const u = twoSum(s[0], t[0]); const v = s[1] + t[1] + u[1]; return twoSum(u[0], v); }
  function ddMul(a, b) { const p = twoProd(a[0], b[0]); const e = p[1] + a[0] * b[1] + a[1] * b[0]; return twoSum(p[0], e); }
  function ddDivInt(a, n) { const q0 = a[0] / n, p = twoProd(q0, n); const rem = ddAdd(a, [-p[0], -p[1]]); const q1 = (rem[0] + rem[1]) / n; return twoSum(q0, q1); }
  function ulp(x) { dv.setFloat64(0, Math.abs(x)); const e = (dv.getUint32(0) >>> 20); if (e === 0) return 0; return 2 ** (e - 1023 - 52); }
  function fast(x) {
    stats.calls++;
    if (x === 0) { stats.zero++; return null; }
    const ax = Math.abs(x);
    if (ax > RANGE) { stats.outOfRange++; return null; }
    if (ax < 2 ** -20) { stats.small++; return null; }
    const n = Math.round(x / HI);
    const ph = twoProd(n, HI), pl = twoProd(n, LO);
    let r = ddAdd([x, 0], [-ph[0], -ph[1]]);
    r = ddAdd(r, [-pl[0], -pl[1]]);
    const r2 = ddMul(r, r);
    const quadrant = ((n % 4) + 4) % 4;
    let sum, term, k0;
    if (quadrant & 1) { sum = [1, 0]; term = [1, 0]; k0 = 1; }
    else { sum = r; term = r; k0 = 1; }
    let sign = -1;
    for (let k = k0; k <= 15; k++) {
      if (quadrant & 1) {
        term = ddDivInt(ddMul(term, r2), (2 * k - 1) * (2 * k));
      } else {
        term = ddDivInt(ddMul(term, r2), (2 * k) * (2 * k + 1));
      }
      const t = sign < 0 ? [-term[0], -term[1]] : term;
      sum = ddAdd(sum, t);
      sign = -sign;
    }
    if (quadrant >= 2) sum = [-sum[0], -sum[1]];
    if (sum[0] === 0) { stats.guardFallback++; return null; }
    const half = 0.5 * ulp(sum[0]);
    const dist = half - Math.abs(sum[1]);
    if (!(dist > GUARD)) { stats.guardFallback++; return null; }
    stats.fast++;
    return sum[0] + sum[1];
  }
  fast.stats = stats;
  return fast;
})();
var CH62_PROTO_SIN_ORIG = CH62_MATH.sin;
CH62_MATH.sin = function (x) {
  const y = CH62_PROTO_SIN(x);
  return y === null ? CH62_PROTO_SIN_ORIG(x) : y;
};
