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
    "press-clip": { screen: "News", variant: "clip", width: 1440 },
    "press-focal": { screen: "News", variant: "focal", width: 1440 },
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
    { id: "defect-press-clip", family: "defect", partition: "development", relation: "same-institution-other-state", kind: "controlled-mutation", expectVision: "tie-or-abstain",
      views: [{ c: "press-clean", expect: "accept", reference: true }, { c: "press-clip", expect: "not-accept" }] },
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
    factsA: factsOf(cases[a.c]), factsB: factsOf(cases[b.c]) };
}

module.exports = { BATCHES, PROMPTS, specFor, pairOf, factsOf };
