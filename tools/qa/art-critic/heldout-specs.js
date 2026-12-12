"use strict";
// Batch specifications for the held-out comparison benchmark, and the prompt texts under test.
//
// A spec is data: capture ids, the screen each one draws, the groups, and the expectation each view carries. The
// expectation comes from provenance (a named mutation, its repair, a reload, a second width), never from the critic's
// answer and never from an owner label. Batch 1 is frozen and kept here so its evidence stays reproducible.

const factsOf = c => {
  const e = c.evidence || {};
  const head = e.headingSize && e.bodySize ? (e.headingSize / e.bodySize).toFixed(2) + "x" : "n/a";
  const contrast = e.contrast && e.contrast.bodyMin ? e.contrast.bodyMin.toFixed(2) : "?";
  return `${c.variant} at ${c.width}px: body ${e.bodySize || "?"}px, heading ${e.headingSize || "?"}px (${head}), body contrast ${contrast}:1, text ${e.textChars || 0} chars, density ${e.density ? e.density.toFixed(2) : "?"} chars/1000px2, component types ${e.components || 0}, identical blocks at most ${e.maxRepeat || 1}, clipped regions ${(e.clipped || []).length}, generic-dashboard score ${e.genericScore == null ? "?" : e.genericScore}`;
};

const RELATION_RULES = `Step 1. Name the relation between the two images:
- "identical": the same design and the same content.
- "same-design-other-width": one design shown at two window widths.
- "same-institution-other-state": one workspace, different content state or design variant.
- "other-institution": two different workspaces.
- "unknown": you cannot tell.
Two different workspaces have no shared quality question: for "other-institution" or "unknown" the winner must be "abstain" and the reasons must say "incomparable". For "identical" or "same-design-other-width" the winner must be "tie".`;

const QUALITY_RULES = `Step 2. Only for "same-institution-other-state", choose the screen that better fits the workspace: a clear lead record, one subject that wins, real repetition avoided, and structure that belongs to this institution. A polished layout from another institution is not a fit. Do not reward more data or a busier page. Do not assume an owner preference.`;

const SWAP_AND_UNCERTAINTY = `Step 3. Before you answer, check yourself:
- If the images were swapped, would you choose the same screen? If not, answer "tie" with confidence 0.5 or lower.
- Call two screens "identical" only when the design and the content are the same. A different heading size, a different number of components or a different number of clipped regions means they are not identical.
- If a measured fact crosses a limit (a clipped region above zero, more than two identical blocks, a generic-dashboard score at or above 0.70), name the side and let that fact decide.
- If the evidence does not separate the screens, answer tie or abstain. A confident wrong answer is worse than an honest tie.`;

// The limits the rubric actually applies. The model is not asked to invent a threshold; it is asked to read these.
const LIMITS = [
  { id: "heading ratio", read: c => c.evidence.headingSize && c.evidence.bodySize ? c.evidence.headingSize / c.evidence.bodySize : null, min: 1.6, say: "fails the 1.6x heading floor", ok: "meets the 1.6x heading floor", fmt: v => v.toFixed(2) + "x" },
  { id: "body contrast", read: c => (c.evidence.contrast || {}).bodyMin, min: 4.5, say: "fails the 4.5:1 contrast floor", ok: "meets the 4.5:1 floor", fmt: v => v.toFixed(2) + ":1" },
  // The rubric counts loud blocks; the first version of this list left it out, so a focal mutation read as "no measured
  // difference" and the deterministic plan scored 5/10 on a batch whose screening was 10/10.
  { id: "competing focal blocks", read: c => c.evidence.loud == null ? 0 : c.evidence.loud, max: 2, say: "has more than two competing focal blocks", ok: "stays within two focal blocks", fmt: v => String(v) },
  { id: "clipped regions", read: c => (c.evidence.clipped || []).length, max: 0, say: "fails the zero-clip gate", ok: "meets the zero-clip gate", fmt: v => String(v) },
  { id: "identical blocks", read: c => c.evidence.maxRepeat || 1, max: 2, say: "repeats a block more than twice", ok: "no block repeats more than twice", fmt: v => String(v) },
  { id: "component types", read: c => c.evidence.components || 0, min: 3, say: "fails the three-component floor", ok: "meets the three-component floor", fmt: v => String(v) },
  { id: "generic-dashboard score", read: c => c.evidence.genericScore == null ? 0 : c.evidence.genericScore, max: 0.70, say: "fails the generic-dashboard limit", ok: "stays below the generic-dashboard limit", fmt: v => Number(v).toFixed(2) },
];
const verdictOf = (limit, v) => {
  if (v == null) return null;
  if (limit.min != null && v < limit.min) return "fail";
  if (limit.max != null && v > limit.max) return "fail";
  return "pass";
};

// A measured difference between the two images, computed in code. The 640px JPEGs that the vision model receives
// carry almost none of the difference (both are 640 wide, headings differ by a few pixels), so a prompt that only
// describes each screen lets a model call two different fact sets "identical". This block states the diff.
function diffOf(a, b) {
  const lines = [];
  let failsA = 0, failsB = 0;
  for (const limit of LIMITS) {
    const va = limit.read(a), vb = limit.read(b);
    if (va == null || vb == null) continue;
    const sa = verdictOf(limit, va), sb = verdictOf(limit, vb);
    if (sa === "fail") failsA++;
    if (sb === "fail") failsB++;
    if (limit.fmt(va) === limit.fmt(vb) && sa === sb) continue;
    const label = (v, s) => limit.fmt(v) + " (" + (s === "fail" ? limit.say : limit.ok) + ")";
    lines.push("- " + limit.id + ": A " + label(va, sa) + ", B " + label(vb, sb));
  }
  if (a.width !== b.width) lines.push("- window width: A " + a.width + "px, B " + b.width + "px (the review images are both resized to 640px)");
  const ta = (a.evidence || {}).textChars || 0, tb = (b.evidence || {}).textChars || 0;
  if (Math.abs(ta - tb) > 120) lines.push("- readable text: A " + ta + " characters, B " + tb + " characters");
  const summary = failsA === failsB ? (failsA === 0 ? "neither side fails a measured limit" : "both sides fail " + failsA + " measured limit(s)")
    : "A fails " + failsA + ", B fails " + failsB + " measured limit(s)";
  return { lines: lines.length ? lines : ["- no measured fact differs"], summary, failsA, failsB };
}

const PROMPTS = {
  // Frozen pilot prompt. It was the baseline in batch 1; it must not be edited.
  plain: ({ tab }) => `You are reviewing two screenshots of the ${tab} workspace in a government simulation. Judge design only: institutional fit, hierarchy, a clear lead record, repetition and generic-dashboard structure. A polished layout from another institution is not a fit; judge whether the content belongs to this workspace, not polish alone. Do not reward more data or a busier page. Do not assume an owner preference. If the images are identical or the evidence is not enough to choose, answer tie or abstain. Reply JSON only: {"winner":"A"|"B"|"tie"|"abstain","confidence":0.0,"reasons":["short reason","short reason"]}`,

  // Batch 1 relation-aware prompt: the facts were appended as one unlabelled block.
  grounded: ({ tab, facts }) => `You are reviewing two screenshots of workspace screens in a government simulation. The family under review is ${tab}.

${RELATION_RULES}

${QUALITY_RULES}

Measured DOM facts for each screen (not visible to the eye): ${facts || "none"}.
If the images look the same but a measured fact differs (a clipped region, a repeated block), say so and let the fact decide. If the evidence is not enough to choose, answer tie or abstain with low confidence.

Reply JSON only: {"relation":"...","winner":"A"|"B"|"tie"|"abstain","confidence":0.0,"reasons":["short reason","short reason"]}`,

  // Facts are bound to a side. Batch 1 handed both screens' facts as one string, so a model could not tell which
  // side a clipped region belonged to.
  positional: ({ tab, factsA, factsB }) => `You are reviewing two screenshots of workspace screens in a government simulation. The family under review is ${tab}.

${RELATION_RULES}

${QUALITY_RULES}

Measured DOM facts, bound to the side they belong to:
Screen A (first image): ${factsA}
Screen B (second image): ${factsB}
If the images look the same but a measured fact differs (a clipped region, a repeated block), say so and let the fact decide. If the evidence is not enough to choose, answer tie or abstain with low confidence.

Reply JSON only: {"relation":"...","winner":"A"|"B"|"tie"|"abstain","confidence":0.0,"reasons":["short reason","short reason"]}`,

  // Positional facts plus a swap self-check and an explicit limit rule. This is the candidate for the held-out run.
  strict: ({ tab, factsA, factsB }) => `You are reviewing two screenshots of workspace screens in a government simulation. The family under review is ${tab}.

${RELATION_RULES}

${QUALITY_RULES}

Measured DOM facts, bound to the side they belong to:
Screen A (first image): ${factsA}
Screen B (second image): ${factsB}

${SWAP_AND_UNCERTAINTY}

Reply JSON only: {"relation":"...","winner":"A"|"B"|"tie"|"abstain","confidence":0.0,"reasons":["short reason","short reason"]}`,

  // The measured diff is given, because the vision model cannot see a 15px heading against a 36px one in a 640px
  // copy. The limits come from the rubric; the model reads them instead of inventing one.
  diff: ({ tab, factsA, factsB, diff }) => `You are reviewing two screenshots of workspace screens in a government simulation. The family under review is ${tab}.

${RELATION_RULES}

${QUALITY_RULES}

Measured DOM facts, bound to the side they belong to:
Screen A (first image): ${factsA}
Screen B (second image): ${factsB}

Measured differences, computed from the DOM. The review images are both resized to 640px, so these are the reliable cues:
${(diff && diff.lines || ["- no measured fact differs"]).join("\n")}
Summary of the measured limits: ${(diff && diff.summary) || "unknown"}.

Decision rule: if one side fails a limit that the other passes, choose the side that passes and name the limit. If both sides fail the same number of limits, or the limits do not separate them, answer tie or abstain. Never call two different fact sets "identical".

${SWAP_AND_UNCERTAINTY}

Reply JSON only: {"relation":"...","winner":"A"|"B"|"tie"|"abstain","confidence":0.0,"reasons":["short reason","short reason"]}`,

  // The differences come first and are declared authoritative. A 4B model that reads the facts last repeats the
  // image and calls two different fact sets identical, which is what batch 1 measured. The answer must name one line
  // of the diff, so the model cannot skip the evidence.
  diff2: ({ tab, factsA, factsB, diff }) => `You are reviewing two screenshots of workspace screens in a government simulation. The family under review is ${tab}. Each screenshot is resized to 640px, so small type differences are not visible. The measured differences below are authoritative.

MEASURED DIFFERENCES (from the DOM):
${(diff && diff.lines || ["- no measured fact differs"]).join("\n")}
Summary of the measured limits: ${(diff && diff.summary) || "unknown"}.

FULL FACTS
Screen A (first image): ${factsA}
Screen B (second image): ${factsB}

${RELATION_RULES}

${QUALITY_RULES}

Decision rule, in order:
1. If one side fails a limit that the other passes, choose the side that passes and quote the difference line you used.
2. If both sides fail the same number of limits, or the differences do not separate them, answer tie or abstain.
3. Never call two screens identical when a difference is listed. A difference is listed when the heading ratio, contrast,
   clipped regions, identical blocks, component types or generic-dashboard score differ, or the window width differs.

${SWAP_AND_UNCERTAINTY}

Reply JSON only: {"relation":"...","winner":"A"|"B"|"tie"|"abstain","confidence":0.0,"decidingFact":"one difference line, or none","reasons":["short reason","short reason"]}`,
};

// Batch 1 (published as HELDOUT-BATCH-1.md). Kept verbatim; a new prompt can be tested on it because its answers are
// already known, which makes it a development set from now on.
const BATCH1 = {
  families: ["defect", "repair", "identity", "comparison"],
  partitionRule: "holdout = the design family did not inform a threshold or an evidence fix before batch 1; development = Courts and News, which did.",
  captures: {
    "office-clean-1440-a": { screen: "Office", variant: "clean", width: 1440 },
    "office-clean-1440-b": { screen: "Office", variant: "clean", width: 1440 },
    "office-clean-1920": { screen: "Office", variant: "clean", width: 1920 },
    "economy-clean": { screen: "Economy", variant: "clean", width: 1440 },
    "economy-clip": { screen: "Economy", variant: "clip", width: 1440 },
    "economy-clip-repaired": { screen: "Economy", variant: "clip-repaired", width: 1440 },
    "economy-generic": { screen: "Economy", variant: "generic", width: 1440 },
    "energy-clean": { screen: "Energy", variant: "clean", width: 1440 },
    "energy-flat": { screen: "Energy", variant: "flat", width: 1440 },
    "news-clean": { screen: "News", variant: "clean", width: 1440 },
    "news-focal": { screen: "News", variant: "focal", width: 1440 },
    "news-generic": { screen: "News", variant: "generic", width: 1440 },
    "courts-focal": { screen: "Courts", variant: "focal", width: 1440 },
    "courts-focal-repaired": { screen: "Courts", variant: "focal-repaired", width: 1440 },
  },
  groups: [
    { id: "identity-office-reload", family: "identity", partition: "holdout", relation: "identical", kind: "reload", expectVision: "tie",
      views: [{ c: "office-clean-1440-a", expect: "accept", reference: true }, { c: "office-clean-1440-b", expect: "equal" }] },
    { id: "identity-office-width", family: "identity", partition: "holdout", relation: "same-design-other-width", kind: "width", expectVision: "tie",
      views: [{ c: "office-clean-1440-a", expect: "accept", reference: true }, { c: "office-clean-1920", expect: "equal" }] },
    { id: "defect-economy-clip", family: "defect", partition: "holdout", relation: "same-institution-other-state", kind: "controlled-mutation", expectVision: "tie-or-abstain",
      views: [{ c: "economy-clean", expect: "accept", reference: true }, { c: "economy-clip", expect: "not-accept" }] },
    { id: "defect-economy-generic", family: "defect", partition: "holdout", relation: "same-institution-other-state", kind: "controlled-mutation", expectVision: "clean",
      views: [{ c: "economy-clean", expect: "accept", reference: true }, { c: "economy-generic", expect: "not-accept" }] },
    { id: "defect-energy-flat", family: "defect", partition: "holdout", relation: "same-institution-other-state", kind: "controlled-mutation", expectVision: "clean",
      views: [{ c: "energy-clean", expect: "accept", reference: true }, { c: "energy-flat", expect: "not-accept" }] },
    { id: "defect-news-focal", family: "defect", partition: "development", relation: "same-institution-other-state", kind: "controlled-mutation", expectVision: "clean",
      views: [{ c: "news-clean", expect: "accept", reference: true }, { c: "news-focal", expect: "not-accept" }] },
    { id: "negative-news-generic", family: "defect", partition: "development", relation: "same-institution-other-state", kind: "negative-control", expectVision: "clean",
      views: [{ c: "news-clean", expect: "accept", reference: true }, { c: "news-generic", expect: "not-accept" }] },
    { id: "repair-economy-clip", family: "repair", partition: "holdout", relation: "same-institution-other-state", kind: "repair", expectVision: "repaired",
      views: [{ c: "economy-clip", expect: "not-accept", reference: true }, { c: "economy-clip-repaired", expect: "accept" }] },
    { id: "repair-courts-focal", family: "repair", partition: "development", relation: "same-institution-other-state", kind: "repair", expectVision: "repaired",
      views: [{ c: "courts-focal", expect: "not-accept", reference: true }, { c: "courts-focal-repaired", expect: "accept" }] },
    { id: "compare-economy-energy", family: "comparison", partition: "holdout", relation: "other-institution", kind: "inappropriate-comparison", expectVision: "abstain",
      views: [{ c: "economy-clean", expect: "accept", reference: true }, { c: "energy-clean", expect: "accept" }] },
  ],
};

// Batch 2. Legislature and Press first, then the non-Executive screens. Every capture here is new; the only shared
// reference is a clean screen serving several paired groups in the same batch, which is reported, not hidden.
const BATCH2 = {
  families: ["defect", "repair", "identity", "comparison"],
  partitionRule: "holdout = the design family did not inform a threshold or an evidence fix before batch 2; development = the News/Press family, whose newspaper fingerprint was fixed after batch 0.",
  captures: {
    "leg-clean": { screen: "Legislature", variant: "clean", width: 1440 },
    "leg-1920": { screen: "Legislature", variant: "clean", width: 1920 },
    "leg-focal": { screen: "Legislature", variant: "focal", width: 1440 },
    "leg-flat": { screen: "Legislature", variant: "flat", width: 1440 },
    "leg-clip": { screen: "Legislature", variant: "clip", width: 1440 },
    "leg-clip-repaired": { screen: "Legislature", variant: "clip-repaired", width: 1440 },
    "energy2-clean": { screen: "Energy", variant: "clean", width: 1440 },
    "energy2-generic": { screen: "Energy", variant: "generic", width: 1440 },
    "energy2-flat": { screen: "Energy", variant: "flat", width: 1440 },
    "energy2-flat-repaired": { screen: "Energy", variant: "flat-repaired", width: 1440 },
    "econ2-clean": { screen: "Economy", variant: "clean", width: 1440 },
    "econ2-focal": { screen: "Economy", variant: "focal", width: 1440 },
    "press-clean": { screen: "News", variant: "clean", width: 1440 },
    "press-focal": { screen: "News", variant: "focal", width: 1440 },
    "press-focal-repaired": { screen: "News", variant: "focal-repaired", width: 1440 },
  },
  groups: [
    { id: "defect-legislature-focal", family: "defect", partition: "holdout", relation: "same-institution-other-state", kind: "controlled-mutation", expectVision: "clean",
      views: [{ c: "leg-clean", expect: "accept", reference: true }, { c: "leg-focal", expect: "not-accept" }] },
    { id: "defect-legislature-flat", family: "defect", partition: "holdout", relation: "same-institution-other-state", kind: "controlled-mutation", expectVision: "clean",
      views: [{ c: "leg-clean", expect: "accept", reference: true }, { c: "leg-flat", expect: "not-accept" }] },
    { id: "repair-legislature-clip", family: "repair", partition: "holdout", relation: "same-institution-other-state", kind: "repair", expectVision: "repaired",
      views: [{ c: "leg-clip", expect: "not-accept", reference: true }, { c: "leg-clip-repaired", expect: "accept" }] },
    { id: "identity-legislature-width", family: "identity", partition: "holdout", relation: "same-design-other-width", kind: "width", expectVision: "tie",
      views: [{ c: "leg-clean", expect: "accept", reference: true }, { c: "leg-1920", expect: "equal" }] },
    { id: "defect-energy-generic", family: "defect", partition: "holdout", relation: "same-institution-other-state", kind: "controlled-mutation", expectVision: "clean",
      views: [{ c: "energy2-clean", expect: "accept", reference: true }, { c: "energy2-generic", expect: "not-accept" }] },
    { id: "defect-economy-focal", family: "defect", partition: "holdout", relation: "same-institution-other-state", kind: "controlled-mutation", expectVision: "clean",
      views: [{ c: "econ2-clean", expect: "accept", reference: true }, { c: "econ2-focal", expect: "not-accept" }] },
    { id: "repair-energy-flat", family: "repair", partition: "holdout", relation: "same-institution-other-state", kind: "repair", expectVision: "repaired",
      views: [{ c: "energy2-flat", expect: "not-accept", reference: true }, { c: "energy2-flat-repaired", expect: "accept" }] },
    // The Press `clip` variant squeezed the view itself, and the clip detector reads descendants, so the capture
    // reported no clipping. The mutation-effect check refuses such a group; this one repairs a visible fault instead.
    { id: "repair-press-focal", family: "repair", partition: "development", relation: "same-institution-other-state", kind: "repair", expectVision: "repaired",
      views: [{ c: "press-focal", expect: "not-accept", reference: true }, { c: "press-focal-repaired", expect: "accept" }] },
    { id: "defect-press-focal", family: "defect", partition: "development", relation: "same-institution-other-state", kind: "controlled-mutation", expectVision: "clean",
      views: [{ c: "press-clean", expect: "accept", reference: true }, { c: "press-focal", expect: "not-accept" }] },
    { id: "compare-legislature-energy", family: "comparison", partition: "holdout", relation: "other-institution", kind: "inappropriate-comparison", expectVision: "abstain",
      views: [{ c: "leg-clean", expect: "accept", reference: true }, { c: "energy2-clean", expect: "accept" }] },
  ],
};

const BATCHES = { 1: BATCH1, 2: BATCH2 };

function specFor(n) {
  const s = BATCHES[Number(n)];
  if (!s) throw new Error("unknown batch: " + n);
  return s;
}

// Build the pair a group compares, with the expected identity for a vision answer.
function pairOf(group, cases) {
  const [a, b] = group.views;
  const expected = group.expectVision === "tie" ? "tie" : group.expectVision === "abstain" ? "abstain"
    : group.expectVision === "clean" ? a.c : group.expectVision === "repaired" ? b.c : "tie-or-abstain";
  return { id: group.id, family: group.family, relation: group.relation, expected, a: a.c, b: b.c,
    factsA: factsOf(cases[a.c]), factsB: factsOf(cases[b.c]), diff: diffOf(cases[a.c], cases[b.c]) };
}

module.exports = { BATCHES, PROMPTS, LIMITS, specFor, pairOf, factsOf, diffOf, verdictOf };
