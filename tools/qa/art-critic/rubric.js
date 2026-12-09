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
  if (num(vp.scrollWidth) && num(vp.innerWidth)) {
    const over = Math.max(0, vp.scrollWidth - vp.innerWidth);
    out.push(verdict("overflow", "layout", "hard", over <= THRESHOLDS.overflowPx ? "pass" : "fail", over,
      "<= " + THRESHOLDS.overflowPx + "px", over <= THRESHOLDS.overflowPx ? "no horizontal scroll" : over + "px of content runs past the viewport.",
      over <= THRESHOLDS.overflowPx ? null : "Constrain the wide child (min-width:0, max-width:100%) or wrap it; the page must not scroll sideways."));
  } else out.push(verdict("overflow", "layout", "hard", "abstain", null, "<= 1px", "No viewport measurement.", null, 0.2));

  if (Array.isArray(e.clipped)) {
    const lost = e.clipped.filter(c => num(c.scrollHeight) && num(c.clientHeight) && c.scrollHeight > c.clientHeight + 2);
    out.push(verdict("clip", "layout", "hard", lost.length ? "fail" : "pass", lost.length, "0 clipped regions",
      lost.length ? lost.length + " region(s) hide content: " + lost.slice(0, 3).map(c => c.selector).join(", ") : "no content is clipped by a fixed box.",
      lost.length ? "Let the region grow (height:auto) or make its overflow scrollable; do not hide a panel under the fold." : null));
  } else out.push(verdict("clip", "layout", "hard", "abstain", null, "0", "No box measurement.", null, 0.2));

  if (e.images && num(e.images.broken)) {
    out.push(verdict("images", "identity", "hard", e.images.broken === 0 ? "pass" : "fail", e.images.broken, "0 broken images",
      e.images.broken === 0 ? e.images.visible + " visible images decode." : e.images.broken + " visible image(s) failed to decode.",
      e.images.broken ? "Restore the missing asset or remove the empty frame; a broken portrait breaks the institutional surface." : null));
  } else out.push(verdict("images", "identity", "hard", "abstain", null, "0", "No image measurement.", null, 0.2));

  const c = e.contrast && e.contrast.bodyMin;
  if (num(c)) {
    out.push(verdict("contrast", "typography", "hard", c >= THRESHOLDS.bodyContrast ? "pass" : "fail", Math.round(c * 100) / 100, ">= 4.5:1",
      c >= THRESHOLDS.bodyContrast ? "Body text meets the contrast floor." : "Body text reaches " + c.toFixed(2) + ":1.",
      c >= THRESHOLDS.bodyContrast ? null : "Raise body ink or darken the surface until 4.5:1 is reached."));
  } else out.push(verdict("contrast", "typography", "hard", "abstain", null, ">= 4.5:1", "No resolved text colours.", null, 0.2));

  if (num(e.textChars)) {
    out.push(verdict("content", "relevance", "hard", e.textChars >= THRESHOLDS.minTextChars ? "pass" : "fail", e.textChars, ">= " + THRESHOLDS.minTextChars + " chars",
      e.textChars >= THRESHOLDS.minTextChars ? "The workspace carries readable content." : "Only " + e.textChars + " characters of content.",
      e.textChars >= THRESHOLDS.minTextChars ? null : "Render the workspace's actual record; an empty shell cannot be reviewed."));
  } else out.push(verdict("content", "relevance", "hard", "abstain", null, ">= 200", "No text measurement.", null, 0.2));

  // Functional truth of a decision surface. Candidate J rendered a three-option environmental rule as one generic
  // "Decide" button that called inboxAct(id, opts[0].id): it approved the rule as drafted and hid the two other
  // choices and the body. That is a false pass a screenshot alone cannot catch. This gate runs on captured decision
  // structure, and abstains when the capture supplies none.
  if (Array.isArray(e.actions)) {
    const bad = e.actions.filter(a => a && (a.titleOnly || a.missingOptions || a.genericHiddenChoice));
    out.push(verdict("actions", "function", "hard", bad.length ? "fail" : "pass", bad.length, "every decision exposes all of its options",
      bad.length ? bad.length + " decision(s) hide or collapse real choices: " + bad.slice(0, 3).map(a => a.title || a.id).join(", ") + "." : e.actions.length + " decision(s) expose every option with an explicit label.",
      bad.length ? "Render every option with its own action label; do not map a generic button to the first option. Keep the body that explains the choice." : null, 0.95));
  } else out.push(verdict("actions", "function", "hard", "abstain", null, "all options visible", "No decision structure captured.", null, 0.2));

  // A control behind a fixed bar with no scroll is not reachable. The capture scrolls each control into view first,
  // so ordinary below-the-fold content is not a failure.
  if (num(e.obscuredControls)) {
    out.push(verdict("reach", "function", "hard", e.obscuredControls === 0 ? "pass" : "fail", e.obscuredControls, "0 obscured controls",
      e.obscuredControls === 0 ? "Every visible control can be brought to the front." : e.obscuredControls + " control(s) stay hidden behind a fixed bar or overflow even after scrolling.",
      e.obscuredControls ? "Make the workspace scroll (or grow) and reserve space for the footer; no action may sit under a fixed bar." : null, 0.9));
  } else out.push(verdict("reach", "function", "hard", "abstain", null, "0", "No control reachability captured.", null, 0.2));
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

function evaluate(e) {
  const hard = hardFindings(e), art = artisticFindings(e);
  const hardFail = hard.filter(f => f.status === "fail");
  const artFail = art.filter(f => f.status === "fail");
  const artMeasured = art.filter(f => f.status !== "abstain");
  const hardAbstain = hard.filter(f => f.status === "abstain");
  // One missing channel (for example, a screen with no decisions) must not outrank measured artistic failures.
  // Abstain only when most of the functional gates have no evidence.
  const hardUnmeasured = hardAbstain.length >= Math.ceil(hard.length / 2);
  let decision, why;
  if (hardFail.length) { decision = "reject"; why = "Functional gate failed: " + hardFail.map(f => f.id).join(", ") + "."; }
  else if (hardUnmeasured) { decision = "abstain"; why = "Not enough DOM evidence for the functional gates."; }
  else if (artFail.length >= 2) { decision = "reject"; why = "Artistic screening: " + artFail.map(f => f.id).join(", ") + " failed."; }
  else if (artFail.length === 1) { decision = "revise"; why = "One artistic criterion failed: " + artFail[0].id + "."; }
  else if (artMeasured.length < 3) { decision = "abstain"; why = "Fewer than three artistic criteria were measurable."; }
  else { decision = "accept"; why = "Functional gates pass and the artistic criteria are inside their limits."; }
  const measured = artMeasured.length ? artMeasured.reduce((a, f) => a + (f.status === "pass" ? 1 : 0), 0) / artMeasured.length : null;
  return {
    schema: "republic.art.critic/1",
    decision,
    functional: hardFail.length ? "fail" : hardUnmeasured ? "unmeasured" : "pass",
    artistic: artFail.length ? "fail" : artMeasured.length < 3 ? "unmeasured" : "pass",
    artisticScore: measured == null ? null : Math.round(measured * 1000) / 1000,
    why,
    findings: [...hard, ...art],
    evidence: { screen: e.screen || null, variant: e.variant || null, image: e.image || null },
  };
}

module.exports = { evaluate, hardFindings, artisticFindings, typeScale, THRESHOLDS, TYPE_STEP_RATIO };
