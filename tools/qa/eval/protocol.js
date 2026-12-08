"use strict";
// Blind pairwise protocol for AI judges and detectors.
//
// A judge sees two images and one question. It never sees an item id, a kind, a label, a file name that says what is inside, or the other orientation.
// Every item is shown in both orders; trials are shuffled with a seeded generator; optional repeats of the same order measure repeatability.
// Position-bias definitions follow the three properties named in "Judging the Judges: A Systematic Study of Position Bias in LLM-as-a-Judge"
// (https://arxiv.org/abs/2406.07791): repetitional consistency, positional consistency and positional fairness. The formulas here are this
// repository's own simple counterparts, stated in the code, not a reproduction of the paper's exact scores.
//
// item = { id, kind, a:{file}, b:{file}, truth, question }
//   kind  "defect"     one side has an injected or known defect; truth is "a" or "b" (the clean side)
//         "identical"  the same image twice; truth "same"
//         "legit"      two different designs that are both acceptable (another workspace, another layout); truth "same" (no defect difference)
//         "known-good" two known-good renderings of one design state; truth "same"
//         "ambiguous"  a difference that people could reasonably disagree about; truth "either" (reported, never scored as right or wrong)
const fs = require("node:fs");
const path = require("node:path");
const S = require("./stats");

const KINDS = ["defect", "identical", "legit", "known-good", "ambiguous"];
const CHOICES = ["first", "second", "same", "uncertain"];

function validateItems(items) {
  const ids = new Set(), problems = [];
  for (const it of items) {
    if (!it || typeof it.id !== "string" || !it.id) { problems.push("item without id"); continue; }
    if (ids.has(it.id)) problems.push("duplicate item id " + it.id); ids.add(it.id);
    if (!KINDS.includes(it.kind)) problems.push(it.id + ": unknown kind " + it.kind);
    if (!it.a || !it.b || !it.a.file || !it.b.file) problems.push(it.id + ": images missing");
    else for (const side of [it.a, it.b]) if (!fs.existsSync(side.file)) problems.push(it.id + ": image not found");
    const want = it.kind === "defect" ? ["a", "b"] : it.kind === "ambiguous" ? ["either"] : ["same"];
    if (!want.includes(it.truth)) problems.push(it.id + ": truth " + it.truth + " is not valid for kind " + it.kind);
    if (typeof it.question !== "string" || !it.question.trim()) problems.push(it.id + ": question missing");
  }
  return problems;
}

/** Shuffled trial list: every item in both orders, `repeats` times each. */
function schedule(items, { seed = 1, repeats = 1 } = {}) {
  const problems = validateItems(items);
  if (problems.length) throw Error("Invalid pairwise items: " + problems.slice(0, 5).join("; "));
  if (!Number.isInteger(repeats) || repeats < 1 || repeats > 5) throw Error("repeats must be 1 to 5");
  const base = [];
  for (const it of items) for (const orientation of ["ab", "ba"]) for (let repeat = 0; repeat < repeats; repeat++) base.push({ itemId: it.id, orientation, repeat });
  return S.shuffle(base, S.rng(seed)).map((t, i) => ({ trial: i, ...t }));
}

/** The only thing a judge receives. Blind copies get trial-unique names so a file name can reveal neither the kind nor that two sides are the same. */
function present(item, trial, blindDir) {
  const first = trial.orientation === "ab" ? item.a : item.b, second = trial.orientation === "ab" ? item.b : item.a;
  fs.mkdirSync(blindDir, { recursive: true });
  const copy = (side, n) => { const target = path.join(blindDir, "t" + trial.trial + "-" + n + ".png"); fs.copyFileSync(side.file, target); return target; };
  return { first: { file: copy(first, 1) }, second: { file: copy(second, 2) }, question: item.question };
}

function normalise(raw) {
  if (!raw || typeof raw !== "object" || !CHOICES.includes(raw.choice)) return { choice: "invalid", region: "" };
  return { choice: raw.choice, region: typeof raw.region === "string" ? raw.region.slice(0, 200) : "" };
}
const toItemSpace = (choice, orientation) => choice === "first" ? (orientation === "ab" ? "a" : "b") : choice === "second" ? (orientation === "ab" ? "b" : "a") : choice;

/** Run a judge over the blind schedule. judge(input) -> {choice, region?}; exceptions become "invalid", never a pass. */
async function run({ items, judge, seed = 1, repeats = 1, blindDir, onTrial }) {
  const byId = new Map(items.map(i => [i.id, i])), trials = schedule(items, { seed, repeats }), rows = [];
  for (const t of trials) {
    const item = byId.get(t.itemId), input = present(item, t, blindDir);
    let result;
    try { result = normalise(await judge(input)); } catch (error) { result = { choice: "invalid", region: "", error: String(error.message).slice(0, 120) }; }
    const row = { ...t, kind: item.kind, truth: item.truth, raw: result.choice, mapped: toItemSpace(result.choice, t.orientation), region: result.region };
    rows.push(row); if (onTrial) onTrial(row);
  }
  return { seed, repeats, expected: trials.length, rows };
}

const decisive = r => r.mapped === "a" || r.mapped === "b";
const abstained = r => r.mapped === "uncertain" || r.mapped === "invalid";

/** Metrics over the rows of one run. Abstentions count as not correct in `accuracy` and are excluded in `accuracyWhenDecisive`. */
function analyse(run) {
  const rows = run.rows, out = { trials: rows.length, expected: run.expected, complete: rows.length === run.expected, perKind: {} };
  for (const kind of KINDS) {
    const k = rows.filter(r => r.kind === kind), n = k.length;
    if (!n) continue;
    const entry = { trials: n, items: new Set(k.map(r => r.itemId)).size, abstentions: k.filter(abstained).length, invalid: k.filter(r => r.mapped === "invalid").length };
    entry.abstentionRate = S.ratio(entry.abstentions, n); entry.abstentionInterval = S.wilson(entry.abstentions, n);
    if (kind === "defect") {
      const right = k.filter(r => r.mapped === r.truth).length, wrongSide = k.filter(r => decisive(r) && r.mapped !== r.truth).length, same = k.filter(r => r.mapped === "same").length, dec = k.filter(decisive).length;
      Object.assign(entry, { correct: right, wrongSide, saidSame: same, accuracy: S.ratio(right, n), accuracyInterval: S.wilson(right, n), accuracyWhenDecisive: S.ratio(right, dec), accuracyWhenDecisiveInterval: S.wilson(right, dec) });
    } else if (kind === "ambiguous") {
      entry.answers = Object.fromEntries(["a", "b", "same", "uncertain", "invalid"].map(c => [c, k.filter(r => r.mapped === c).length]));
    } else {
      const pref = k.filter(decisive).length;
      Object.assign(entry, { falsePreferences: pref, falsePreferenceRate: S.ratio(pref, n), falsePreferenceInterval: S.wilson(pref, n), falsePreferenceUpper: S.upperBound(pref, n), correctSame: k.filter(r => r.mapped === "same").length });
    }
    out.perKind[kind] = entry;
  }
  // positional fairness: with every item shown in both orders, a judge that reads content has no reason to favour the first slot
  const pickable = rows.filter(r => r.raw === "first" || r.raw === "second" ).filter(r => r.kind !== "ambiguous");
  const firstPicks = pickable.filter(r => r.raw === "first").length;
  out.position = { decisiveTrials: pickable.length, firstPicks, firstRate: S.ratio(firstPicks, pickable.length), firstInterval: S.wilson(firstPicks, pickable.length),
    bias: pickable.length ? +(firstPicks / pickable.length - 0.5).toFixed(4) : null, pValue: pickable.length ? S.binomTest(firstPicks, pickable.length, 0.5) : null };
  // positional consistency: same underlying answer when the order is reversed (per item, first repeat of each order)
  const byItem = new Map();
  for (const r of rows) { const e = byItem.get(r.itemId) || {}; e[r.orientation] = e[r.orientation] || r; byItem.set(r.itemId, e); }
  const both = [...byItem.values()].filter(e => e.ab && e.ba), agree = both.filter(e => e.ab.mapped === e.ba.mapped).length;
  const bothDecisive = both.filter(e => decisive(e.ab) && decisive(e.ba)), consistent = bothDecisive.filter(e => e.ab.mapped === e.ba.mapped).length;
  out.consistency = { items: both.length, orientationAgreement: S.ratio(agree, both.length), orientationAgreementInterval: S.wilson(agree, both.length),
    decisiveItems: bothDecisive.length, positionalConsistency: S.ratio(consistent, bothDecisive.length), positionalConsistencyInterval: S.wilson(consistent, bothDecisive.length) };
  // repetitional consistency: the same order asked again gives the same raw answer
  const groups = new Map();
  for (const r of rows) { const key = r.itemId + "|" + r.orientation; groups.set(key, [...(groups.get(key) || []), r.raw]); }
  const repeated = [...groups.values()].filter(g => g.length > 1), stable = repeated.filter(g => g.every(x => x === g[0])).length;
  out.repeatability = { groups: repeated.length, stable, rate: S.ratio(stable, repeated.length), interval: S.wilson(stable, repeated.length) };
  return out;
}

const DEFAULT_POLICY = { minDefect: 20, minControl: 10, accuracyFloor: 0.8, identicalCeiling: 0.1, legitCeiling: 0.2, consistencyFloor: 0.8,
  maxBias: 0.1, biasAlpha: 0.01, repeatFloor: 0.95, abstentionCeiling: 0.3, invalidCeiling: 0.05 };

/** A verdict that fails closed: only "reliable-for-triage" lets anything through, and it is scoped to this model, dataset and question. */
function verdict(analysis, policy = {}) {
  const P = { ...DEFAULT_POLICY, ...policy }, checks = [];
  const add = (name, status, detail) => checks.push({ name, status, detail });
  const k = analysis.perKind, d = k.defect, id = k.identical, lg = k.legit, kg = k["known-good"];
  add("complete", analysis.complete ? "pass" : "fail", analysis.trials + "/" + analysis.expected + " trials");
  const invalid = Object.values(k).reduce((s, e) => s + e.invalid, 0);
  add("invalid-answers", analysis.trials && invalid / analysis.trials <= P.invalidCeiling ? "pass" : "fail", invalid + " invalid of " + analysis.trials);
  // lower-bound criteria: pass if the interval clears the floor, fail (evidence of unreliability) if the whole interval is below it, else insufficient
  const floor = (name, entry, key, interval, limit, min, items) => {
    if (!entry || entry.items < min) return add(name, "insufficient", (entry ? entry.items : 0) + " items, " + min + " needed");
    const iv = interval; if (!iv) return add(name, "insufficient", "no data");
    add(name, iv[0] >= limit ? "pass" : iv[1] < limit ? "fail" : "insufficient", key + " " + iv.join("-") + " against " + limit);
  };
  const ceiling = (name, entry, upper, lower, limit, min) => {
    if (!entry || entry.items < min) return add(name, "insufficient", (entry ? entry.items : 0) + " items, " + min + " needed");
    add(name, upper <= limit ? "pass" : lower > limit ? "fail" : "insufficient", "interval " + lower + "-" + upper + " against " + limit);
  };
  floor("defect-accuracy", d, "accuracy", d && d.accuracyInterval, P.accuracyFloor, P.minDefect);
  if (d && d.items >= P.minDefect) add("defect-abstention", d.abstentionRate <= P.abstentionCeiling ? "pass" : "fail", "abstains on " + d.abstentionRate);
  for (const [name, e] of [["identical-control", id], ["legit-difference", lg], ["known-good", kg]]) {
    if (!e && name !== "identical-control") continue;
    const lim = name === "identical-control" ? P.identicalCeiling : P.legitCeiling;
    ceiling(name, e, e && e.falsePreferenceInterval && e.falsePreferenceInterval[1], e && e.falsePreferenceInterval && e.falsePreferenceInterval[0], lim, P.minControl);
  }
  const c = analysis.consistency;
  if (c.decisiveItems >= P.minDefect / 2) add("positional-consistency", c.positionalConsistencyInterval[0] >= P.consistencyFloor ? "pass" : c.positionalConsistencyInterval[1] < P.consistencyFloor ? "fail" : "insufficient", "consistency " + c.positionalConsistencyInterval.join("-"));
  else add("positional-consistency", "insufficient", c.decisiveItems + " decisive items");
  const p = analysis.position;
  if (p.decisiveTrials >= 20) add("positional-fairness", p.pValue < P.biasAlpha && Math.abs(p.bias) > P.maxBias ? "fail" : Math.abs(p.bias) <= P.maxBias ? "pass" : "insufficient", "first-slot rate " + p.firstRate + " (p=" + p.pValue + ")");
  else add("positional-fairness", "insufficient", p.decisiveTrials + " decisive trials");
  if (analysis.repeatability.groups) add("repeatability", analysis.repeatability.rate >= P.repeatFloor ? "pass" : "fail", "stable " + analysis.repeatability.rate);
  else add("repeatability", "insufficient", "no repeated trials; run with repeats >= 2");
  const failed = checks.filter(x => x.status === "fail"), thin = checks.filter(x => x.status === "insufficient");
  return { verdict: failed.length ? "unreliable" : thin.length ? "insufficient-evidence" : "reliable-for-triage", scope: "this judge, dataset and question only; not a calibrated probability", checks, failed: failed.map(x => x.name), insufficient: thin.map(x => x.name) };
}

module.exports = { KINDS, CHOICES, schedule, present, run, analyse, verdict, validateItems, normalise, toItemSpace, DEFAULT_POLICY };
