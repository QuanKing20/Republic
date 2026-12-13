"use strict";
// Criterion coverage beyond pixels (#169).
//
// features.js measures a picture. Three of Republic's eight review criteria were abstaining because no
// pixel can answer them:
//
//   * typography — size steps, families, line length and contrast are properties of the document, not of
//     the frame. They are read from the DOM, where the browser has already resolved them.
//   * institutional identity — whether a screen is built from Republic's declared materials and whether
//     screens differ from one another on purpose. Token coverage is measurable; the divergence test uses
//     the catalog of rendered screens.
//   * functional relevance — whether a workspace's text covers the subject its own tab claims. That is a
//     reading of words, which is what the content audit already does, so it is joined rather than guessed.
//
// Every one of them still abstains when its channel is missing. A criterion that cannot be measured is
// reported as unmeasured, with the reason; it is never filled in with a plausible number.
const TAB_LEXICON = {
  Office: ["district", "constituent", "bill", "vote", "committee", "staff", "office", "casework", "schedule", "term"],
  Elections: ["race", "ballot", "poll", "voters", "campaign", "opponent", "signature", "filing", "election", "primary"],
  Stories: ["story", "decision", "outcome", "consequence", "constituents", "meeting", "pressure", "choice"],
  Press: ["poll", "approval", "recognition", "voters", "sample", "margin", "reporter", "coverage", "favorability"],
  State: ["county", "district", "map", "population", "urban", "legislature", "state", "region"],
  Laws: ["statute", "enacted", "provision", "code", "baseline", "law", "section", "enforcement"],
  People: ["relationship", "trust", "record", "member", "colleague", "constituent", "staff", "caucus"],
  Draft: ["title", "provision", "text", "parse", "revision", "cost", "impact", "draft"],
  Politics: ["party", "caucus", "coalition", "margin", "vote", "leadership", "faction", "whip"],
  Congress: ["chamber", "cloture", "committee", "floor", "sponsor", "amendment", "roll call", "rule"],
  Executive: ["agency", "cabinet", "order", "budget", "director", "nomination", "oversight", "emergency"],
  Courts: ["case", "justic", "court", "precedent", "injunction", "appeal", "opinion", "constitutional"],
  Justice: ["crime", "sentence", "prosecut", "court", "police", "prison", "arrest", "victim"],
  Economy: ["employment", "wage", "output", "price", "sector", "growth", "unit", "quarter"],
  Energy: ["grid", "generation", "capacity", "megawatt", "fuel", "emission", "plant", "rate"],
};

const round = (v, d = 4) => Math.round(v * 10 ** d) / 10 ** d;
const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);
const norm = t => String(t == null ? "" : t).toLowerCase().replace(/\s+/g, " ");
const median = a => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };

// The reading scale is relative to the measured body copy, not to document.body. The game shell keeps a 16px
// default while a dense pack may set 13.5px body copy; dividing by the shell default describes the shell, not the
// pack, and makes a coherent pack look flatter or more fragmented than it is. Adjacent sizes within 12% are one
// visual step (micro-labels and emphasis resolve to several pixel values that read as one).
const STEP_RATIO = 1.12;
function stepsOf(sizes, bodySize, stepRatio = STEP_RATIO) {
  if (!bodySize || !Array.isArray(sizes)) return null;
  const rel = [...new Set(sizes.filter(s => typeof s === "number" && isFinite(s) && s > 0).map(s => s / bodySize))].sort((a, b) => a - b);
  if (!rel.length) return null;
  const groups = [];
  for (const r of rel) {
    const last = groups[groups.length - 1];
    if (!last || r / last.base > stepRatio) groups.push({ base: r, min: r, max: r });
    else last.max = r;
  }
  return { count: groups.length, stepRatio, steps: groups.map(g => ({ min: round(g.min, 3), max: round(g.max, 3) })) };
}

/**
 * Typography from a DOM specimen: {samples:[{size, weight, family, lineHeight, colour, bg, chars}]}.
 * Returns the type scale, the family count, the reading measure and the contrast floor actually reached.
 */
function typographyReport(specimen) {
  const samples = (specimen && specimen.samples) || [];
  if (!samples.length) return { measured: false, reason: "no DOM specimen: typography is not readable from pixels" };
  const sizes = [...new Set(samples.map(s => round(s.size, 1)))].sort((a, b) => a - b);
  const families = [...new Set(samples.map(s => String(s.family || "").split(",")[0].trim()).filter(Boolean))];
  const weights = [...new Set(samples.map(s => s.weight).filter(w => w != null))];
  // scale ratios between adjacent steps, which is what makes a screen look typeset rather than assembled
  const ratios = []; for (let i = 1; i < sizes.length; i++) ratios.push(round(sizes[i] / sizes[i - 1], 3));
  const body = samples.filter(s => s.chars >= 40);
  const bodySize = specimen.bodySize || (body.length ? median(body.map(s => s.size)) : null);
  const headings = samples.filter(s => /^h[1-4]$/i.test(String(s.tag || "")));
  const headingSize = headings.length ? Math.max(...headings.map(s => s.size)) : (sizes.length ? sizes[sizes.length - 1] : null);
  const hierarchy = bodySize && headingSize ? round(headingSize / bodySize, 3) : null;
  const scale = bodySize ? stepsOf(sizes, bodySize) : null;
  const contrast = body.map(s => s.contrast).filter(v => typeof v === "number" && isFinite(v));
  const minContrast = contrast.length ? round(Math.min(...contrast), 2) : null;
  const reasons = [];
  const steps = scale ? scale.count : sizes.length;
  if (steps > 9) reasons.push(steps + " type steps from " + sizes.length + " resolved sizes: the scale is not limited enough to read as one system");
  if (hierarchy != null && hierarchy < 1.6) reasons.push("heading is only " + hierarchy + "x the measured body");
  if (families.length > 3) reasons.push(families.length + " families in one screen");
  if (specimen.measure && specimen.measure.maxChars > 110) reasons.push("longest line runs to " + specimen.measure.maxChars + " characters");
  if (minContrast != null && minContrast < 4.5) reasons.push("body contrast reaches " + minContrast + ":1");
  return {
    measured: true,
    basis: [
      { key: "bodySize", value: bodySize },
      { key: "typeSteps", value: steps, rawSizes: sizes, scale },
      { key: "hierarchy", value: hierarchy },
      { key: "scaleRatios", value: ratios },
      { key: "families", value: families.length, names: families },
      { key: "weights", value: weights.length, list: weights },
      { key: "bodyContrastMin", value: minContrast },
      { key: "lineLength", value: specimen.measure ? specimen.measure.maxChars : null },
    ],
    concerns: reasons,
    verdict: reasons.length ? "needs work" : "consistent",
  };
}

/** Functional relevance: does the screen's own text speak about the subject its tab claims? */
function relevanceReport(screen, blocks) {
  const lexicon = TAB_LEXICON[screen];
  if (!lexicon) return { measured: false, reason: "no declared subject for tab '" + (screen || "?") + "'" };
  const text = norm((blocks || []).map(b => (typeof b === "string" ? b : b && b.text)).filter(Boolean).join(" "));
  if (text.length < 80) return { measured: false, reason: "too little rendered text to judge whether it is on subject" };
  const hits = lexicon.filter(term => text.includes(term));
  const words = text.split(/\s+/).length;
  return {
    measured: true,
    basis: [
      { key: "subjectTerms", value: hits.length + "/" + lexicon.length, found: hits, missing: lexicon.filter(t => !hits.includes(t)) },
      { key: "words", value: words },
      { key: "densityPer1000", value: round(hits.length / Math.max(1, words) * 1000, 2) },
    ],
    // A tab that names none of its own subject is the "interchangeable workspace" the owner reported
    // (PT-013, PT-014) rather than a layout defect.
    verdict: hits.length === 0 ? "off subject" : hits.length <= 1 && words > 400 ? "weak subject presence" : "on subject",
  };
}

/** Institutional identity: is the screen built from the declared material, and is it legible about it? */
function identityReport(f, refs) {
  if (!f || !f.materials) return { measured: false, reason: "this render has no material measurement" };
  const top = Object.entries(f.materials.tokenShare).sort((a, b) => b[1] - a[1])[0] || [null, 0];
  const concerns = [];
  if (f.materials.tokenCoverage < 0.15) concerns.push("only " + round(f.materials.tokenCoverage * 100, 1) + "% of the frame sits within reach of a declared material token");
  let divergence = null;
  if (refs && refs.vectors && refs.vectors.length > 1) {
    const d = refs.vectors.map(v => distance(f.vector, v));
    divergence = { mean: round(d.reduce((a, b) => a + b, 0) / d.length), min: round(Math.min(...d)) };
    // a workspace indistinguishable from the others is the "generic treatment" the owner reported (PT-015)
    if (divergence.min < (refs.sameScreenEps ?? 0.01)) concerns.push("indistinguishable from another workspace's render");
  }
  return {
    measured: true,
    basis: [
      { key: "tokenCoverage", value: f.materials.tokenCoverage },
      { key: "dominantToken", value: top[0], share: top[1] },
      { key: "divergenceFromOwnScreens", value: divergence },
    ],
    concerns,
    verdict: concerns.length ? "needs work" : "consistent",
  };
}
const distance = (a, b) => Math.sqrt(a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0) / a.length);

/**
 * Fold the extra channels into the pixel criterion report. Anything without its evidence keeps the
 * abstention it already had, so this can only ever replace a reason, never guess.
 */
function expandReport(f, extras = {}) {
  const out = {};
  out.typography = extras.typography && extras.typography.measured ? extras.typography : { measured: false, reason: "needs a DOM specimen; pixels carry no font metrics" };
  out.identity = identityReport(f, extras.references);
  out.relevance = extras.blocks ? relevanceReport(extras.screen, extras.blocks) : { measured: false, reason: "needs the screen's rendered text" };
  return out;
}

/** Browser-side collection. Kept lazily required so nothing loads Playwright unless it is used. */
async function collectTypography(page, backdrop) {
  return page.evaluate(bg => {
    const rows = [];
    for (const el of document.querySelectorAll("body *")) {
      if (el.children.length > 0) continue;
      const t = (el.textContent || "").trim();
      if (!t) continue;
      const cs = getComputedStyle(el), r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      const px = parseFloat(cs.fontSize);
      // contrast against the nearest opaque ancestor background, which is what the eye actually sees
      let node = el, bgc = "rgba(0, 0, 0, 0)";
      while (node && /rgba\(0, 0, 0, 0\)|transparent/.test(bgc)) { bgc = getComputedStyle(node).backgroundColor; node = node.parentElement; }
      rows.push({
        tag: el.tagName.toLowerCase(), size: px, weight: +cs.fontWeight || 400, family: cs.fontFamily,
        lineHeight: parseFloat(cs.lineHeight) || px * 1.2, chars: t.length,
        text: t.slice(0, 80), colour: cs.color, bg: bgc,
      });
    }
    // Measure the body from the copy that is actually read, then express every size against it. If the screen has
    // no long text run, fall back to document.body and say so.
    const bodyRows = rows.filter(r => r.chars >= 40);
    const sorted = bodyRows.map(r => r.size).sort((a, b) => a - b);
    const bodySize = sorted.length ? sorted[Math.floor(sorted.length / 2)] : (parseFloat(getComputedStyle(document.body).fontSize) || 16);
    const bodySource = sorted.length ? "median of " + sorted.length + " text runs >= 40 chars" : "document.body";
    for (const r of rows) r.relative = +(r.size / bodySize).toFixed(3);
    const lum = c => { const m = (c.match(/[\d.]+/g) || [0, 0, 0]).map(Number); const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(m[0]) + 0.7152 * f(m[1]) + 0.0722 * f(m[2]); };
    for (const r of rows) {
      const a = lum(r.colour), b = lum(r.bg);
      r.contrast = +(((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)).toFixed(2));
    }
    const widest = rows.reduce((m, r) => Math.max(m, r.chars), 0);
    return { samples: rows, measure: { maxChars: widest }, bodySize, bodySource, backdrop: bg || null, collectedAt: new Date().toISOString() };
  }, backdrop || null);
}

module.exports = { TAB_LEXICON, typographyReport, relevanceReport, identityReport, expandReport, collectTypography, stepsOf };
