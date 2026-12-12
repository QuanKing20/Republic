"use strict";
// Pure comparison-group bookkeeping for the independent critic benchmark.
//
// A group is a set of related views of one design family with an expectation that was written from the design's
// provenance (a named controlled mutation, a repair, a reload, a second width), never from the critic's own answer.
// The group is correct only when every view meets its expectation, so one defective related view cannot be hidden by
// a clean sibling. Revision pinning, duplicate-id, group and image leakage and the zero-failure bound follow the
// integrity rules proposed in PR #188; this module adds one rule PR #188 does not have: a design that appears in both
// partitions is reported as leakage, because a screen family is the unit that a threshold can be fitted to.
//
// Nothing here reads a file or calls a model.

const DECISIONS = ["accept", "revise", "reject", "abstain"];
const EXPECTATIONS = ["accept", "not-accept", "revise", "reject", "abstain", "equal"];
const PARTITIONS = ["development", "holdout"];
const RELATIONS = ["identical", "same-design-other-width", "same-institution-other-state", "other-institution", "unknown"];
const WINNERS = ["a", "b", "tie", "abstain"];
const HEX40 = /^[a-f0-9]{40}$/;
const HEX64 = /^[a-f0-9]{64}$/;

const designOf = v => String((v && (v.designId || v.screen)) || "");

// What kind of comparison is this? Asked before any winner, because two different institutions have no shared
// quality question. "unknown" is not a guess: missing identity is answered with "unknown".
function relationOf(a, b) {
  if (!a || !b || !designOf(a) || !designOf(b)) return "unknown";
  if (designOf(a) !== designOf(b)) return "other-institution";
  if (a.variant === b.variant && a.width === b.width) return "identical";
  if (a.variant === b.variant) return "same-design-other-width";
  return "same-institution-other-state";
}

// A winner is only meaningful when both views answer the same question. For an identical view or one design at two
// widths, any winner is a position artifact; for two institutions, "incomparable" is the only honest answer.
function relationPolicy(relation) {
  if (relation === "identical" || relation === "same-design-other-width")
    return { comparable: true, winnerMeaningful: false, allowed: ["tie", "abstain"] };
  if (relation === "same-institution-other-state")
    return { comparable: true, winnerMeaningful: true, allowed: WINNERS };
  return { comparable: false, winnerMeaningful: false, allowed: ["abstain"] };
}

function meetsExpectation(decision, expect, reference) {
  if (expect === "equal") return decision === reference;
  if (expect === "not-accept") return decision !== "accept";
  return decision === expect;
}

// findings carry a numeric value and a human threshold string. The margin is the distance to the nearest limit,
// normalised so that 0 means "on the line" and 1 means "one full limit away". Unparsed thresholds give null.
function marginOf(value, threshold) {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  const t = String(threshold == null ? "" : threshold);
  const nums = (t.match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
  if (!nums.length) return null;
  if (/^\s*>=?/.test(t)) return nums[0] === 0 ? (value > 0 ? 0 : 1) : value / nums[0] - 1;
  if (/^\s*<=?/.test(t)) return nums[0] === 0 ? (value === 0 ? 1 : -1) : 1 - value / nums[0];
  // A range limit is measured as a fractional distance to its nearer edge, the same unit as >= and <=. Dividing by
  // the band width instead made a comfortable 0.87 in [0.35, 8] look like a 0.07 margin and flagged every screen.
  const range = t.match(/^\s*(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)/);
  if (range) {
    const [lo, hi] = [Number(range[1]), Number(range[2])];
    const below = lo > 0 ? (value - lo) / lo : (value >= lo ? 1 : -1);
    const above = hi > 0 ? (hi - value) / hi : (value <= hi ? 1 : -1);
    return Math.min(below, above);
  }
  // "0 clipped regions", "0 obscured controls": the limit is zero.
  return value === 0 ? 1 : -1;
}

// Smallest margin among measured pass findings. Two failures reject, so a measured pass that sits on its limit is
// the case most likely to flip into a false approval.
function nearestMargin(findings) {
  const rows = (Array.isArray(findings) ? findings : [])
    .filter(f => f && f.status === "pass")
    .map(f => ({ id: f.id, value: f.value, threshold: f.threshold, margin: marginOf(f.value, f.threshold) }))
    .filter(f => f.margin != null)
    .sort((a, b) => a.margin - b.margin);
  return rows.length ? rows[0] : null;
}

// A controlled mutation must produce the failure mode it is named for. The News `repeat` variant cloned cards a
// newspaper does not have, and the Press `clip` variant squeezed a container whose own clipping the detector does not
// read, so both captures were scored as defect-free screens. Both are defects in the evidence, not false approvals.
const MUTATIONS = {
  clip: { shows: "a clipped region", test: e => (e.clipped || []).length > 0 },
  flat: { shows: "a heading below the 1.6x floor", test: e => !!(e.headingSize && e.bodySize && e.headingSize / e.bodySize < 1.6) },
  focal: { shows: "three competing focal blocks", test: e => (e.loud || 0) >= 3 },
  generic: { shows: "a generic-dashboard score at or above 0.70", test: e => (e.genericScore || 0) >= 0.7 },
  repeat: { shows: "a block repeated three times", test: e => (e.maxRepeat || 1) >= 3 },
};

function mutationCheck(variant, evidence) {
  const m = MUTATIONS[String(variant || "")];
  if (!m) return { applicable: false };
  const ok = !!(evidence && m.test(evidence));
  return { applicable: true, ok, variant, reason: ok ? "mutation measured" : "variant claims " + m.shows + " but it was not measured" };
}

// revision: the exact 40-hex commit the evidence came from.
// groups: [{id, family, partition, relation, expectVision, views:[{id, viewId?, screen, designId?, variant, width,
//           imageHash, decision, revision, expect, reference?}]}]
function reviewGroups(revision, groups, opts = {}) {
  const errors = [], warnings = [];
  for (const e of opts.evidenceErrors || []) errors.push(typeof e === "string" ? e : e.message || String(e));
  const seenIds = new Set(), seenGroups = new Set(), partitionOfGroup = new Map(), partitionOfImage = new Map();
  const captureGroups = new Map(), imagePartitions = new Map();
  const designPartitions = new Map();
  if (!HEX40.test(revision || "")) errors.push("exact 40-hex revision required");
  const list = Array.isArray(groups) ? groups : [];
  if (!list.length) return { status: "unmeasured", errors: ["no groups"], warnings, groups: [], summary: null, byFamily: {} };

  const out = [];
  for (const g of list) {
    const gid = String((g && g.id) || "");
    const local = [];
    if (!gid) { errors.push("group without id"); continue; }
    if (seenGroups.has(gid)) errors.push("duplicate group id: " + gid);
    seenGroups.add(gid);
    if (!PARTITIONS.includes(g.partition)) errors.push("unknown partition: " + gid);
    if (g.relation != null && !RELATIONS.includes(g.relation)) errors.push("unknown relation: " + gid);
    const views = Array.isArray(g.views) ? g.views : [];
    if (views.length < 2) errors.push("group needs at least two views: " + gid);
    // A capture id must be unique inside its group. Across groups a clean screen is reused on purpose (a defect pair,
    // a repair pair and a cross-institution pair refer to the same measurement), so reuse is reported separately as a
    // limit on independence, not as a duplicate sample.
    const seenInGroup = new Set();
    const reference = views.find(v => v && (v.reference || (v.expect === "accept" && views.some(o => o.expect === "equal")) ||
      (v.expect === "not-accept" && views.some(o => o.expect === "equal"))));
    for (const v of views) {
      if (!v || !v.id) { errors.push("view without id in " + gid); continue; }
      if (seenInGroup.has(v.id)) errors.push("duplicate view id: " + v.id);
      seenInGroup.add(v.id);
      seenIds.add(v.id);
      captureGroups.set(v.id, (captureGroups.get(v.id) || new Set()).add(gid));
      if (v.revision !== revision) errors.push("revision mismatch: " + v.id);
      if (!HEX64.test(v.imageHash || "")) errors.push("image hash required: " + v.id);
      if (!DECISIONS.includes(v.decision)) errors.push("unknown decision: " + v.id);
      if (!EXPECTATIONS.includes(v.expect)) errors.push("unknown expectation: " + v.id);
      if (v.partition !== g.partition) errors.push("view partition differs from group: " + v.id);
      if (partitionOfImage.has(v.imageHash) && partitionOfImage.get(v.imageHash) !== g.partition)
        errors.push("image appears in both partitions: " + v.id);
      partitionOfImage.set(v.imageHash, g.partition);
      if (!imagePartitions.has(v.imageHash)) imagePartitions.set(v.imageHash, new Set());
      imagePartitions.get(v.imageHash).add(gid);
      const d = designOf(v);
      if (d) {
        if (!designPartitions.has(d)) designPartitions.set(d, new Set());
        designPartitions.get(d).add(g.partition);
      }
      if (views.length && g.relation) {
        const other = views.find(o => o && o.id !== v.id);
        if (other && relationOf(v, other) !== g.relation) warnings.push("declared relation does not match views: " + gid);
      }
      // A claimed variant that changes nothing is not evidence. The News `repeat` mutation cloned `.c` cards on a
      // newspaper with none, produced a byte-identical page and was scored as a clean screen: that is a defect in
      // the evidence, and it must not be reported as a false approval.
      if (g.relation === "same-institution-other-state" && views.some(o => o && o.id !== v.id && o.imageHash === v.imageHash))
        errors.push("variant produced no visible change: " + v.id);
      local.push(v);
    }
    if (partitionOfGroup.has(g.partition)) partitionOfGroup.get(g.partition).push(gid);
    else partitionOfGroup.set(g.partition, [gid]);

    const refDecision = reference ? reference.decision : null;
    const violated = local.filter(v => !meetsExpectation(v.decision, v.expect, refDecision)).map(v => v.id);
    const abstained = local.filter(v => v.decision === "abstain" && v.expect !== "abstain").map(v => v.id);
    const outcome = violated.length ? "incorrect" : abstained.length ? "abstain" : "correct";
    out.push({ id: gid, family: g.family || "other", partition: g.partition, relation: g.relation || null,
      kind: g.kind || null, expectVision: g.expectVision || null, views: local.map(v => ({ id: v.id, screen: v.screen,
        variant: v.variant, width: v.width, imageHash: v.imageHash, decision: v.decision, expect: v.expect })),
      outcome, violated, abstained: abstained, decisions: local.map(v => v.decision) });
  }

  for (const [design, parts] of designPartitions) if (parts.size > 1)
    warnings.push("design in two partitions: " + design);
  const shared = [...captureGroups].filter(([, gs]) => gs.size > 1).map(([id, gs]) => ({ id, groups: [...gs] }));
  if (shared.length) warnings.push("captures shared by several groups, so those groups are not independent: "
    + shared.map(s => s.id + "(" + s.groups.length + ")").join(", "));
  // The same bytes in two groups is the case an exact-hash leakage test should catch and #188 did not: one measurement
  // counted twice. Two captures of the same page state have different ids and the same hash, so this is reported.
  const reused = [...imagePartitions].filter(([, gs]) => gs.size > 1).map(([h, gs]) => ({ hash: h.slice(0, 12), groups: [...gs] }));
  if (reused.length) warnings.push("same image used by several groups: " + reused.map(r => r.hash + "(" + r.groups.length + ")").join(", "));

  const byFamily = {};
  for (const row of out) {
    const f = byFamily[row.family] || (byFamily[row.family] = { groups: 0, correct: 0, incorrect: 0, abstain: 0 });
    f.groups++;
    f[row.outcome]++;
  }
  const holdout = out.filter(r => r.partition === "holdout");
  const tally = rows => rows.reduce((a, r) => (a[r.outcome]++, a), { correct: 0, incorrect: 0, abstain: 0 });
  const total = tally(out), held = tally(holdout);
  const n = holdout.length;
  const clean = !errors.length && n > 0 && held.correct === n;
  return {
    status: errors.length ? "invalid" : "measured",
    errors, warnings, sharedViews: shared, groups: out, byFamily,
    summary: {
      groups: out.length, correct: total.correct, incorrect: total.incorrect, abstain: total.abstain,
      accuracy: out.length ? Math.round((total.correct / out.length) * 1000) / 1000 : null,
      abstentionRate: out.length ? Math.round((total.abstain / out.length) * 1000) / 1000 : null,
      holdoutGroups: n, holdoutCorrect: held.correct, holdoutIncorrect: held.incorrect, holdoutAbstain: held.abstain,
      zeroFailureUpper95: clean ? 1 - Math.pow(0.05, 1 / n) : null,
      target: opts.target || 40, remaining: Math.max(0, (opts.target || 40) - out.length),
    },
  };
}

// Comparison answers from a vision model. Each pair is shown in both orders; the identity must survive the reversal.
// A winner on a non-comparable relation is a policy violation, not a preference.
function parseRelationAnswer(text, opts = {}) {
  if (typeof text !== "string") return { ok: false, error: "empty answer" };
  let s = text.trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  const a = s.indexOf("{"), b = s.lastIndexOf("}");
  if (a >= 0 && b > a) s = s.slice(a, b + 1);
  let o;
  try { o = JSON.parse(s); } catch (e) { return { ok: false, error: "invalid JSON: " + e.message }; }
  const winner = String(o.winner || "").toLowerCase();
  if (!WINNERS.includes(winner)) return { ok: false, error: "winner not A/B/tie/abstain" };
  const confidence = Number(o.confidence);
  if (!Number.isFinite(confidence) || confidence < 0 || confidence > 1) return { ok: false, error: "confidence out of range" };
  let relation = null;
  if (opts.requireRelation) {
    relation = String(o.relation || "").toLowerCase();
    if (!RELATIONS.includes(relation)) return { ok: false, error: "relation not declared" };
  }
  const reasons = Array.isArray(o.reasons) ? o.reasons.filter(r => typeof r === "string").slice(0, 4) : [];
  const decidingFact = typeof o.decidingFact === "string" ? o.decidingFact.slice(0, 200) : null;
  const policy = relation ? relationPolicy(relation) : null;
  const policyViolation = !!(policy && !policy.allowed.includes(winner));
  return { ok: true, winner, confidence, reasons, decidingFact, relation, policyViolation };
}

// pairs: [{id, family, relation, expected: "winner:<viewId>"|"tie"|"abstain"|"tie-or-abstain", runs:[{order:[a,b], answer}]}]
function reviewComparisons(revision, pairs, opts = {}) {
  const errors = [], rows = [];
  if (!HEX40.test(revision || "")) errors.push("exact 40-hex revision required");
  for (const p of Array.isArray(pairs) ? pairs : []) {
    if (!p || !p.id) { errors.push("pair without id"); continue; }
    const policy = relationPolicy(p.relation || "unknown");
    const used = p.runs.filter(r => r.answer && r.answer.ok);
    const identities = used.map(r => {
      const w = String(r.answer.winner);
      if (w === "tie" || w === "abstain") return w;
      return w === "a" ? r.order[0] : r.order[1];
    });
    const consistent = identities.length === p.runs.length && used.length >= 2
      ? identities.every(x => x === identities[0]) : null;
    const identity = consistent ? identities[0] : null;
    const expected = p.expected || "tie-or-abstain";
    const met = expected === "tie-or-abstain" ? (identity === "tie" || identity === "abstain")
      : identity === expected;
    const violations = used.filter(r => relationOfRunViolation(r.answer, p.relation)).length;
    rows.push({ id: p.id, family: p.family || "other", relation: p.relation || "unknown", expected,
      comparable: policy.comparable, runs: p.runs.length, answered: used.length,
      abstained: p.runs.length - used.length, identities, consistent, identity, met, policyViolations: violations });
  }
  const total = rows.length;
  const answered = rows.filter(r => r.answered > 0).length;
  const abstainedPairs = rows.filter(r => r.identity === "abstain" || r.answered === 0).length;
  return {
    status: errors.length ? "invalid" : total ? "measured" : "unmeasured", errors, pairs: rows,
    summary: { pairs: total, met: rows.filter(r => r.met).length, consistent: rows.filter(r => r.consistent === true).length,
      inconsistent: rows.filter(r => r.consistent === false).length, abstainedPairs,
      policyViolations: rows.reduce((a, r) => a + r.policyViolations, 0),
      accuracy: total ? Math.round((rows.filter(r => r.met).length / total) * 1000) / 1000 : null },
  };
}

function relationOfRunViolation(answer, relation) {
  if (!answer || !answer.ok) return false;
  const policy = relationPolicy(relation || "unknown");
  if (!answer.winner) return false;
  return !policy.allowed.includes(String(answer.winner));
}

module.exports = {
  DECISIONS, EXPECTATIONS, PARTITIONS, RELATIONS, WINNERS, MUTATIONS,
  relationOf, relationPolicy, meetsExpectation, marginOf, nearestMargin, mutationCheck,
  reviewGroups, parseRelationAnswer, reviewComparisons,
};
