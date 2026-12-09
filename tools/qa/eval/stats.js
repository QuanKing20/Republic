"use strict";
// Small, dependency-free statistics for evaluating detectors and AI judges. Everything is deterministic (seeded RNG, no Math.random).
// Intervals are 95 % unless a z is passed. Nothing here turns a point estimate into a "probability of being correct".

/** Seeded generator (mulberry32). */
function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** Fisher-Yates with a seeded generator; returns a new array. */
function shuffle(list, rand) { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
/** FNV-1a 32-bit hash of a string, for stable per-item seeds. */
function hash32(text) { let h = 0x811c9dc5; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; }

/** Wilson score interval for k successes in n trials. n = 0 gives null (no evidence), never [0,1] dressed as a result. */
function wilson(k, n, z = 1.96) {
  if (!Number.isInteger(k) || !Number.isInteger(n) || n < 0 || k < 0 || k > n) throw Error("wilson needs 0 <= k <= n integers");
  if (!n) return null;
  const p = k / n, d = 1 + z * z / n, c = (p + z * z / (2 * n)) / d, s = z * Math.sqrt((p * (1 - p) + z * z / (4 * n)) / n) / d;
  return [Math.max(0, +(c - s).toFixed(4)), Math.min(1, +(c + s).toFixed(4))];
}
/** Exact one-sided 95 % upper bound on a rate after k failures in n trials (k = 0 gives the "rule of three": 1 - 0.05^(1/n)). */
function upperBound(k, n, alpha = 0.05) {
  if (!n) return null;
  if (k === 0) return +(1 - Math.pow(alpha, 1 / n)).toFixed(4);
  let lo = k / n, hi = 1;
  for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (binomCdf(k, n, mid) > alpha) lo = mid; else hi = mid; }
  return +hi.toFixed(4);
}
function binomPmf(k, n, p) { if (p === 0) return k === 0 ? 1 : 0; if (p === 1) return k === n ? 1 : 0; let lc = 0; for (let i = 2; i <= n; i++) lc += Math.log(i); for (let i = 2; i <= k; i++) lc -= Math.log(i); for (let i = 2; i <= n - k; i++) lc -= Math.log(i); return Math.exp(lc + k * Math.log(p) + (n - k) * Math.log(1 - p)); }
function binomCdf(k, n, p) { let s = 0; for (let i = 0; i <= k; i++) s += binomPmf(i, n, p); return Math.min(1, s); }
/** Exact two-sided binomial test of H0: p = p0. */
function binomTest(k, n, p0 = 0.5) {
  if (!n) return 1;
  const pk = binomPmf(k, n, p0); let s = 0;
  for (let i = 0; i <= n; i++) { const q = binomPmf(i, n, p0); if (q <= pk * (1 + 1e-9)) s += q; }
  return Math.min(1, +s.toFixed(6));
}
/** Percentile bootstrap for any statistic of a list, seeded. */
function bootstrap(values, stat, { iterations = 2000, seed = 1, level = 0.95 } = {}) {
  if (!values.length) return null;
  const r = rng(seed), out = [];
  for (let i = 0; i < iterations; i++) { const s = []; for (let j = 0; j < values.length; j++) s.push(values[Math.floor(r() * values.length)]); out.push(stat(s)); }
  out.sort((a, b) => a - b);
  const lo = out[Math.floor((1 - level) / 2 * iterations)], hi = out[Math.min(iterations - 1, Math.floor((1 + level) / 2 * iterations))];
  return [+lo.toFixed(4), +hi.toFixed(4)];
}
const ratio = (k, n) => (n ? +(k / n).toFixed(4) : null);
/** Detection metrics with intervals. tn may be omitted (specificity is then null, not 1). */
function confusion({ tp = 0, fp = 0, fn = 0, tn = null }) {
  const out = { tp, fp, fn, tn, precision: ratio(tp, tp + fp), recall: ratio(tp, tp + fn), precisionInterval: wilson(tp, tp + fp), recallInterval: wilson(tp, tp + fn) };
  out.f1 = out.precision !== null && out.recall !== null && out.precision + out.recall > 0 ? +(2 * out.precision * out.recall / (out.precision + out.recall)).toFixed(4) : null;
  if (tn !== null) { out.specificity = ratio(tn, tn + fp); out.specificityInterval = wilson(tn, tn + fp); out.falsePositiveRate = ratio(fp, fp + tn); out.falsePositiveInterval = wilson(fp, fp + tn); }
  out.falseNegativeRate = ratio(fn, tp + fn); out.falseNegativeInterval = wilson(fn, tp + fn);
  return out;
}
/** Cohen's kappa for two raters over the same items (arrays of labels). */
function kappa(a, b) {
  if (a.length !== b.length || !a.length) throw Error("kappa needs two equal, non-empty lists");
  const labels = [...new Set([...a, ...b])], n = a.length;
  const po = a.filter((x, i) => x === b[i]).length / n;
  const pe = labels.reduce((s, l) => s + (a.filter(x => x === l).length / n) * (b.filter(x => x === l).length / n), 0);
  return pe === 1 ? 1 : +((po - pe) / (1 - pe)).toFixed(4);
}
/** Items needed for an interval of half-width h around p (normal approximation, worst case p = .5 by default). */
function sampleSize(h, p = 0.5, z = 1.96) { return Math.ceil(z * z * p * (1 - p) / (h * h)); }
module.exports = { rng, shuffle, hash32, wilson, upperBound, binomTest, binomCdf, bootstrap, confusion, kappa, sampleSize, ratio };
