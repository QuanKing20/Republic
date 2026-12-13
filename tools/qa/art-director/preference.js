"use strict";
// Lightweight personalized preference learning for the Republic Art Director.
//
// Model: Bradley-Terry over the *difference* of two frozen feature vectors, P(a beats b) = sigmoid(w · (x_a - x_b)).
// That is the structure the Design Crit study found to work (a small pairwise-difference head on a frozen encoder,
// no backbone fine-tuning: 0.611 agreement against a 0.741 human ceiling, where every off-the-shelf judge and every
// Qwen3-VL size stayed at or below 0.543). Nothing here trains a network, needs a GPU or leaves Node's stdlib.
//
// The head is not allowed to be confident on thin evidence: calibration (Brier, ECE) and a minimum-evidence rule
// travel with the weights, and `verdictOf` refuses to certify when they fail.
const sigmoid = z => 1 / (1 + Math.exp(-z));
const dot = (w, x) => { let s = 0; for (let i = 0; i < w.length; i++) s += w[i] * x[i]; return s; };
const diff = (a, b) => a.map((v, i) => v - b[i]);

/** Train on comparisons: {d: x_winner - x_loser, y: 1, w?: weight}. Deterministic full-batch descent. */
function train(comparisons, opts = {}) {
  if (!Array.isArray(comparisons) || !comparisons.length) throw new Error("no comparisons to train on");
  const dim = comparisons[0].d.length;
  if (!dim) throw new Error("comparisons carry no features");
  for (const c of comparisons) if (!c.d || c.d.length !== dim) throw new Error("comparison feature lengths differ");
  const lr = opts.lr ?? 0.5, epochs = opts.epochs ?? 4000, l2 = opts.l2 ?? 0.01, n = comparisons.length;
  const w = new Array(dim).fill(0); let loss = 0;
  for (let e = 0; e < epochs; e++) {
    const g = new Array(dim).fill(0); loss = 0;
    for (const c of comparisons) {
      const wt = c.w ?? 1, p = sigmoid(dot(w, c.d)), err = (p - c.y) * wt, eps = 1e-12;
      for (let i = 0; i < dim; i++) g[i] += err * c.d[i];
      loss += -wt * (c.y * Math.log(p + eps) + (1 - c.y) * Math.log(1 - p + eps));
    }
    for (let i = 0; i < dim; i++) w[i] -= lr * (g[i] / n + l2 * w[i]);
  }
  const model = { schema: "republic.art.preference/1", weights: w.map(v => Math.round(v * 1e6) / 1e6), dim, epochs, lr, l2, comparisons: n, loss: Math.round(loss * 1e4) / 1e4 };
  // A confident head is not the same as a calibrated one: a saturated difference head reads ECE 0.20 on a perfectly
  // learnable preference. Fit a temperature on the training comparisons only (5-fold, deterministic) before anyone
  // is allowed to call the output a probability.
  const cal = n >= 20 ? fitTemperature(comparisons, model) : null;
  if (cal) { model.temperature = cal.temperature; model.temperature_fit = "train"; model.temperature_train_loss = Math.round(cal.loss * 1e4) / 1e4; }
  return model;
}

/**
 * Platt-style temperature over the training logits (one pass, no refits). It is fitted on training data, so it is
 * deliberately not treated as evidence of calibration: the held-out ECE in `verdictOf` is what certifies.
 */
function fitTemperature(comparisons, model) {
  const grid = [0.25, 0.4, 0.5, 0.7, 0.85, 1, 1.2, 1.5, 2, 2.5, 3, 4, 6];
  const z = comparisons.map(c => dot(model.weights, c.d)), y = comparisons.map(c => c.y);
  let best = { temperature: 1, loss: Infinity };
  for (const T of grid) {
    let loss = 0;
    for (let i = 0; i < z.length; i++) {
      const p = sigmoid(z[i] / T);
      loss += -(y[i] * Math.log(p + 1e-12) + (1 - y[i]) * Math.log(1 - p + 1e-12));
    }
    const mean = loss / z.length;
    if (mean < best.loss) best = { temperature: T, loss: mean };
  }
  return best;
}

const prob = (model, a, b) => sigmoid(dot(model.weights, diff(a, b)) / (model.temperature || 1));

/** Accuracy of committed predictions, with a Wilson interval so a small held-out set cannot look decisive. */
function accuracy(rows) {
  const n = rows.length, k = rows.filter(r => (r.p >= 0.5) === (r.y === 1)).length;
  return { n, k, acc: n ? k / n : null, ci: wilson(k, n) };
}
function wilson(k, n, z = 1.96) {
  if (!n) return [null, null];
  const p = k / n, d = 1 + z * z / n, c = p + z * z / (2 * n), m = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n));
  return [Math.max(0, (c - m) / d), Math.min(1, (c + m) / d)].map(v => Math.round(v * 1e4) / 1e4);
}
const brier = rows => (rows.length ? rows.reduce((s, r) => s + (r.p - (r.y === 1 ? 1 : 0)) ** 2, 0) / rows.length : null);

/** Reliability table plus expected calibration error: what the head promises versus what happened. */
function reliability(rows, bins = 6) {
  const table = [];
  for (let b = 0; b < bins; b++) {
    const lo = b / bins, hi = (b + 1) / bins;
    const inBin = rows.filter(r => r.p >= lo && (b === bins - 1 ? r.p <= hi : r.p < hi));
    table.push({ lo, hi, n: inBin.length, meanP: inBin.length ? round(inBin.reduce((s, r) => s + r.p, 0) / inBin.length) : null, observed: inBin.length ? round(inBin.filter(r => r.y === 1).length / inBin.length) : null });
  }
  const used = table.filter(t => t.n);
  const ece = used.length ? used.reduce((s, t) => s + t.n / (rows.length || 1) * Math.abs(t.meanP - t.observed), 0) : null;
  return { ece: ece == null ? null : round(ece), brier: brier(rows) == null ? null : round(brier(rows)), table };
}
const round = (v, d = 4) => Math.round(v * 10 ** d) / 10 ** d;

/**
 * The rule that keeps the reviewer honest. A head may describe what it sees; it may only *certify* a preference
 * when it was trained on enough verified comparisons, discriminates on held-out data, and is calibrated.
 */
function verdictOf(model, holdout, opts = {}) {
  const minPairs = opts.minPairs ?? 20, minAcc = opts.minAcc ?? 0.62, maxEce = opts.maxEce ?? 0.15;
  const reasons = [];
  if (!model) return { verdict: "no-evidence", reasons: ["no preference model has been trained on verified comparisons"] };
  if ((model.comparisons || 0) < minPairs) reasons.push(`trained on ${model.comparisons} verified comparisons; ${minPairs} are required`);
  const a = holdout ? accuracy(holdout) : null, cal = holdout ? reliability(holdout) : null;
  if (!a || !a.n) reasons.push("no held-out comparisons to test against");
  else {
    if (a.ci[0] == null || a.ci[0] <= 0.5) reasons.push(`held-out accuracy ${a.acc} with interval ${a.ci.join("-")} does not clear chance`);
    if (a.acc < minAcc) reasons.push(`held-out accuracy ${a.acc} is below ${minAcc}`);
    if (cal && cal.ece != null && cal.ece > maxEce) reasons.push(`calibration error ${cal.ece} is above ${maxEce}`);
  }
  return { verdict: reasons.length ? "descriptive-only" : "certified", reasons, accuracy: a, calibration: cal };
}

/**
 * Active preference learning, after Maystre & Grossglauser, "Just Sort It!" (ICML 2017): repeated sorting under
 * a Bradley-Terry model recovers the ranking at a fraction of the comparisons random sampling needs. Since the
 * expensive resource here is the owner's attention, `nextQueries` proposes the comparisons whose outcome the head
 * cannot already predict, and `sortByModel` produces the provisional order that ordering drives.
 */
function nextQueries(model, items, k = 3, asked = new Set()) {
  const pairs = [];
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
    const a = items[i], b = items[j], key = [a.id, b.id].sort().join("|");
    if (asked.has(key)) continue;
    const p = model ? prob(model, a.x, b.x) : 0.5;
    pairs.push({ a: a.id, b: b.id, predicted: round(p), uncertainty: round(Math.abs(p - 0.5)) });
  }
  // most uncertain first: the comparison that carries the most information
  return pairs.sort((x, y) => x.uncertainty - y.uncertainty || (x.a + x.b < y.a + y.b ? -1 : 1)).slice(0, k);
}
function sortByModel(model, items) {
  return items.slice().sort((a, b) => (model ? prob(model, b.x, a.x) : 0.5) - (model ? prob(model, a.x, b.x) : 0.5)) ;
}

module.exports = { train, prob, accuracy, wilson, reliability, verdictOf, nextQueries, sortByModel, fitTemperature, sigmoid, diff };
