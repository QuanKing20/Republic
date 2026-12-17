"use strict";
// CH23 isolated experimental rules module. No production imports, no Node builtins.
// Works as CommonJS and as a browser global (RepublicPortableRules). Synchronous SHA-256.
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module && module.exports) module.exports = api;
  else root.RepublicPortableRules = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const RULES = Object.freeze(["native", "schedule", "weighted", "portable"]);
  const MIN_NORMAL = 2 ** -1022;
  const TWO_1023 = 2 ** 1023;
  const KEY_DOMAIN = "republic-portable-lottery/2";

  // ---- Pure arithmetic: double-double helpers, no transcendental Math calls. ----
  const dv = new DataView(new ArrayBuffer(8));
  const SPLIT = 134217729; // 2^27 + 1
  function twoSum(a, b) {
    const s = a + b, bb = s - a;
    return [s, (a - (s - bb)) + (b - bb)];
  }
  function split(a) {
    const c = SPLIT * a, hi = c - (c - a);
    return [hi, a - hi];
  }
  function twoProd(a, b) {
    const p = a * b;
    if (!Number.isFinite(p)) throw RangeError("power intermediate overflow");
    const [ah, al] = split(a), [bh, bl] = split(b);
    const e = ((ah * bh - p) + ah * bl + al * bh) + al * bl;
    return [p, e];
  }
  function ddAdd(a, b) {
    const s = twoSum(a[0], b[0]), t = twoSum(a[1], b[1]);
    const u = twoSum(s[0], t[0]);
    const v = s[1] + t[1] + u[1];
    return twoSum(u[0], v);
  }
  function ddMul(a, b) {
    const p = twoProd(a[0], b[0]);
    const e = p[1] + a[0] * b[1] + a[1] * b[0];
    return twoSum(p[0], e);
  }
  function ddScale(a, b) {
    const p = twoProd(a[0], b);
    return twoSum(p[0], p[1] + a[1] * b);
  }
  function ddDivInt(a, n) {
    const q0 = a[0] / n, p = twoProd(q0, n);
    const rem = ddAdd(a, [-p[0], -p[1]]);
    const q1 = (rem[0] + rem[1]) / n;
    return twoSum(q0, q1);
  }
  // High-precision constants from Python Decimal precision 160.
  const LN2 = [0.6931471805599453, 2.3190468138462996e-17];
  const INV_LN2 = [1.4426950408889634, 2.0355273740931033e-17];
  const ODD_COEFF = {};
  for (let i = 1; i <= 25; i += 2) ODD_COEFF[i] = ddDivInt([1, 0], i);
  const INV_FACT = [[1, 0]];
  for (let i = 1; i <= 18; i++) INV_FACT.push(ddDivInt(INV_FACT[i - 1], i));

  function power(x, y) {
    if (typeof x !== "number" || typeof y !== "number") throw TypeError("power requires two numbers");
    if (Number.isNaN(x) || Number.isNaN(y)) throw RangeError("power NaN input");
    if (!Number.isFinite(x) || !Number.isFinite(y)) throw RangeError("power non-finite input");
    if (y === 0) return 1;
    const negativeZero = x === 0 && 1 / x === -Infinity;
    if (x === 1) return 1;
    if (x === -1 && Number.isInteger(y)) return y % 2 !== 0 ? -1 : 1;
    if (x === 0 || negativeZero) {
      if (y < 0) throw RangeError("power zero with negative exponent");
      if (negativeZero && Number.isSafeInteger(y) && y % 2 !== 0) return -0;
      return 0;
    }
    const negativeBase = x < 0;
    if (negativeBase && !Number.isInteger(y)) throw RangeError("power negative base with non-integer exponent");
    let ax = negativeBase ? -x : x;
    if (!(ax >= MIN_NORMAL)) throw RangeError("power non-normal base");
    if (y === 1) return negativeBase ? x : x;
    if (Math.abs(y) > 1e19) throw RangeError("power output exponent");
    dv.setFloat64(0, ax);
    const hi = dv.getUint32(0);
    let k = (hi >>> 20) - 1023;
    dv.setUint32(0, (hi & 1048575) | 0x3ff00000);
    let m = dv.getFloat64(0);
    if (m > Math.SQRT2 || m < Math.SQRT2 / 2) { /* unreachable for normal extracted mantissa [1,2) */ }
    if (m > 1.4142135623730951) { m *= 0.5; k++; }
    // m in [sqrt(1/2), sqrt(2)], d=m-1 is exact; t=(m-1)/(m+1) in double-double.
    const d = m - 1, den = twoSum(m, 1);
    const t0 = d / den[0];
    const prod = ddMul([t0, 0], den);
    const rem = ddAdd([d, 0], [-prod[0], -prod[1]]);
    const t = twoSum(t0, (rem[0] + rem[1]) / den[0]);
    const z = ddMul(t, t);
    let p = ODD_COEFF[25];
    for (let i = 23; i >= 1; i -= 2) p = ddAdd(ODD_COEFF[i], ddMul(z, p));
    const logm = ddScale(ddMul(t, p), 2);
    const log2m = ddMul(logm, INV_LN2);
    const q = ddScale([k, 0], y);
    const yl = ddScale(log2m, y);
    const zt = ddAdd(q, yl);
    if (!Number.isFinite(zt[0]) || Math.abs(zt[0]) > 1100) throw RangeError("power output exponent");
    let n = Math.round(zt[0]);
    const frac = (zt[0] - n) + zt[1];
    if (frac > 0.5) n += 1; else if (frac < -0.5) n -= 1;
    const zr = ddAdd(zt, [-n, 0]);
    const f = ddMul(zr, LN2);
    if (!(Math.abs(f[0]) < 0.36)) throw RangeError("power unstable reduction");
    // exp(f) with double-double Horner, |f| <= 0.36.
    let a = INV_FACT[18];
    for (let i = 17; i >= 0; i--) a = ddAdd(INV_FACT[i], ddMul(a, f));
    let ad = a[0] + a[1];
    if (!Number.isFinite(ad) || !(ad > 0)) throw RangeError("power internal result");
    let result;
    if (n === 1024) {
      const a2 = ad * 2;
      if (!(a2 >= 1) || a2 >= 2) throw RangeError("power overflow");
      result = a2 * TWO_1023;
      if (!Number.isFinite(result) || result < TWO_1023) throw RangeError("power overflow");
    } else if (n === 1023) {
      if (!(ad < 2)) throw RangeError("power overflow");
      result = ad * TWO_1023;
      if (!Number.isFinite(result)) throw RangeError("power overflow");
    } else if (n === -1022) {
      if (ad < 1) throw RangeError("power subnormal output");
      result = ad * MIN_NORMAL;
      if (!(result >= MIN_NORMAL) || !Number.isFinite(result)) throw RangeError("power output exponent");
    } else if (n >= -1021 && n <= 1022) {
      dv.setUint32(0, (n + 1023) << 20);
      dv.setUint32(4, 0);
      result = ad * dv.getFloat64(0);
      if (!(result >= MIN_NORMAL) || !Number.isFinite(result)) throw RangeError("power output exponent");
    } else throw RangeError("power output exponent");
    if (negativeBase && y % 2 !== 0) result = -result;
    return result;
  }

  // ---- Synchronous SHA-256 and UTF-8. No Node crypto, no TextEncoder dependency. ----
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ]);
  function utf8Bytes(str) {
    const out = [];
    for (let i = 0; i < str.length; i++) {
      let c = str.charCodeAt(i);
      if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
        const d = str.charCodeAt(i + 1);
        if (d >= 0xdc00 && d <= 0xdfff) {
          c = 0x10000 + ((c - 0xd800) << 10) + (d - 0xdc00);
          i++;
        }
      }
      if (c >= 0xd800 && c <= 0xdfff) c = 0xfffd;
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
      else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
      else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    }
    return new Uint8Array(out);
  }
  function hash(str) {
    if (typeof str !== "string") throw TypeError("hash requires a string");
    const bytes = utf8Bytes(str);
    const H = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
    const l = bytes.length, total = ((l + 9 + 63) >> 6) << 6, buf = new Uint8Array(total);
    buf.set(bytes); buf[l] = 0x80;
    const bitLen = l * 8, hi = Math.floor(bitLen / 4294967296), lo = bitLen >>> 0;
    const view = new DataView(buf.buffer);
    view.setUint32(total - 8, hi); view.setUint32(total - 4, lo);
    const w = new Uint32Array(64), rotr = (x, n) => (x >>> n) | (x << (32 - n));
    for (let off = 0; off < total; off += 64) {
      for (let i = 0; i < 16; i++) w[i] = view.getUint32(off + i * 4);
      for (let i = 16; i < 64; i++) {
        const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }
      let [a, b, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25), ch = (e & f) ^ (~e & g);
        const t1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
        const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22), maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0; H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
      H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0; H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
    }
    return Array.from(H, x => x.toString(16).padStart(8, "0")).join("");
  }

  // ---- Typed key encoding and event identity. ----
  function keyPart(v) {
    if (typeof v === "string") return "s" + v.length + ":" + v;
    if (typeof v === "number" && Number.isSafeInteger(v)) return "n" + (Object.is(v, -0) ? "0" : String(v));
    throw TypeError("invalid key part");
  }
  function encodeKey(parts) {
    if (!Array.isArray(parts)) throw TypeError("key must be an array");
    let out = KEY_DOMAIN;
    for (const v of parts) out += "|" + keyPart(v);
    return out;
  }
  function assertNonEmptyString(v, name) {
    if (typeof v !== "string" || v.length === 0) throw TypeError(name + " must be a non-empty string");
  }
  function assertQuarter(q) {
    if (!Number.isSafeInteger(q) || q < 0) throw RangeError("quarter must be a non-negative safe integer");
  }
  function assertSeed(seed) {
    if (!Number.isSafeInteger(seed) || seed <= 0) throw RangeError("seed must be a positive safe integer");
  }
  function assertId(v, name) {
    if (typeof v === "string" && v.length > 0) return;
    if (Number.isSafeInteger(v)) return;
    throw TypeError(name + " must be a non-empty string or safe integer");
  }
  function validateKey(key) {
    if (!Array.isArray(key) || key.length === 0) throw TypeError("key must be a non-empty array");
    for (const p of key) keyPart(p);
  }
  function ticket(key, total) {
    validateKey(key);
    if (!Number.isSafeInteger(total) || total < 1 || total > 2 ** 32) throw RangeError("ticket sum");
    const limit = Math.floor(2 ** 32 / total) * total;
    for (let counter = 0; counter < 64; counter++) {
      const word = parseInt(hash(encodeKey([...key, counter])).slice(0, 8), 16);
      if (word < limit) return word % total;
    }
    throw Error("counter exhausted");
  }
  function select(xs, count, key, weight) {
    validateKey(key);
    if (!Number.isSafeInteger(count) || count < 0) throw RangeError("count must be a non-negative safe integer");
    if (typeof weight !== "function") throw TypeError("weight must be a function");
    if (xs == null || typeof xs[Symbol.iterator] !== "function") throw TypeError("roster must be iterable");
    const ids = new Set(), positive = [];
    for (const x of xs) {
      if (!x || typeof x !== "object") throw TypeError("roster item must be an object");
      assertNonEmptyString(x.id, "roster ID");
      if (ids.has(x.id)) throw RangeError("duplicate roster ID");
      ids.add(x.id);
      const w = weight(x);
      if (!Number.isSafeInteger(w) || w < 0) throw RangeError("invalid weight");
      if (w > 0) positive.push({ x, w });
    }
    if (!count || !positive.length) return [];
    positive.sort((a, b) => a.x.id < b.x.id ? -1 : a.x.id > b.x.id ? 1 : 0);
    const picks = [];
    for (let i = 0; i < count && positive.length; i++) {
      const total = positive.reduce((n, v) => n + v.w, 0);
      if (!Number.isSafeInteger(total) || total > 2 ** 32) throw RangeError("ticket sum");
      let target = ticket([...key, i], total);
      const j = positive.findIndex(v => (target -= v.w) < 0);
      picks.push(positive.splice(j, 1)[0].x);
    }
    return picks;
  }
  function schedule(xs, cmp) {
    if (typeof cmp !== "function") throw TypeError("schedule requires a comparator");
    const a = Array.from(xs);
    if (a.length < 2) return a;
    if (a.length >= 64) throw RangeError("schedule supports fewer than 64 items");
    const desc = cmp(a[1], a[0]) < 0;
    let n = 2;
    while (n < a.length && (cmp(a[n], a[n - 1]) < 0) === desc) n++;
    if (desc) a.splice(0, n, ...a.slice(0, n).reverse());
    for (let i = n; i < a.length; i++) {
      const x = a[i];
      let l = 0, r = i;
      while (l < r) {
        const mid = (l + r) >> 1;
        if (cmp(x, a[mid]) < 0) r = mid; else l = mid + 1;
      }
      a.splice(i, 1); a.splice(l, 0, x);
    }
    return a;
  }
  function choice(rule, seed) {
    if (rule !== "portable" && rule !== "weighted") throw RangeError("corrected choice supports portable or weighted");
    assertSeed(seed);
    return Object.freeze({
      press(xs, q, eventId) {
        assertQuarter(q);
        assertNonEmptyString(eventId, "press event ID");
        const key = [2, seed, "press", q, eventId];
        return select(xs, 1, key, j => {
          if (!j || typeof j !== "object" || typeof j.skep !== "number" || !Number.isFinite(j.skep) || j.skep < 0) throw RangeError("invalid skepticism");
          const w = Math.round(j.skep * 100);
          return w;
        })[0];
      },
      shift(xs, q, level, itemId, agencyId, eventId) {
        assertQuarter(q);
        assertNonEmptyString(level, "staffing level");
        assertId(itemId, "item ID");
        assertId(agencyId, "agency ID");
        assertNonEmptyString(eventId, "shift event ID");
        const key = [2, seed, "staff", q, level, itemId, agencyId, eventId];
        return select(xs, 2, key, () => 1);
      }
    });
  }

  return Object.freeze({
    version: "ch23-rules/2", keyDomain: KEY_DOMAIN, rules: RULES, power, hash, ticket, select, schedule, choice, encodeKey
  });
});
