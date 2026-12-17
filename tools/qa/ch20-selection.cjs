"use strict";
// CH20 independent selection, key, event-identity and schedule probe.
const crypto = require("node:crypto"), { hash, candidate, writeJson } = require("./ch20-lib.cjs");
const { rules: { choice, select, ticket, schedule, hash: candidateHash } } = candidate();
const out = process.argv[2];
if (!out) throw Error("usage: node ch20-selection.cjs OUT");
const tryRun = fn => { try { return { ok: true, value: fn() }; } catch (e) { return { ok: false, error: e.name, message: e.message }; } };
const roster = [{ id: "b", skep: .5 }, { id: "a", skep: .5 }, { id: "c", skep: 0 }, { id: "d", skep: .285 }, { id: "e", skep: .145 }, { id: "f", skep: .005 }, { id: "g", skep: .004 }];
const reverse = roster.slice().reverse();
const selected = [];
for (let q = 0; q < 64; q++) selected.push(choice("portable", 91733).press(roster, q).id);
const selectedReversed = [];
for (let q = 0; q < 64; q++) selectedReversed.push(choice("portable", 91733).press(reverse, q).id);
const canonical = selected.join(",") === selectedReversed.join(",");
const canonicalOrder = roster.slice().sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0).map(x => x.id);
const duplicateIdTests = {
  sameObject: tryRun(() => select([roster[0], roster[0]], 1, [], () => 1)),
  differentObjects: tryRun(() => select([{ id: "a", skep: 1 }, { id: "a", skep: 1 }], 1, [], () => 1)),
  empty: tryRun(() => select([{ id: "", skep: 1 }], 1, [], () => 1)),
  missing: tryRun(() => select([{ skep: 1 }], 1, [], () => 1)),
  numberId: tryRun(() => select([{ id: 1, skep: 1 }], 1, [], () => 1)),
  stringObjectId: tryRun(() => select([{ id: new String("a"), skep: 1 }], 1, [], () => 1))
};
const invalidWeights = [-1, 1.5, NaN, Infinity, -Infinity, 2 ** 32 + 1, Number.MAX_SAFE_INTEGER + 1, "1", null, undefined].map(w => ({ weight: String(w), result: tryRun(() => select([{ id: "a" }], 1, [], () => w)) }));
const zeroWeight = {
  allZero: tryRun(() => select([{ id: "a", skep: 0 }], 1, ["ch20", "zero"], x => Math.round(x.skep * 100))),
  onePositiveCount1: [],
  onePositiveCount2: tryRun(() => select([{ id: "a", skep: 0 }, { id: "b", skep: 1 }], 2, ["ch20", "zero", "two"], x => Math.round(x.skep * 100))),
  twoPositiveOneZero: []
};
for (let q = 0; q < 64; q++) {
  zeroWeight.onePositiveCount1.push(select([{ id: "a", skep: 0 }, { id: "b", skep: 1 }], 1, ["ch20", "zero", "one", q], x => Math.round(x.skep * 100)).map(x => x.id).join(","));
  zeroWeight.twoPositiveOneZero.push(select([{ id: "a", skep: 1 }, { id: "b", skep: 1 }, { id: "c", skep: 0 }], 2, ["ch20", "zero", "two2", q], x => Math.round(x.skep * 100)).map(x => x.id).join(","));
}
const countCases = [0, -1, 1.5, NaN, Infinity, "2", null, undefined].map(c => ({ count: String(c), result: tryRun(() => select([{ id: "a", skep: 1 }, { id: "b", skep: 1 }, { id: "c", skep: 1 }], c, ["ch20", "count", String(c)], x => Math.round(x.skep * 100)).map(x => x.id)) }));
const before = JSON.stringify(roster);
select(roster, 2, ["ch20", "immutability"], x => Math.round(x.skep * 100));
const immutable = before === JSON.stringify(roster);
// Key type coercion in press roster.
const weirdRoster = [
  { id: "a", skep: "0.5" }, { id: "b", skep: null }, { id: "c", skep: "0.2" },
  { id: "d", skep: undefined }, { id: "e", skep: -0.1 }, { id: "f", skep: 0.3 }
];
const weirdResults = {};
for (const it of [{ id: "a", skep: "0.5" }, { id: "b", skep: null }, { id: "c", skep: "0.2" }, { id: "d", skep: undefined }, { id: "e", skep: -0.1 }]) {
  weirdResults[`${it.id}:${String(it.skep)}`] = tryRun(() => choice("portable", 91733).press([it, { id: "z", skep: 1 }], 0).id);
}
// Ticket: independent implementation and invalid totals.
function indepWord(key, counter) { return parseInt(crypto.createHash("sha256").update(JSON.stringify([...key, counter])).digest("hex").slice(0, 8), 16); }
function indepTicket(key, total) {
  if (!Number.isSafeInteger(total) || total < 1 || total > 2 ** 32) throw new RangeError("ticket sum");
  const limit = Math.floor(2 ** 32 / total) * total;
  for (let c = 0; c < 64; c++) { const w = indepWord(key, c); if (w < limit) return w % total; }
  throw Error("counter exhausted");
}
const invalidTotals = [0, -1, 1.5, NaN, Infinity, 2 ** 32 + 1, "3", null, undefined].map(t => ({ total: String(t), result: tryRun(() => ticket(["ch20", "total"], t)) }));
const totals = [1, 3, 257, 2 ** 31 + 1, 2 ** 32 - 1, 2 ** 32];
const ticketChecks = totals.map(total => {
  const limit = Math.floor(2 ** 32 / total) * total;
  const samples = [];
  for (let n = 0; n < 40; n++) {
    const key = ["ch20", "ticket", total, n];
    const got = tryRun(() => ticket(key, total)), want = tryRun(() => indepTicket(key, total));
    samples.push({ key, word: indepWord(key, 0), got, want });
  }
  // Bounded rejection search (only feasible for moderate rejection probability).
  let rejection = null;
  for (let n = 0; n < 5000 && !rejection; n++) {
    const key = ["ch20", "reject", total, n], w0 = indepWord(key, 0);
    if (w0 >= limit) {
      let c = 1, wc = indepWord(key, c);
      while (wc >= limit && c < 64) { c++; wc = indepWord(key, c); }
      rejection = { key, firstWord: w0, limit, rejectedCounter: 0, acceptedCounter: c, acceptedWord: wc, expected: wc % total, got: ticket(key, total) };
    }
  }
  return { total, limit, rejectionProbability: +(1 - limit / 2 ** 32).toFixed(9), rejectionFound: rejection, samplesMatch: samples.every(s => JSON.stringify(s.got) === JSON.stringify(s.want)) };
});
const boundaryTargets = [];
for (let target = 0; target < 3; target++) {
  for (let n = 0; n < 5000; n++) {
    const key = ["ch20", "boundary", target, n];
    const t = ticket([...key, 0], 3);
    if (t === target) {
      const picked = select([{ id: "a" }, { id: "b" }, { id: "c" }], 1, key, () => 1).map(x => x.id)[0];
      boundaryTargets.push({ key, total: 3, target, expected: ["a", "b", "c"][target], picked });
      break;
    }
  }
}
function layerModel(target, weights) {
  let rem = target;
  for (let i = 0; i < weights.length; i++) { rem -= weights[i]; if (rem < 0) return i; }
  return -1;
}
const syntheticBoundaries = [3, 2 ** 31 + 1, 2 ** 32 - 1, 2 ** 32].map(total => {
  const weights = [Math.floor(total * .2), Math.floor(total * .3), total - Math.floor(total * .2) - Math.floor(total * .3)];
  const targets = [0, weights[0] - 1, weights[0], weights[0] + weights[1], total - 1, total];
  return { total, weights, targets: targets.map(t => ({ target: t, layer: layerModel(t, weights) })) };
});
// Key vector list for browser cross-check and event identity.
const keyVectors = [
  { name: "press-ascii", key: ["lottery1", 41317, "press", 0] },
  { name: "staff-ascii", key: ["lottery1", 91733, "staff", 14, 0, 12, "edu"] },
  { name: "press-accent-cjk-emoji", key: ["lottery1", 91733, "press", 3, "é", "漢字", "😀"] },
  { name: "press-astral-id", key: ["lottery1", 91733, "press", 3, "𝒜"] },
  { name: "press-lone-surrogate", key: ["lottery1", 91733, "press", 3, "\ud800"] },
  { name: "press-controls-quotes", key: ["lottery1", 91733, "press", 3, "a\u0000\n\t\"\\'"] },
  { name: "press-number-edges", key: ["lottery1", 91733, "press", -0, 2 ** 53, -(2 ** 53), 4294967296] },
  { name: "press-json-null-normalization", key: ["lottery1", 91733, "press", undefined, null, NaN, Infinity] },
  { name: "staff-unicode-agency", key: ["lottery1", 91733, "staff", 1, "é", 7, "漢字"] }
].map(v => {
  const json = JSON.stringify([...v.key, 0]);
  const digest = candidateHash(json);
  return { ...v, json, digest, word: parseInt(digest.slice(0, 8), 16) };
});
// Choice/event identity and key collision probe.
const evRoster = [{ id: "b", skep: .5 }, { id: "a", skep: .5 }, { id: "c", skep: .9 }, { id: "d", skep: .2 }];
const agencies = ["hlt", "inf", "wel", "hou", "com", "jus"].map(id => ({ id }));
const qVariants = [undefined, null, NaN, Infinity, -0, 0, "0", 1, "1"];
const qResults = Object.fromEntries(qVariants.map(q => {
  const outQ = [];
  for (let k = 0; k < 16; k++) outQ.push(choice("portable", 91733).press(evRoster, k === 0 ? q : q, k).id);
  return [String(q), { values: outQ, key: JSON.stringify(["lottery1", 91733, "press", q]) }];
}));
const levelVariants = [undefined, null, 0, "0", "S"];
const levelResults = Object.fromEntries(levelVariants.map(l => {
  const vals = [];
  for (let k = 0; k < 8; k++) vals.push(choice("portable", 91733).shift(agencies, k, k === 0 ? l : l, k % 5, "edu").map(x => x.id).join(","));
  return [String(l), { values: vals, key: JSON.stringify(["lottery1", 91733, "staff", 0, l, 0, "edu"]) }];
}));
const eventIdentity = {
  sameQuarterDuplicatePress: [0, 1, 2, 3].map(q => [choice("portable", 91733).press(evRoster, q).id, choice("portable", 91733).press(evRoster.slice().reverse(), q).id]),
  staffSameEvent: [choice("portable", 91733).shift(agencies, 14, "S", 12, "edu").map(x => x.id), choice("portable", 91733).shift(agencies.slice().reverse(), 14, "S", 12, "edu").map(x => x.id)],
  unrelatedPressDoesNotPerturbShift: (() => {
    const a = choice("portable", 91733), expected = a.shift(agencies, 14, "S", 12, "edu").map(x => x.id);
    for (let i = 0; i < 100; i++) a.press(evRoster, i);
    return { expected, got: a.shift(agencies.slice().reverse(), 14, "S", 12, "edu").map(x => x.id) };
  })(),
  invalidShiftKeys: {
    idUndefined: tryRun(() => choice("portable", 91733).shift(agencies, 14, "S", undefined, "edu")),
    idNull: tryRun(() => choice("portable", 91733).shift(agencies, 14, "S", null, "edu")),
    idFloat: tryRun(() => choice("portable", 91733).shift(agencies, 14, "S", 1.5, "edu")),
    idString: tryRun(() => choice("portable", 91733).shift(agencies, 14, "S", "12", "edu")),
    duplicateAgencies: tryRun(() => choice("portable", 91733).shift([{ id: "a" }, { id: "a" }], 14, "S", 12, "edu")),
    emptyAgencies: tryRun(() => choice("portable", 91733).shift([], 14, "S", 12, "edu")),
    missingAgencyId: tryRun(() => choice("portable", 91733).shift([{ id: "a" }, {}], 14, "S", 12, "edu"))
  },
  colony: { qResults, levelResults, agencyKey: JSON.stringify(["lottery1", 91733, "staff", 0, 0, 0, "edu"]), agencyNullKey: JSON.stringify(["lottery1", 91733, "staff", 0, 0, 0, null]) },
  seedAndRuleValidation: {
    zeroSeed: tryRun(() => choice("portable", 0)), negativeSeed: tryRun(() => choice("portable", -1)), floatSeed: tryRun(() => choice("portable", 1.5)), stringSeed: tryRun(() => choice("portable", "1")), nanSeed: tryRun(() => choice("portable", NaN)), unsafeSeed: tryRun(() => choice("portable", 2 ** 53)), unknownRule: tryRun(() => choice("unknown", 91733)), nativeRule: tryRun(() => choice("native", 91733))
  }
};
// Browser expected selection vectors.
const unicodeRoster = [{ id: "é", skep: .5 }, { id: "漢字", skep: .25 }, { id: "😀", skep: .42 }, { id: "a", skep: .1 }, { id: "b", skep: .3 }];
const unicodeAgencies = [{ id: "é" }, { id: "漢字" }, { id: "😀" }, { id: "edu" }, { id: "hlt" }];
const browserVectors = {
  press: [0, 1, 2, 3, 4].map(q => ({ seed: 91733, q, roster: "ascii", picked: choice("portable", 91733).press(evRoster, q).id })),
  pressUnicode: [0, 1, 2, 3].map(q => ({ seed: 91733, q, roster: "unicode", picked: choice("portable", 91733).press(unicodeRoster, q).id })),
  pressUnicodeReversed: [0, 1, 2, 3].map(q => ({ seed: 91733, q, roster: "unicode-reversed", picked: choice("portable", 91733).press(unicodeRoster.slice().reverse(), q).id })),
  shift: [0, 1, 2, 3].map(q => ({ seed: 91733, q, agencies: "ascii", picked: choice("portable", 91733).shift(agencies, q, "S", q % 5, "edu").map(x => x.id) })),
  shiftUnicode: [0, 1, 2, 3].map(q => ({ seed: 91733, q, agencies: "unicode", picked: choice("portable", 91733).shift(unicodeAgencies, q, "S", q % 5, "hlt").map(x => x.id) })),
  roster: evRoster, unicodeRoster, agencies, unicodeAgencies
};
// Schedule: sizes, ties, and comparator trace versus native sort under this runtime.
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const scheduleSizes = [0, 1, 2, 3, 7, 10, 32, 63, 64, 65].map(n => {
  const xs = Array.from({ length: n }, (_, i) => ({ id: `i${i}`, v: (i * 37 % 11) - 5 }));
  const before = JSON.stringify(xs);
  const ascending = tryRun(() => schedule(xs, (a, b) => a.v - b.v).map(x => x.id));
  return { n, ascending, equal: tryRun(() => schedule(xs, () => 0).map(x => x.id)), copyUnchanged: before === JSON.stringify(xs), equalStable: tryRun(() => schedule(xs, () => 0).map(x => x.id).join(",") === xs.map(x => x.id).join(",")) };
});
function comparator(mode, rngState) {
  let rng = mulberry32(rngState), draws = 0, calls = 0;
  let cmp;
  if (mode === "asc") cmp = (a, b) => a.v - b.v;
  else if (mode === "desc") cmp = (a, b) => b.v - a.v;
  else if (mode === "equal") cmp = () => 0;
  else if (mode === "skew") cmp = (a, b) => (b.skep * (draws++, rng())) - (a.skep * (draws++, rng()));
  else cmp = () => (draws++, rng()) - .5;
  return { cmp: (a, b) => (calls++, cmp(a, b)), stats: () => ({ calls, draws }), reset: () => { rng = mulberry32(rngState); calls = 0; draws = 0; } };
}
const scheduleCases = [];
for (const [size, mode] of [[2, "asc"], [3, "desc"], [7, "asc"], [7, "equal"], [7, "skew"], [16, "skew"], [32, "skew"], [63, "skew"], [17, "mixed"]]) {
  const items = Array.from({ length: size }, (_, i) => ({ id: `id${i}`, v: (i * 17 % 9) - 4, skep: [.5, .25, .9, .2, .4, .7][i % 6] }));
  const modeUse = mode === "mixed" ? "skew" : mode;
  const a = comparator(modeUse, 91733 + size);
  const sched = schedule(items, a.cmp);
  const schedStats = a.stats();
  a.reset();
  const native = items.slice().sort(a.cmp);
  const nativeStats = a.stats();
  scheduleCases.push({ size, mode: modeUse, schedule: sched.map(x => x.id), native: native.map(x => x.id), scheduleStats: schedStats, nativeStats, resultMatch: JSON.stringify(sched.map(x => x.id)) === JSON.stringify(native.map(x => x.id)), callsMatch: schedStats.calls === nativeStats.calls, drawsMatch: schedStats.draws === nativeStats.draws, stableEqual: sched.every((x, i) => x.id === items[i].id) });
}
// Raw legacy random comparator versus schedule for the actual CH12-like roster.
const legacyRosters = [
  { name: "roster7", xs: [{ id: "J1", skep: .15 }, { id: "J2", skep: .05 }, { id: "J3", skep: .22 }, { id: "J4", skep: .61 }, { id: "J5", skep: .35 }, { id: "J6", skep: .48 }, { id: "J7", skep: .27 }] },
  { name: "pairs", xs: [{ id: "a", skep: .5 }, { id: "b", skep: .5 }, { id: "c", skep: .25 }, { id: "d", skep: .25 }] },
  { name: "desc", xs: Array.from({ length: 12 }, (_, i) => ({ id: `x${i}`, skep: 1 - i * .07 })) }
];
const legacyCases = [];
for (const { name, xs } of legacyRosters) for (const seed of [91733, 41317]) for (const q of [0, 3, 14]) {
  let draws = 0, rng = mulberry32(seed ^ q);
  const sched = schedule(xs, (a, b) => b.skep * (draws++, rng()) - a.skep * (draws++, rng()))[0].id;
  const schedDraws = draws;
  draws = 0; rng = mulberry32(seed ^ q);
  const raw = xs.slice().sort((a, b) => b.skep * (draws++, rng()) - a.skep * (draws++, rng()))[0].id;
  const rawDraws = draws;
  legacyCases.push({ name, seed, q, schedule: sched, raw, scheduleDraws: schedDraws, rawDraws, resultMatch: sched === raw, drawsMatch: schedDraws === rawDraws });
}
const browserScheduleCases = [
  { n: 2, cmp: "asc" }, { n: 7, cmp: "equal" }, { n: 7, cmp: "desc" }, { n: 16, cmp: "mixed" }
].map(({ n, cmp }) => ({ n, cmp, items: Array.from({ length: n }, (_, i) => ({ id: `s${i}`, v: (i * 17 % 9) - 4 })), expected: schedule(Array.from({ length: n }, (_, i) => ({ id: `s${i}`, v: (i * 17 % 9) - 4 })), cmp === "asc" ? (a, b) => a.v - b.v : cmp === "desc" ? (a, b) => b.v - a.v : cmp === "equal" ? () => 0 : (a, b) => ((b.v * 31 + 7) % 13) - ((a.v * 31 + 7) % 13)).map(x => x.id) }));
writeJson(out, {
  runtime: { node: process.version, v8: process.versions.v8, platform: process.platform, arch: process.arch },
  canonical: { canonicalOrder, selected, selectedReversed, canonical },
  duplicates: duplicateIdTests, invalidWeights, zeroWeight, countCases, immutable, weirdResults,
  invalidTotals, ticketChecks, boundaryTargets, syntheticBoundaries,
  keyVectors, eventIdentity, browserVectors,
  schedule: { scheduleSizes, scheduleCases, legacyCases, browserScheduleCases }
});
console.log("selection", process.version, "canonical", canonical, "ticketMatch", ticketChecks.every(t => t.samplesMatch), "legacyMismatch", legacyCases.filter(c => !c.resultMatch || !c.drawsMatch).length);
