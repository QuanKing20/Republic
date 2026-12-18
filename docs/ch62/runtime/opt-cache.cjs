// CH62 optimized arm: bounded exact-value memoization for CH32 math and CH23 power.
// Every cached value is the unmodified CH32/CH23 result for the exact same input; no approximation.
// Caches have fixed entry bounds; ±0 and NaN are never cached (positive zero is cached separately).
var CH62_INSTALL_OPT_CACHE = (function () {
  const caps = { exp: 65536, log: 65536, log10: 16384, sin: 131072, cos: 65536, sqrt: 16384, tanh: 16384 };
  const stats = {};
  for (const key of Object.keys(caps)) {
    const f = CH62_MATH[key], cap = caps[key], map = new Map();
    const s = stats[key] = { calls: 0, hits: 0, evicted: 0, peak: 0, cap };
    CH62_MATH[key] = function (x) {
      s.calls++;
      if (x === 0 || x !== x) return f(x);
      const y = map.get(x);
      if (y !== undefined) { s.hits++; return y; }
      const r = f(x);
      if (map.size >= cap) { map.delete(map.keys().next().value); s.evicted++; }
      map.set(x, r);
      if (map.size > s.peak) s.peak = map.size;
      return r;
    };
  }
  return stats;
})();
CH62_CACHE_STATS = CH62_INSTALL_OPT_CACHE;
// CH23 power memoization: exact (x,y) -> previously computed CH23 double-double result.
var CH62_POWER_CACHE = (function () {
  const cap = 131072, outer = new Map(), raw = RULE_RAW_POWER;
  const s = { calls: 0, hits: 0, evicted: 0, peak: 0, cap };
  let size = 0;
  rPower = function (x, y) {
    if (RULESET === "legacy") return Math.pow(x, y);
    s.calls++;
    if (x !== x || y !== y || (x === 0 && 1 / x === -Infinity)) return raw(x, y);
    const key = x === 0 ? 0n : x;
    let inner = outer.get(y);
    if (inner) {
      const r = inner.get(key);
      if (r !== undefined) { s.hits++; return r; }
    } else { inner = new Map(); outer.set(y, inner); }
    const r = raw(x, y);
    if (size >= cap) {
      const firstY = outer.keys().next().value, first = outer.get(firstY);
      first.delete(first.keys().next().value);
      if (first.size === 0) outer.delete(firstY);
      size--; s.evicted++;
    }
    inner.set(key, r); size++;
    if (size > s.peak) s.peak = size;
    return r;
  };
  CH62_CACHE_STATS.power = s;
  return s;
})();
