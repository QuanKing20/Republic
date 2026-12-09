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
  return out;
}

function artisticFindings(e) {
  const out = [];
  const sizes = Array.isArray(e.typeSizes) ? [...new Set(e.typeSizes)].sort((a, b) => a - b) : null;
  const h = e.headingSize, b = e.bodySize;
  if (sizes && num(h) && num(b)) {
    const ratio = b > 0 ? h / b : null;
    const ok = sizes.length <= THRESHOLDS.maxTypeSizes && sizes.length >= THRESHOLDS.minTypeSizes && ratio >= THRESHOLDS.minHeadingRatio;
    const flat = ratio != null && ratio < 1.25;
    out.push(verdict("hierarchy", "hierarchy", "subjective", ok ? "pass" : "fail", ratio == null ? null : Math.round(ratio * 100) / 100, ">= 1.6x heading, 3-9 steps",
      ok ? sizes.length + " type steps; the heading is " + ratio.toFixed(2) + " times body." : flat ? "Headings and body are nearly the same size (" + ratio.toFixed(2) + "x); nothing leads the eye." : sizes.length + " type sizes with a " + ratio.toFixed(2) + "x heading-to-body step.",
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
  let decision, why;
  if (hardFail.length) { decision = "reject"; why = "Functional gate failed: " + hardFail.map(f => f.id).join(", ") + "."; }
  else if (hardAbstain.length >= 2) { decision = "abstain"; why = "Not enough DOM evidence for the functional gates."; }
  else if (artFail.length >= 2) { decision = "reject"; why = "Artistic screening: " + artFail.map(f => f.id).join(", ") + " failed."; }
  else if (artFail.length === 1) { decision = "revise"; why = "One artistic criterion failed: " + artFail[0].id + "."; }
  else if (artMeasured.length < 3) { decision = "abstain"; why = "Fewer than three artistic criteria were measurable."; }
  else { decision = "accept"; why = "Functional gates pass and the artistic criteria are inside their limits."; }
  const measured = artMeasured.length ? artMeasured.reduce((a, f) => a + (f.status === "pass" ? 1 : 0), 0) / artMeasured.length : null;
  return {
    schema: "republic.art.critic/1",
    decision,
    functional: hardFail.length ? "fail" : hardAbstain.length >= 2 ? "unmeasured" : "pass",
    artistic: artFail.length ? "fail" : artMeasured.length < 3 ? "unmeasured" : "pass",
    artisticScore: measured == null ? null : Math.round(measured * 1000) / 1000,
    why,
    findings: [...hard, ...art],
    evidence: { screen: e.screen || null, variant: e.variant || null, image: e.image || null },
  };
}

module.exports = { evaluate, hardFindings, artisticFindings, THRESHOLDS };
