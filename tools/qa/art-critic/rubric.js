"use strict";
// Independent artistic screening pilot. Hard gates are objective and block a candidate. Artistic criteria are
// advisory, may abstain and never pretend to be an owner preference. Every finding names its evidence, the threshold
// it crossed and one concrete action, so a developer can change the next iteration without guessing.

const THRESHOLDS = {
  overflowPx: 1,
  bodyContrast: 4.5,
  minTextChars: 200,
  maxTypeSizes: 9,
  minTypeSizes: 3,
  minHeadingRatio: 1.6,
  maxLoud: 2,
  maxRepeat: 2,
  maxDensity: 8,
  minDensity: 0.35,
  minComponents: 3,
};

const num = v => typeof v === "number" && Number.isFinite(v);
const has = (o, k) => Object.prototype.hasOwnProperty.call(o || {}, k);
const isCount = v => Number.isInteger(v) && v >= 0;
// Explicit applicability. false means the workspace genuinely has no such surface; an absent value means the
// capture did not say, which is missing evidence, not permission to pass.
const applicabilityOf = (e, gate) => e && e.applicability && typeof e.applicability === "object" ? e.applicability[gate] : undefined;
const validActionRow = a => !!a && typeof a === "object" && isCount(a.options) && isCount(a.rendered) && a.rendered <= a.options;

// A type scale is a set of steps, not a list of every resolved pixel size. Micro-labels, captions and emphasis
// often resolve to slightly different sizes that the eye reads as one step. Sizes are normalised by the measured
// body size and adjacent values within 12% are one step. This is why the body size is measured first: a fixed
// 16px document default would describe the game shell, not the pack's actual reading size.
const TYPE_STEP_RATIO = 1.12;
function typeScale(sizes, bodySize, stepRatio = TYPE_STEP_RATIO) {
  if (!Array.isArray(sizes) || !num(bodySize) || bodySize <= 0) return null;
  const rel = [...new Set(sizes.filter(s => num(s) && s > 0).map(s => s / bodySize))].sort((a, b) => a - b);
  if (!rel.length) return null;
  const groups = [];
  for (const r of rel) {
    const last = groups[groups.length - 1];
    if (!last || r / last.base > stepRatio) groups.push({ base: r, min: r, max: r });
    else last.max = r;
  }
  return {
    bodySize,
    stepRatio,
    count: groups.length,
    steps: groups.map(g => ({ min: Math.round(g.min * 1000) / 1000, max: Math.round(g.max * 1000) / 1000 })),
  };
}

const verdict = (id, criterion, kind, status, value, threshold, reason, action, confidence) =>
  ({ id, criterion, kind, status, value: value == null ? null : value, threshold, reason, action: action || null, confidence: confidence == null ? 0.9 : confidence });

function hardFindings(e) {
  const out = [];
  const vp = e.viewport || {};
  if (num(vp.scrollWidth) && vp.scrollWidth >= 0 && num(vp.innerWidth) && vp.innerWidth > 0) {
    const over = Math.max(0, vp.scrollWidth - vp.innerWidth);
    out.push(verdict("overflow", "layout", "hard", over <= THRESHOLDS.overflowPx ? "pass" : "fail", over,
      "<= " + THRESHOLDS.overflowPx + "px", over <= THRESHOLDS.overflowPx ? "no horizontal scroll" : over + "px of content runs past the viewport.",
      over <= THRESHOLDS.overflowPx ? null : "Constrain the wide child (min-width:0, max-width:100%) or wrap it; the page must not scroll sideways."));
  } else if (has(vp, "scrollWidth") || has(vp, "innerWidth")) {
    out.push(verdict("overflow", "layout", "hard", "invalid", null, "<= 1px", "Viewport measurement is invalid; acceptance is blocked.", "Re-capture the page with a positive viewport and a non-negative scroll width.", 0.2));
  } else out.push(verdict("overflow", "layout", "hard", "abstain", null, "<= 1px", "No viewport measurement.", null, 0.2));

  if (Array.isArray(e.clipped) && e.clipped.every(c => c && num(c.scrollHeight) && c.scrollHeight >= 0 && num(c.clientHeight) && c.clientHeight >= 0)) {
    const lost = e.clipped.filter(c => c.scrollHeight > c.clientHeight + 2);
    out.push(verdict("clip", "layout", "hard", lost.length ? "fail" : "pass", lost.length, "0 clipped regions",
      lost.length ? lost.length + " region(s) hide content: " + lost.slice(0, 3).map(c => c.selector).join(", ") : "no content is clipped by a fixed box.",
      lost.length ? "Let the region grow (height:auto) or make its overflow scrollable; do not hide a panel under the fold." : null));
  } else if (has(e, "clipped")) {
    out.push(verdict("clip", "layout", "hard", "invalid", null, "0", "Box measurements are malformed; acceptance is blocked.", "Re-capture the clipped-region list with non-negative heights.", 0.2));
  } else out.push(verdict("clip", "layout", "hard", "abstain", null, "0", "No box measurement.", null, 0.2));

  if (e.images && isCount(e.images.visible) && isCount(e.images.broken) && e.images.broken <= e.images.visible) {
    out.push(verdict("images", "identity", "hard", e.images.broken === 0 ? "pass" : "fail", e.images.broken, "0 broken images",
      e.images.broken === 0 ? e.images.visible + " visible images decode." : e.images.broken + " visible image(s) failed to decode.",
      e.images.broken ? "Restore the missing asset or remove the empty frame; a broken portrait breaks the institutional surface." : null));
  } else if (has(e, "images")) {
    out.push(verdict("images", "identity", "hard", "invalid", null, "0", "Image counts are malformed; acceptance is blocked.", "Re-count visible and broken images; broken cannot exceed visible.", 0.2));
  } else out.push(verdict("images", "identity", "hard", "abstain", null, "0", "No image measurement.", null, 0.2));

  const c = e.contrast && e.contrast.bodyMin;
  if (num(c) && c > 0) {
    out.push(verdict("contrast", "typography", "hard", c >= THRESHOLDS.bodyContrast ? "pass" : "fail", Math.round(c * 100) / 100, ">= 4.5:1",
      c >= THRESHOLDS.bodyContrast ? "Body text meets the contrast floor." : "Body text reaches " + c.toFixed(2) + ":1.",
      c >= THRESHOLDS.bodyContrast ? null : "Raise body ink or darken the surface until 4.5:1 is reached."));
  } else if (c != null) {
    out.push(verdict("contrast", "typography", "hard", "invalid", null, ">= 4.5:1", "Contrast measurement is invalid; acceptance is blocked.", "Re-measure resolved text and background colours; a ratio must be greater than zero.", 0.2));
  } else out.push(verdict("contrast", "typography", "hard", "abstain", null, ">= 4.5:1", "No resolved text colours.", null, 0.2));

  if (num(e.textChars) && e.textChars >= 0) {
    out.push(verdict("content", "relevance", "hard", e.textChars >= THRESHOLDS.minTextChars ? "pass" : "fail", e.textChars, ">= " + THRESHOLDS.minTextChars + " chars",
      e.textChars >= THRESHOLDS.minTextChars ? "The workspace carries readable content." : "Only " + e.textChars + " characters of content.",
      e.textChars >= THRESHOLDS.minTextChars ? null : "Render the workspace's actual record; an empty shell cannot be reviewed."));
  } else if (has(e, "textChars")) {
    out.push(verdict("content", "relevance", "hard", "invalid", null, ">= 200", "Text measurement is invalid; acceptance is blocked.", "Re-count rendered text; a character count cannot be negative.", 0.2));
  } else out.push(verdict("content", "relevance", "hard", "abstain", null, ">= 200", "No text measurement.", null, 0.2));

  // Functional truth of a decision surface. Candidate J rendered a three-option environmental rule as one generic
  // "Decide" button that called inboxAct(id, opts[0].id): it approved the rule as drafted and hid the two other
  // choices and the body. That is a false pass a screenshot alone cannot catch. This gate is mandatory when the
  // workspace has a decision surface; false means the workspace genuinely has none.
  const actionsApplicable = applicabilityOf(e, "actions");
  const positiveActions = has(e, "actions") && (!Array.isArray(e.actions) || e.actions.length > 0);
  if (actionsApplicable === false && positiveActions) {
    out.push(verdict("actions", "function", "hard", "invalid", null, "all options visible", "Decision evidence contradicts the explicit not-applicable declaration; acceptance is blocked.", "Re-capture the workspace, or remove the decision rows if it truly has no decision surface.", 0.2));
  } else if (actionsApplicable === false) {
    out.push(verdict("actions", "function", "hard", "not-applicable", null, "all options visible", "This workspace has no decision surface.", null, 0.95));
  } else if (!has(e, "actions")) {
    out.push(verdict("actions", "function", "hard", "abstain", null, "all options visible", "No decision structure captured; acceptance is blocked.", "Capture the decision rows, or declare the workspace has no decision surface.", 0.2));
  } else if (!Array.isArray(e.actions)) {
    out.push(verdict("actions", "function", "hard", "invalid", null, "all options visible", "Decision evidence is not a row list; acceptance is blocked.", "Re-capture the decision rows.", 0.2));
  } else {
    const malformed = e.actions.filter(a => !validActionRow(a));
    if (malformed.length) {
      out.push(verdict("actions", "function", "hard", "invalid", malformed.length, "all options visible",
        malformed.length + " decision row(s) are malformed (need non-negative option and rendered counts).",
        "Re-capture the decision rows; invalid evidence cannot approve a design.", 0.2));
    } else {
      const missingRows = Array.isArray(e.missingActionRows) ? e.missingActionRows : [];
      const staleRows = Array.isArray(e.staleActionRows) ? e.staleActionRows : [];
      const bad = e.actions.filter(a => a.titleOnly === true || a.missingOptions === true || a.staleOptions === true ||
        a.labelMismatch === true || a.bodyHidden === true || a.whyHidden === true || a.genericHiddenChoice === true || a.rendered < a.options);
      const fail = missingRows.length || staleRows.length || bad.length;
      const detail = missingRows.length ? missingRows.length + " expected decision row(s) never rendered: " + missingRows.slice(0, 3).map(a => a.title || a.id).join(", ") + "."
        : staleRows.length ? staleRows.length + " rendered decision row(s) do not belong to this workspace's model: " + staleRows.slice(0, 3).map(a => a.id).join(", ") + "."
        : bad.length ? bad.length + " decision(s) hide, rename or collapse real choices: " + bad.slice(0, 3).map(a => a.title || a.id).join(", ") + "."
        : e.actions.length + " decision(s) expose every option with its exact label, body and context.";
      out.push(verdict("actions", "function", "hard", fail ? "fail" : "pass", fail ? (missingRows.length + staleRows.length + bad.length) : e.actions.length, "every expected decision and option visible", detail,
        fail ? "Render every expected decision and every option with its model label and body; remove stale rows. Do not infer the expected rows from the buttons." : null, 0.95));
    }
  }

  // A control behind a fixed bar with no scroll is not reachable. Zero is a valid pass; a missing or invalid count
  // blocks acceptance. The capture scrolls each control into view first, so ordinary below-the-fold content passes.
  const reachApplicable = applicabilityOf(e, "reach");
  const positiveReach = (has(e, "controls") && (!isCount(e.controls) || e.controls > 0)) ||
    (has(e, "obscuredControls") && (!isCount(e.obscuredControls) || e.obscuredControls > 0));
  if (reachApplicable === false && positiveReach) {
    out.push(verdict("reach", "function", "hard", "invalid", null, "0 obscured controls", "Control evidence contradicts the explicit not-applicable declaration; acceptance is blocked.", "Re-capture the workspace, or remove the control counts if it truly has no controls.", 0.2));
  } else if (reachApplicable === false) {
    out.push(verdict("reach", "function", "hard", "not-applicable", null, "0 obscured controls", "This workspace has no controls.", null, 0.9));
  } else if (!has(e, "obscuredControls")) {
    out.push(verdict("reach", "function", "hard", "abstain", null, "0", "No control reachability captured; acceptance is blocked.", "Capture control reachability, or declare the workspace has no controls.", 0.2));
  } else if (!isCount(e.obscuredControls) || (has(e, "controls") && (!isCount(e.controls) || e.controls < e.obscuredControls))) {
    out.push(verdict("reach", "function", "hard", "invalid", null, "0", "Control reachability is invalid; acceptance is blocked.", "Re-count obscured controls; the value must be a non-negative integer no larger than the control count.", 0.2));
  } else {
    out.push(verdict("reach", "function", "hard", e.obscuredControls === 0 ? "pass" : "fail", e.obscuredControls, "0 obscured controls",
      e.obscuredControls === 0 ? "Every visible button, link and role button can be hit at its centre." : e.obscuredControls + " control(s) stay covered even at maximum scroll.",
      e.obscuredControls ? "Make the workspace scroll (or grow), reserve space for the footer, and keep every control clear at maximum scroll; no action may sit under a fixed bar." : null, 0.9));
  }
  return out;
}

function artisticFindings(e) {
  const out = [];
  const sizes = Array.isArray(e.typeSizes) ? [...new Set(e.typeSizes)].sort((a, b) => a - b) : null;
  const h = e.headingSize, b = e.bodySize;
  const scale = sizes && num(b) ? typeScale(sizes, b) : null;
  const steps = scale ? scale.count : sizes ? sizes.length : null;
  if (sizes && num(h) && num(b) && steps != null) {
    const ratio = b > 0 ? h / b : null;
    const ok = steps <= THRESHOLDS.maxTypeSizes && steps >= THRESHOLDS.minTypeSizes && ratio >= THRESHOLDS.minHeadingRatio;
    const flat = ratio != null && ratio < 1.25;
    out.push(verdict("hierarchy", "hierarchy", "subjective", ok ? "pass" : "fail", ratio == null ? null : Math.round(ratio * 100) / 100, ">= 1.6x heading, 3-9 steps",
      ok ? steps + " type steps from " + sizes.length + " resolved sizes; the heading is " + ratio.toFixed(2) + " times body." : flat ? "Headings and body are nearly the same size (" + ratio.toFixed(2) + "x); nothing leads the eye." : steps + " type steps with a " + ratio.toFixed(2) + "x heading-to-body step.",
      ok ? null : "Use one clear step: body 16px, section 20px, page 30-34px; keep 3-5 sizes in total.", flat ? 0.95 : 0.85));
  } else out.push(verdict("hierarchy", "hierarchy", "subjective", "abstain", null, ">= 1.6x", "No resolved font sizes.", null, 0.25));

  if (num(e.loud)) {
    const ok = e.loud <= THRESHOLDS.maxLoud;
    out.push(verdict("focal", "composition", "subjective", ok ? "pass" : "fail", e.loud, "<= " + THRESHOLDS.maxLoud + " competing focal blocks",
      ok ? e.loud + " loud block(s): one subject can win." : e.loud + " blocks compete at the same scale and weight.",
      ok ? null : "Keep one primary block; demote the others to a quiet surface, smaller heading or muted accent.", 0.8));
  } else out.push(verdict("focal", "composition", "subjective", "abstain", null, "<= 2", "No block geometry.", null, 0.25));

  if (num(e.maxRepeat)) {
    const ok = e.maxRepeat <= THRESHOLDS.maxRepeat;
    out.push(verdict("repetition", "consistency", "subjective", ok ? "pass" : "fail", e.maxRepeat, "<= " + THRESHOLDS.maxRepeat + " identical blocks",
      ok ? "No block is repeated more than twice." : "A block repeats " + e.maxRepeat + " times with the same text or structure.",
      ok ? null : "Remove the duplicate or vary its content and role; repetition reads as filler, not information.", 0.9));
  } else out.push(verdict("repetition", "consistency", "subjective", "abstain", null, "<= 2", "No structural signatures.", null, 0.25));

  if (num(e.genericScore)) {
    const ok = e.genericScore < 0.7;
    out.push(verdict("generic", "identity", "subjective", ok ? "pass" : "fail", Math.round(e.genericScore * 100) / 100, "< 0.70 generic-dashboard score",
      ok ? "The layout has a screen-specific structure." : "The layout reads as a generic dashboard: equal cards in a grid, little narrative text.",
      ok ? null : "Replace the card grid's top row with the screen's own record: a lede, a named actor and one dominant decision surface.", 0.8));
  } else out.push(verdict("generic", "identity", "subjective", "abstain", null, "< 0.70", "No structural fingerprint or embedding baseline.", null, 0.25));

  if (num(e.density)) {
    const ok = e.density >= THRESHOLDS.minDensity && e.density <= THRESHOLDS.maxDensity;
    out.push(verdict("density", "composition", "subjective", ok ? "pass" : "fail", Math.round(e.density * 100) / 100, "0.35-8 chars / 1000px2",
      ok ? "Text density is inside the readable range." : e.density > THRESHOLDS.maxDensity ? "The screen is a wall of text (" + e.density.toFixed(1) + " chars / 1000px2)." : "The screen is mostly empty (" + e.density.toFixed(2) + " chars / 1000px2).",
      ok ? null : e.density > THRESHOLDS.maxDensity ? "Cut secondary prose and move detail behind a disclosure or a second column." : "Give the record more substance; an empty shell cannot lead.", 0.7));
  } else out.push(verdict("density", "composition", "subjective", "abstain", null, "0.35-8", "No text area.", null, 0.25));

  // Candidate J (ART-EVOLVE-DEC9) put a large cream sheet inside the dark shell with no frame. The eye reads two
  // materials that never meet. Frame the light surface or bring its edge into the shell's material.
  if (e.surface && num(e.surface.lumGap) && num(e.surface.share)) {
    const ok = !(e.surface.lumGap > 0.45 && e.surface.share > 0.35 && !e.surface.framed);
    out.push(verdict("surface", "identity", "subjective", ok ? "pass" : "fail", Math.round(e.surface.lumGap * 100) / 100, "<= 0.45 luminance jump when framed",
      ok ? "The workspace surface meets the shell through a readable edge or shared material." : "A light surface covers " + Math.round(e.surface.share * 100) + "% of the view with a " + e.surface.lumGap.toFixed(2) + " luminance jump and no framing edge; it reads as a separate screen.",
      ok ? null : "Frame the paper with a dark edge or gutter, or continue the shell material across the boundary; do not swap the cream for another arbitrary colour.", 0.8));
  } else out.push(verdict("surface", "identity", "subjective", "abstain", null, "<= 0.45", "No surface material measurement.", null, 0.25));

  // Two columns should end together. A short second column leaves a dead lower-right quadrant that reads as an
  // unfinished page, which is exactly how the independent review described Candidate J.
  if (num(e.columnGap)) {
    const ok = e.columnGap <= 0.3;
    out.push(verdict("balance", "composition", "subjective", ok ? "pass" : "fail", Math.round(e.columnGap * 1000) / 1000, "<= 30% column height gap",
      ok ? "The columns end within " + Math.round(e.columnGap * 100) + "% of each other." : "The shorter column ends " + Math.round(e.columnGap * 100) + "% above the taller one, leaving dead space.",
      ok ? null : "Give the shorter column its own record (a summary, a named actor or a second component), or shorten the taller column; do not stretch plates to fill.", 0.75));
  } else out.push(verdict("balance", "composition", "subjective", "abstain", null, "<= 30%", "No column geometry.", null, 0.25));

  // The same face twice in one frame splits the subject. Candidate J repeated the president in the shell chip and
  // in its masthead. A duplicate is only a finding when both instances are visible at the same time.
  if (Array.isArray(e.duplicateArt)) {
    const ok = e.duplicateArt.length === 0;
    out.push(verdict("duplicate-art", "identity", "subjective", ok ? "pass" : "fail", e.duplicateArt.length, "0 duplicated visible subjects",
      ok ? "No portrait or scene is shown twice in the same frame." : e.duplicateArt.length + " subject(s) appear twice: " + e.duplicateArt.slice(0, 2).map(d => d.alt || d.src).join(", ") + ".",
      ok ? null : "Show the subject once, or make the second instance a clearly different crop or role; duplication reads as a pasted shell.", 0.85));
  } else out.push(verdict("duplicate-art", "identity", "subjective", "abstain", null, "0", "No cross-shell image inventory.", null, 0.25));

  // Small type is a real weakness on a 1080p-first desktop game, but the floor is a policy supplied by the review
  // context, not a universal law: older catalog screens predate the current desktop direction. A candidate that
  // declares a minimum body size is judged against it; everything else abstains rather than inventing a floor.
  if (num(e.minBodySize) && num(e.bodySize)) {
    const ok = e.bodySize >= e.minBodySize;
    out.push(verdict("type-size", "typography", "subjective", ok ? "pass" : "fail", e.bodySize, ">= " + e.minBodySize + "px body",
      ok ? "Body copy resolves at " + e.bodySize + "px against a " + e.minBodySize + "px floor." : "Body copy resolves at " + e.bodySize + "px against a " + e.minBodySize + "px floor; the brief is read at arm's length, not through a loupe.",
      ok ? null : "Raise body copy to at least " + e.minBodySize + "px and keep the heading-to-body step; do not shrink the screen to fit.", 0.8));
  } else out.push(verdict("type-size", "typography", "subjective", "abstain", null, "declared body floor", "No declared reading-size floor.", null, 0.25));

  if (num(e.components)) {
    const ok = e.components >= THRESHOLDS.minComponents;
    out.push(verdict("variety", "identity", "subjective", ok ? "pass" : "fail", e.components, ">= " + THRESHOLDS.minComponents + " component types",
      ok ? e.components + " component types carry the screen." : "Only " + e.components + " component types: the screen is one repeated shape.",
      ok ? null : "Introduce one contrasting component (a timeline, a roster, a ruling) that the screen's own content needs.", 0.7));
  } else out.push(verdict("variety", "identity", "subjective", "abstain", null, ">= 3", "No component fingerprint.", null, 0.25));
  return out;
}

function classify(e) {
  const hard = hardFindings(e), art = artisticFindings(e);
  return {
    hard, art,
    hardFail: hard.filter(f => f.status === "fail"),
    hardMissing: hard.filter(f => f.status === "abstain"),
    hardInvalid: hard.filter(f => f.status === "invalid"),
    hardNA: hard.filter(f => f.status === "not-applicable"),
    artFail: art.filter(f => f.status === "fail"),
    artMeasured: art.filter(f => f.status !== "abstain"),
  };
}

// Screening is the early opinion. It can say fail/review/clear even when acceptance is blocked, so a confirmed
// defect is never hidden behind an incomplete capture. It never approves a design.
function screenFrom(c) {
  const incomplete = c.hardMissing.length + c.hardInvalid.length > 0;
  const confirmed = [...c.hardFail, ...c.artFail].map(f => f.id);
  const verdict = c.hardFail.length || c.artFail.length >= 2 ? "fail"
    : c.artFail.length === 1 || incomplete || c.artMeasured.length < 3 ? "review" : "clear";
  return {
    schema: "republic.art.critic.screening/1",
    verdict,
    hard: c.hardFail.length ? "fail" : incomplete ? "incomplete" : "pass",
    artistic: c.artFail.length ? "fail" : c.artMeasured.length < 3 ? "unmeasured" : "pass",
    confirmedDefects: confirmed,
    missingRequired: c.hardMissing.map(f => f.id),
    invalidEvidence: c.hardInvalid.map(f => f.id),
    notApplicable: c.hardNA.map(f => f.id),
    findings: [...c.hard, ...c.art],
  };
}
function screen(e) { return screenFrom(classify(e)); }

function evaluate(e) {
  const c = classify(e);
  const missing = c.hardMissing.map(f => f.id);
  const invalid = c.hardInvalid.map(f => f.id);
  const na = c.hardNA.map(f => f.id);
  const confirmed = [...c.hardFail, ...c.artFail].map(f => f.id);
  const notes = [];
  if (missing.length) notes.push("missing mandatory evidence: " + missing.join(", "));
  if (invalid.length) notes.push("invalid mandatory evidence: " + invalid.join(", "));
  let decision, why;
  if (c.hardFail.length) {
    decision = "reject";
    why = "Functional gate failed: " + c.hardFail.map(f => f.id).join(", ") + ".";
    if (c.artFail.length) why += " Confirmed artistic defects: " + c.artFail.map(f => f.id).join(", ") + ".";
    if (notes.length) why += " Acceptance is also blocked by " + notes.join("; ") + ".";
  } else if (c.artFail.length >= 2) {
    decision = "reject";
    why = "Confirmed artistic defects: " + c.artFail.map(f => f.id).join(", ") + ".";
    if (notes.length) why += " Acceptance is blocked by " + notes.join("; ") + ".";
  } else if (c.artFail.length === 1) {
    decision = "revise";
    why = "One artistic criterion failed: " + c.artFail[0].id + ".";
    if (notes.length) why += " Acceptance is blocked by " + notes.join("; ") + ".";
  } else if (c.hardInvalid.length) {
    decision = "abstain";
    why = "Mandatory gate evidence is invalid: " + invalid.join(", ") + ".";
  } else if (c.hardMissing.length) {
    decision = "abstain";
    why = "Missing mandatory functional evidence: " + missing.join(", ") + ". No confirmed defect was measured.";
  } else if (c.artMeasured.length < 3) {
    decision = "abstain";
    why = "Fewer than three artistic criteria were measurable.";
  } else {
    decision = "accept";
    why = "Every applicable functional gate is measured and passes, and the artistic criteria are inside their limits.";
  }
  const functional = c.hardFail.length ? "fail" : c.hardInvalid.length ? "invalid" : c.hardMissing.length ? "unmeasured" : "pass";
  const artistic = c.artFail.length ? "fail" : c.artMeasured.length < 3 ? "unmeasured" : "pass";
  const measured = c.artMeasured.length ? c.artMeasured.reduce((a, f) => a + (f.status === "pass" ? 1 : 0), 0) / c.artMeasured.length : null;
  const scr = screenFrom(c);
  // Functional eligibility answers one question: may this build ship its interaction? Aesthetic preference is a
  // separate review and never an owner label. A beautiful screen with a broken action gate is ineligible; an ugly but
  // functional screen is eligible while its aesthetic review fails. The combined decision below is screening only.
  const eligibilityStatus = c.hardFail.length ? "rejected" : c.hardInvalid.length || c.hardMissing.length ? "blocked" : "eligible";
  const eligibilityReason = c.hardFail.length ? "Functional gate failed: " + c.hardFail.map(f => f.id).join(", ") + "."
    : c.hardInvalid.length ? "Mandatory gate evidence is invalid: " + invalid.join(", ") + "."
    : c.hardMissing.length ? "Missing mandatory functional evidence: " + missing.join(", ") + "."
    : "Every applicable functional gate is measured and passes.";
  const aestheticStatus = c.artFail.length ? "fail" : c.artMeasured.length < 3 ? "unmeasured" : "pass";
  const aestheticReason = c.artFail.length ? (c.artFail.length === 1 ? "One aesthetic criterion failed: " + c.artFail[0].id + "." : "Aesthetic criteria failed: " + c.artFail.map(f => f.id).join(", ") + ".")
    : c.artMeasured.length < 3 ? "Fewer than three aesthetic criteria were measurable." : "Measurable aesthetic criteria are inside their limits.";
  return {
    schema: "republic.art.critic/2",
    decision,
    functional,
    artistic,
    artisticScore: measured == null ? null : Math.round(measured * 1000) / 1000,
    why,
    functionalEligibility: { status: eligibilityStatus, reason: eligibilityReason, missing, invalid, notApplicable: na },
    aestheticReview: { status: aestheticStatus, reason: aestheticReason, score: measured == null ? null : Math.round(measured * 1000) / 1000,
      findings: c.art, confirmed: c.artFail.map(f => f.id), ownerPreference: false },
    acceptance: {
      status: eligibilityStatus,
      reason: eligibilityReason, missing, invalid, notApplicable: na, confirmedDefects: c.hardFail.map(f => f.id),
    },
    screening: { verdict: scr.verdict, hard: scr.hard, artistic: scr.artistic },
    confirmedDefects: confirmed,
    missingRequired: missing,
    invalidEvidence: invalid,
    findings: [...c.hard, ...c.art],
    evidence: { screen: e.screen || null, variant: e.variant || null, image: e.image || null },
  };
}

module.exports = { evaluate, screen, hardFindings, artisticFindings, typeScale, THRESHOLDS, TYPE_STEP_RATIO };
