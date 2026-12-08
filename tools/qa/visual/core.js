"use strict";
// Objective visual QA, judgement half. The browser only COLLECTS facts (collect.js: computed styles, boxes, hit-test results); everything that decides
// pass or fail lives here as pure functions of those facts, so each rule is unit-tested without a browser (tests/qa-visual-core.test.js) and can be
// shown to fail on injected defects (tools/qa/visual-audit.js --calibrate).
//
// Standards used (thresholds are data, not code, see THRESHOLDS):
//   WCAG 2.2 AA 1.4.3  text contrast >= 4.5:1, large text (>= 24 px, or >= 18.66 px bold) >= 3:1
//   WCAG 2.2 AA 1.4.11 non-text contrast (focus indicator, state indicator) >= 3:1
//   WCAG 2.2 AA 2.4.7 / 2.4.11  keyboard focus visible and not hidden by other content
//   WCAG 2.2 AA 1.4.4 / 1.4.10  text enlarged to 200 %, reflow: no loss of content or function
//   Republic reading-comfort target: 7:1 for normal-size core text (advisory, severity "low")
const crypto = require("node:crypto");
const SCHEMA = "republic.visual.findings/1";
const THRESHOLDS = {
  textContrast: 4.5, largeTextContrast: 3, comfortContrast: 7, nonTextContrast: 3,
  largePx: 24, largeBoldPx: 18.66, bgPercentile: 0.05,
  controlVisibleMin: 0.98, hitMin: 0.8, tinyTarget: 24,
  stateBgContrast: 1.3, stateInkContrast: 1.5, stateBgDeltaE: 10, stateInkDeltaE: 15, focusChangedPx: 8, focusMinRatio: 3,
  clipTolerancePx: 1.5, headingNearPx: 900,
};
const SEVERITY = ["blocker", "high", "medium", "low", "review"];
const rank = s => SEVERITY.indexOf(s);

// ----------------------------------------------------------------------------------------------------- colour math
const lin = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
const lum = c => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
/** fg over bg with the foreground's alpha (0..1); returns [r,g,b]. */
const over = (fg, a, bg) => [0, 1, 2].map(i => fg[i] * a + bg[i] * (1 - a));
/** CIE76 colour difference in Lab (D65): hue counts, which a luminance ratio cannot see (gold text against grey text has a small luminance ratio and a plain difference). */
const lab = c => { const f = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }, [r, g, b] = [f(c[0]), f(c[1]), f(c[2])], X = (r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047, Y = r * 0.2126 + g * 0.7152 + b * 0.0722, Z = (r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883, t = v => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116); return [116 * t(Y) - 16, 500 * (t(X) - t(Y)), 200 * (t(Y) - t(Z))]; };
const deltaE = (a, b) => { const x = lab(a), y = lab(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
const hex = c => "#" + c.slice(0, 3).map(v => Math.round(v).toString(16).padStart(2, "0")).join("");
const isLarge = (px, bold) => px >= THRESHOLDS.largePx || (px >= THRESHOLDS.largeBoldPx && bold);
const round = (n, d = 2) => (Number.isFinite(n) ? +n.toFixed(d) : n);

/** Sample background pixels under the given rects (text hidden), at most ~`cap` points. Returns [[r,g,b],...]. `img` is {w,h,data} RGBA. */
function samplePixels(img, rects, cap = 600) {
  const pts = []; let area = 0;
  for (const r of rects) area += Math.max(0, r.w) * Math.max(0, r.h);
  const step = Math.max(1, Math.ceil(Math.sqrt(area / cap)));
  for (const r of rects) {
    const x0 = Math.max(0, Math.floor(r.x)), y0 = Math.max(0, Math.floor(r.y)), x1 = Math.min(img.w, Math.ceil(r.x + r.w)), y1 = Math.min(img.h, Math.ceil(r.y + r.h));
    for (let y = y0; y < y1; y += step) for (let x = x0; x < x1; x += step) { const o = (y * img.w + x) * 4; pts.push([img.data[o], img.data[o + 1], img.data[o + 2]]); }
  }
  return pts;
}
/** Contrast of the (alpha-composited) foreground against every sampled background pixel: the worst pixel and the 5th percentile. */
function contrastOver(fg, alpha, bgPixels) {
  const rs = bgPixels.map(b => ratio(over(fg, alpha, b), b)).sort((a, b) => a - b);
  if (!rs.length) return null;
  const at = q => rs[Math.min(rs.length - 1, Math.floor(q * rs.length))];
  return { min: rs[0], p05: at(THRESHOLDS.bgPercentile), median: at(0.5), n: rs.length, worstBg: hex(bgPixels[0]), };
}
/** Same, but also returns the background colour at the worst sample (for reporting). */
function worstContrast(fg, alpha, bgPixels) {
  let worst = null; const rs = [];
  for (const b of bgPixels) { const r = ratio(over(fg, alpha, b), b); rs.push(r); if (!worst || r < worst.r) worst = { r, b }; }
  if (!rs.length) return null; rs.sort((a, b) => a - b);
  const q = rs[Math.min(rs.length - 1, Math.floor(THRESHOLDS.bgPercentile * rs.length))];
  return { min: worst.r, p05: q, median: rs[rs.length >> 1], n: rs.length, worstBg: hex(worst.b) };
}

// ----------------------------------------------------------------------------------------------------- findings
const stable = o => JSON.stringify(o, Object.keys(o).sort());
function findingId(check, scenario, state, selector, extra) {
  return check + ":" + crypto.createHash("sha1").update([check, scenario, state && state.label, selector, extra || ""].join("\u0001")).digest("hex").slice(0, 10);
}
/** The one constructor every check uses, so every finding carries the same fields. */
function finding(f) {
  const o = {
    id: findingId(f.check, f.scenario, f.state, f.selector, f.key), check: f.check, severity: f.severity, scenario: f.scenario, state: f.state || null,
    selector: f.selector, text: f.text == null ? null : String(f.text).slice(0, 80), rect: f.rect || null,
    measurement: f.measurement, threshold: f.threshold, standard: f.standard || null, message: f.message,
    evidence: f.evidence || { screenshot: null, crop: f.rect ? cropOf(f.rect, f.state) : null },
    source: f.source || null,
    assertion: f.assertion || assertionOf(f),
  };
  return o;
}
const PAD = 8;
function cropOf(r, state) { const W = state && state.viewport ? state.viewport[0] : 1e9, H = state && state.viewport ? state.viewport[1] : 1e9; const x = Math.max(0, Math.floor(r.x - PAD)), y = Math.max(0, Math.floor(r.y - PAD)); return { x, y, w: Math.max(1, Math.min(W - x, Math.ceil(r.w + 2 * PAD))), h: Math.max(1, Math.min(H - y, Math.ceil(r.h + 2 * PAD))) }; }
/** A machine-checkable statement that holds when the defect is fixed: re-run the same scenario and state, measure the same thing, compare. */
function assertionOf(f) { return { scenario: f.scenario, state: f.state && f.state.label, check: f.check, selector: f.selector, metric: f.measurement && f.measurement.metric, op: f.threshold && f.threshold.op, value: f.threshold && f.threshold.value }; }

// ----------------------------------------------------------------------------------------------------- checks (pure)
/** items: collected text facts; img: screenshot taken with all text made transparent. */
/** Share of sampled pixels under the rects that differ between the normal screenshot and the one with the text hidden: ~0 means the glyphs are not painted there (covered by a painted bar, clipped, or fully transparent). */
function paintedShare(imgText, imgBg, rects) {
  if (!imgText) return 1; let n = 0, d = 0, area = 0; for (const r of rects) area += r.w * r.h; const step = Math.max(1, Math.ceil(Math.sqrt(area / 800)));
  for (const r of rects) for (let y = Math.max(0, Math.floor(r.y)); y < Math.min(imgBg.h, Math.ceil(r.y + r.h)); y += step) for (let x = Math.max(0, Math.floor(r.x)); x < Math.min(imgBg.w, Math.ceil(r.x + r.w)); x += step) { const o = (y * imgBg.w + x) * 4; n++; if (Math.abs(imgText.data[o] - imgBg.data[o]) + Math.abs(imgText.data[o + 1] - imgBg.data[o + 1]) + Math.abs(imgText.data[o + 2] - imgBg.data[o + 2]) > 12) d++; }
  return n ? d / n : 1;
}
/** Background pixels around the glyphs themselves: where the normal and the text-hidden screenshots differ (a glyph is painted there), widened by 2 px so strokes whose colour equals the background are still represented.
 *  Decorations inside the line box that are the same in both screenshots (a badge's ring, a rule, a shadow edge) are not the background the text is read against and stay out. Returns null when too few glyph pixels exist (tiny or unpainted text): the caller then samples the whole line box. */
function glyphPixels(img, imgText, rects, cap = 900) {
  if (!imgText) return null; const keep = new Map();
  for (const r of rects) {
    const x0 = Math.max(0, Math.floor(r.x)), y0 = Math.max(0, Math.floor(r.y)), x1 = Math.min(img.w, Math.ceil(r.x + r.w)), y1 = Math.min(img.h, Math.ceil(r.y + r.h));
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const o = (y * img.w + x) * 4; if (Math.abs(imgText.data[o] - img.data[o]) + Math.abs(imgText.data[o + 1] - img.data[o + 1]) + Math.abs(imgText.data[o + 2] - img.data[o + 2]) > 24) for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const xx = x + dx, yy = y + dy; if (xx >= x0 && xx < x1 && yy >= y0 && yy < y1) keep.set(yy * img.w + xx, 1); } }
  }
  if (keep.size < 12) return null; const ks = [...keep.keys()], step = Math.max(1, Math.ceil(ks.length / cap)), pts = [];
  for (let i = 0; i < ks.length; i += step) { const o = ks[i] * 4; pts.push([img.data[o], img.data[o + 1], img.data[o + 2]]); }
  return pts;
}
function judgeContrast(items, img, ctx, imgText, onReading) {
  const out = [], review = [], measured = { halo: 0, glyph: 0, box: 0 }; let hidden = 0;
  for (let t of items) {
    const base = { scenario: ctx.scenario, state: ctx.state, selector: t.sel, text: t.text, rect: t.rects[0] };
    const painted = imgText ? paintedShare(imgText, img, t.rects.filter(r => r.w > 0 && r.h > 0)) : 1;
    // text that another element fully covers is not visible to a person: it is not a contrast question (a covered control is the occlusion check's business), but it is counted
    // a line more than a quarter covered is not measured here (it is clear in another view of the page); a smaller covered part is cut out of the measured area
    if (t.covered && (t.coveredShare == null || t.coveredShare >= 0.25 || !(t.clearRects && t.clearRects.length))) { hidden++; continue; }
    // scrolled past and touching a fixed bar: the bar's edge and shadow are not this line's background; the line is measured in the view where it is clear
    if (t.nearBar && ctx.state && (ctx.state.label === "end-of-page" || (ctx.state.scroll && ctx.state.scroll[1] > 0))) { hidden++; continue; }
    if (t.clearRects && t.clearRects.length) t = { ...t, rects: t.clearRects };
    if (painted < 0.01 && t.size < 9) { out.push(finding({ ...base, check: "text.tiny", severity: "low", key: "tiny", measurement: { metric: "font-size", value: round(t.size, 1), unit: "px" }, threshold: { op: ">=", value: 9 }, standard: "legibility (advisory)", message: `"${t.text}" is set at ${round(t.size, 1)} px and barely paints` })); continue; }
    // `t.svg` now means only the SVG text whose paint is not a solid colour (a gradient or pattern fill): text drawn with one
    // solid fill is measured from its pixels like any other text, against the halo that sits behind the glyphs
    const why = painted < 0.01 ? "not painted in this view (covered by painted content, clipped, or fully transparent)" : t.effects.length ? "text uses " + t.effects.join(", ") : t.svg ? "SVG text painted with a fill or stroke that is not a solid colour" : null;
    if (why) { review.push(finding({ ...base, check: "contrast.unresolved", severity: "review", measurement: { metric: "contrast", value: null, reason: why }, threshold: { op: ">=", value: null }, message: `contrast of "${t.text}" cannot be computed from pixels: ${why}; needs review` })); continue; }
    const rects = t.rects.filter(r => r.w > 0 && r.h > 0); if (!rects.length || t.alpha <= 0) continue;
    // Haloed lettering (an opaque stroke painted under the glyphs) is judged against that stroke: it is the colour every glyph is
    // drawn inside, and it is what keeps the label legible where a state fill meets a border or the sea. Everything else is judged
    // on the pixels behind the text.
    const halo = Array.isArray(t.halo) && t.halo.length === 3 ? t.halo : null;
    const gp = glyphPixels(img, imgText, rects), bgs = gp || samplePixels(img, rects); const m = worstContrast(t.color, t.alpha, halo ? [halo] : bgs); if (!m) continue;
    const large = isLarge(t.size, t.bold), need = large ? THRESHOLDS.largeTextContrast : THRESHOLDS.textContrast;
    measured[halo ? "halo" : gp ? "glyph" : "box"]++;
    const measurement = { metric: "contrast", value: round(m.p05), worst: round(m.min), unit: ":1", fg: hex(t.color) + (t.alpha < 1 ? ` @${round(t.alpha)}` : ""), worstBackground: m.worstBg, samples: m.n, basis: halo ? "halo" : gp ? "glyph-pixels" : "line-box", ...(halo ? { halo: hex(halo) } : {}), sizePx: round(t.size, 1), large };
    if (t.disabled) continue; // WCAG exempts inactive components
    if (onReading) onReading({ selector: t.sel, text: t.text, value: measurement.value, threshold: need, basis: measurement.basis });
    if (m.p05 < need) out.push(finding({ ...base, check: "contrast.text", severity: m.p05 < 3 ? "high" : "medium", measurement, threshold: { op: ">=", value: need }, standard: "WCAG 2.2 1.4.3", message: `"${t.text}" has ${round(m.p05)}:1 contrast, below ${need}:1` }));
    else if (!large && t.core && m.p05 < THRESHOLDS.comfortContrast) out.push(finding({ ...base, check: "contrast.comfort", severity: "low", measurement, threshold: { op: ">=", value: THRESHOLDS.comfortContrast }, standard: "Republic reading-comfort target", message: `"${t.text}" meets AA but is below the ${THRESHOLDS.comfortContrast}:1 comfort target (${round(m.p05)}:1)` }));
  }
  return { findings: out, review, hidden, measured };
}

/** controls: [{sel,name,rect,vis:{frac},hits:[{hit:'self'|'other'|'none',by}],fixedCover,disabled,w,h}] */
function judgeControls(controls, ctx) {
  const out = [];
  for (const c of controls) {
    const base = { scenario: ctx.scenario, state: ctx.state, selector: c.sel, text: c.name, rect: c.rect };
    const total = c.hits.length; if (!total) continue;
    const self = c.hits.filter(h => h.hit === "self").length / total, others = [...new Set(c.hits.filter(h => h.hit === "other").map(h => h.by))];
    if (c.vis < THRESHOLDS.controlVisibleMin && c.vis > 0.05 && !c.scrollReach && !(c.reach && c.reach.clear)) out.push(finding({ ...base, check: "occlusion.cut-off", severity: "high", measurement: { metric: "visible-fraction", value: round(c.vis), unit: "share of control inside its visible area" }, threshold: { op: ">=", value: THRESHOLDS.controlVisibleMin }, standard: "WCAG 2.2 2.4.11 / 1.4.10", message: `"${c.name}" is only ${Math.round(c.vis * 100)}% inside what a person can see and no scroll position brings it fully into view` }));
    if (self < THRESHOLDS.hitMin && c.vis >= 0.3) {
      const centre = c.hits.find(h => h.centre), dead = centre && centre.hit !== "self", trapped = c.reach ? !c.reach.clear : !!(c.trial && c.trial.blocked), straddle = self > 0;
      // a control that is covered here but clear after scrolling is below the fold, not lost; only report it where a person first sees it, never again at the end of the page
      if (!trapped && ctx.state && ctx.state.label === "end-of-page") continue;
      // where a control is merely below the fold, severity follows its role: scenario-declared critical controls (a decision, the primary action) are held to "visible at first view"
      const severity = trapped ? "blocker" : c.critical ? (straddle ? "high" : "medium") : "low";
      out.push(finding({ ...base, check: "occlusion.hit-test", severity, measurement: { metric: "hit-share", value: round(self), unit: "share of 35 probe points (7x5 grid including edges and corners) that reach the control", coveredBy: others.slice(0, 3), centreReached: !dead, bestShareWhenScrolled: c.reach ? c.reach.best : null, trapped }, threshold: { op: ">=", value: THRESHOLDS.hitMin }, standard: "WCAG 2.2 2.4.11", message: `"${c.name}" is covered by ${others.slice(0, 2).join(", ") || "something"}: ${Math.round(self * 100)}% of probe points reach it${trapped ? "; no scroll position brings it clear (trapped)" : straddle ? "; half hidden at first view, clear after scrolling" : "; hidden at first view, clear after scrolling"}` }));
    }
    // blind spots of a coarse grid: a bar that hides only a strip (the bottom row of a button) or only the words inside it still leaves most probe points clear
    if (self >= THRESHOLDS.hitMin && c.vis >= 0.3) {
      const rows = {}, cols = {}; for (const h of c.hits) { (rows[h.row] = rows[h.row] || []).push(h); (cols[h.col] = cols[h.col] || []).push(h); }
      const dead = g => g && g.length && g.every(h => h.hit === "other"), strips = [dead(rows[0]) && "top", dead(rows[4]) && "bottom", dead(cols[0]) && "left", dead(cols[6]) && "right"].filter(Boolean);
      const lab = c.label && c.label.n >= 3 ? c.label.covered / c.label.n : 0, trapped = c.reach ? !c.reach.clear : !!(c.trial && c.trial.blocked);
      const skip = !trapped && ctx.state && ctx.state.label === "end-of-page", severity = trapped ? "blocker" : c.critical ? "high" : "low";
      if (lab > 0 && !skip) out.push(finding({ ...base, check: "occlusion.label", severity, key: "label", measurement: { metric: "label-covered", value: round(lab), unit: "share of probe points on the control's words that another element covers", coveredBy: (c.label.by || []).slice(0, 3), controlHitShare: round(self), trapped }, threshold: { op: "==", value: 0 }, standard: "WCAG 2.2 2.4.11", message: `part of the words on "${c.name}" is covered by ${(c.label.by || []).slice(0, 2).join(", ") || "something"} (${Math.round(lab * 100)}% of the label), although most of the button is clear` }));
      else if (strips.length && !skip) out.push(finding({ ...base, check: "occlusion.edge-strip", severity: trapped ? "blocker" : c.critical ? "medium" : "low", key: "strip", measurement: { metric: "covered-edge", value: strips.join("+"), unit: "side whose whole probe row is covered", controlHitShare: round(self), trapped }, threshold: { op: "==", value: 0 }, standard: "WCAG 2.2 2.4.11", message: `the ${strips.join(" and ")} edge of "${c.name}" is covered by another element` }));
    }
    if (!c.disabled && Math.min(c.rect.w, c.rect.h) < THRESHOLDS.tinyTarget && c.vis >= 0.5 && !c.inline) out.push(finding({ ...base, check: "target.small", severity: "low", measurement: { metric: "min-side", value: round(Math.min(c.rect.w, c.rect.h), 1), unit: "px" }, threshold: { op: ">=", value: THRESHOLDS.tinyTarget }, standard: "WCAG 2.2 2.5.8", message: `"${c.name}" is ${Math.round(c.rect.w)}x${Math.round(c.rect.h)} px, below the ${THRESHOLDS.tinyTarget} px target size` }));
    if (c.trial && c.trial.blocked) out.push(finding({ ...base, check: "occlusion.click", severity: "blocker", key: "trial", measurement: { metric: "click-actionability", value: 0, interceptedBy: c.trial.by }, threshold: { op: "==", value: 1 }, standard: "WCAG 2.2 2.4.11", message: `a real click on "${c.name}" is intercepted by ${c.trial.by}` }));
  }
  return out;
}

/** clips: [{sel,text,overX,overY,ellipsis,clamp,labelled,rect,kind}] */
function judgeClips(clips, ctx) {
  const out = [];
  for (const c of clips) {
    const base = { scenario: ctx.scenario, state: ctx.state, selector: c.sel, text: c.text, rect: c.rect }, over = Math.max(c.overX, c.overY);
    if (over <= THRESHOLDS.clipTolerancePx) continue;
    if (c.ellipsis || c.clamp) { if (!c.labelled) out.push(finding({ ...base, check: "clip.truncated", severity: "low", measurement: { metric: "hidden-px", value: round(over, 1), unit: "px", how: c.ellipsis ? "ellipsis" : "line-clamp" }, threshold: { op: "<=", value: 0 }, standard: "WCAG 2.2 1.4.4 (advisory)", message: `"${c.text}" is shortened with ${c.ellipsis ? "an ellipsis" : "a line clamp"} and the full text is not available as a title or label` })); continue; }
    out.push(finding({ ...base, check: "clip.text", severity: over > 12 || c.overY > c.rect.h * 0.3 ? "high" : "medium", measurement: { metric: "clipped-px", value: round(over, 1), unit: "px", overX: round(c.overX, 1), overY: round(c.overY, 1), by: c.clippedBy }, threshold: { op: "<=", value: THRESHOLDS.clipTolerancePx }, standard: "WCAG 2.2 1.4.4 / 1.4.10", message: `"${c.text}" is cut off by ${c.clippedBy || "its container"} by ${round(over, 1)} px` }));
  }
  return out;
}

/** focus: [{sel,name,rect,changedPx,maxRatio,ring,fullyVisible,coveredBy,order}] */
function judgeFocus(list, ctx) {
  const out = [];
  for (const f of list) {
    const base = { scenario: ctx.scenario, state: ctx.state, selector: f.sel, text: f.name, rect: f.rect };
    if (f.changedPx < THRESHOLDS.focusChangedPx || f.maxRatio < THRESHOLDS.focusMinRatio) out.push(finding({ ...base, check: "focus.indicator", severity: f.changedPx < THRESHOLDS.focusChangedPx ? "high" : "medium", measurement: { metric: "focus-contrast", value: round(f.maxRatio), changedPx: f.changedPx, unit: ":1", ring: f.ring }, threshold: { op: ">=", value: THRESHOLDS.focusMinRatio }, standard: "WCAG 2.2 2.4.7 / 1.4.11", message: f.changedPx < THRESHOLDS.focusChangedPx ? `"${f.name}" shows no visible change when it receives keyboard focus` : `the focus indicator on "${f.name}" reaches only ${round(f.maxRatio)}:1 against the unfocused state` }));
    if (!f.fullyVisible || f.coveredBy) out.push(finding({ ...base, check: "focus.obscured", severity: "high", key: "obscured", measurement: { metric: "visible-after-focus", value: f.fullyVisible ? 1 : 0, coveredBy: f.coveredBy || null }, threshold: { op: "==", value: 1 }, standard: "WCAG 2.2 2.4.11", message: `"${f.name}" is ${f.coveredBy ? "covered by " + f.coveredBy : "partly outside the window"} after receiving keyboard focus` }));
  }
  return out;
}

/** groups: [{sel,items:[{sel,name,state:'on'|'off'|'disabled'|'enabled',sig:{bg,color,fontWeight,deco,border,outline,shadow,opacity},rect}]}] */
function judgeStates(groups, ctx) {
  const out = [];
  for (const g of groups) {
    const on = g.items.filter(i => i.state === "on"), off = g.items.filter(i => i.state === "off"); if (!on.length || !off.length) continue;
    for (const a of on.slice(0, 2)) { const b = off[0], d = sigDiff(a.sig, b.sig);
      if (!d.distinct) out.push(finding({ scenario: ctx.scenario, state: ctx.state, selector: a.sel, text: a.name, rect: a.rect, check: "state.indistinct", severity: "high", key: b.sel, measurement: { metric: "state-difference", value: 0, comparedWith: b.sel, differs: d.differs }, threshold: { op: ">", value: 0 }, standard: "WCAG 2.2 1.4.1 / 1.4.11", message: `the selected "${a.name}" looks the same as unselected "${b.name}"` }));
      else if (d.colourOnly) out.push(finding({ scenario: ctx.scenario, state: ctx.state, selector: a.sel, text: a.name, rect: a.rect, check: "state.colour-only", severity: "low", key: b.sel, measurement: { metric: "state-difference", value: round(d.bgRatio), differs: d.differs, unit: ":1" }, threshold: { op: ">=", value: THRESHOLDS.stateBgContrast }, standard: "WCAG 2.2 1.4.1", message: `"${a.name}" is marked as selected by colour alone (${d.differs.join(", ")})` })); }
  }
  for (const g of groups) { const dis = g.items.filter(i => i.state === "disabled"), en = g.items.filter(i => i.state === "enabled"); if (!dis.length || !en.length) continue;
    const a = dis[0], b = en[0], d = sigDiff(a.sig, b.sig); if (!d.distinct) out.push(finding({ scenario: ctx.scenario, state: ctx.state, selector: a.sel, text: a.name, rect: a.rect, check: "state.disabled-indistinct", severity: "medium", key: b.sel, measurement: { metric: "state-difference", value: 0, comparedWith: b.sel }, threshold: { op: ">", value: 0 }, standard: "WCAG 2.2 1.4.1", message: `disabled "${a.name}" looks the same as enabled "${b.name}"` })); }
  return out;
}
/** Computed-style signatures are compared by measurable change, not by string inequality. */
function sigDiff(a, b) {
  const differs = [];
  const bgRatio = a.bg && b.bg ? ratio(a.bg, b.bg) : 1, inkRatio = a.color && b.color ? ratio(a.color, b.color) : 1;
  if (bgRatio >= THRESHOLDS.stateBgContrast || (a.bg && b.bg && deltaE(a.bg, b.bg) >= THRESHOLDS.stateBgDeltaE)) differs.push("background");
  if (inkRatio >= THRESHOLDS.stateInkContrast || (a.color && b.color && deltaE(a.color, b.color) >= THRESHOLDS.stateInkDeltaE)) differs.push("text colour");
  const nonColour = [];
  if (Math.abs((+a.fontWeight || 400) - (+b.fontWeight || 400)) >= 200) nonColour.push("weight");
  if ((a.deco || "none") !== (b.deco || "none")) nonColour.push("underline");
  if ((a.border || "") !== (b.border || "") && !/^(none|0px)/.test(a.border || "") !== !/^(none|0px)/.test(b.border || "")) nonColour.push("border");
  if ((a.outline || "") !== (b.outline || "")) nonColour.push("outline");
  if ((a.shadow || "none") !== (b.shadow || "none")) nonColour.push("shadow");
  if (Math.abs((+a.opacity || 1) - (+b.opacity || 1)) >= 0.2) differs.push("opacity");
  const all = [...differs, ...nonColour];
  return { distinct: all.length > 0, differs: all, colourOnly: all.length > 0 && !nonColour.length, bgRatio, inkRatio };
}

/** headings: [{sel,text,norm,level,rect,container,hasContentAfter,titleLike,order,sectionText}] in document order */
function judgeHeadings(hs, ctx) {
  const out = [], by = new Map();
  for (const h of hs) { if (!h.titleLike || !h.norm) continue; const k = h.container + "\u0001" + h.norm; (by.get(k) || by.set(k, []).get(k)).push(h); }
  for (const [, list] of by) if (list.length > 1) {
    const [a, b] = list, gap = Math.abs(b.rect.y - a.rect.y), near = gap <= THRESHOLDS.headingNearPx;
    if (near) out.push(finding({ scenario: ctx.scenario, state: ctx.state, selector: b.sel, text: b.text, rect: b.rect, check: "heading.duplicate", severity: gap < 400 ? "medium" : "low", key: a.sel, measurement: { metric: "duplicate-titles", value: list.length, firstAt: a.sel, gapPx: Math.round(gap) }, threshold: { op: "==", value: 1 }, standard: "WCAG 2.2 2.4.6 (headings describe topic)", message: `the title "${a.text}" appears ${list.length} times within ${Math.round(gap)} px in the same section` }));
  }
  for (const h of hs) if (h.titleLike && h.norm && !h.hasContentAfter && h.visible !== false) out.push(finding({ scenario: ctx.scenario, state: ctx.state, selector: h.sel, text: h.text, rect: h.rect, check: "section.empty", severity: "medium", measurement: { metric: "content-after-heading", value: 0, sectionTextChars: h.sectionText || 0 }, threshold: { op: ">=", value: 1 }, standard: "WCAG 2.2 2.4.6 / editorial", message: `the heading "${h.text}" has nothing under it (no text, control, image or explanation)` }));
  return out;
}

/** Text-scale pass: findings produced at 100 % and at 200 % are compared; only defects that appear because of scaling are reported as scale findings. */
function newAtScale(base, scaled) { const had = new Set(base.map(f => f.check + "|" + f.selector)); return scaled.filter(f => !had.has(f.check + "|" + f.selector)); }

function sortFindings(list) { return list.slice().sort((a, b) => rank(a.severity) - rank(b.severity) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)); }
function summarize(list) { const s = Object.fromEntries(SEVERITY.map(k => [k, 0])), byCheck = {}; for (const f of list) { s[f.severity]++; byCheck[f.check] = (byCheck[f.check] || 0) + 1; } return { total: list.length, bySeverity: s, byCheck }; }

/** Contract check for a findings document (what Freebuff's critique and the dashboard may rely on). Returns a list of problems. */
function validateDocument(doc) {
  const p = []; if (!doc || typeof doc !== "object") return ["document is not an object"];
  if (doc.schema !== SCHEMA) p.push("wrong schema");
  for (const k of ["revision", "tool", "environment", "scenarios", "findings", "review", "summary"]) if (!(k in doc)) p.push("missing " + k);
  const ids = new Set();
  for (const f of [...(doc.findings || []), ...(doc.review || [])]) {
    const w = f && f.id || "?";
    for (const k of ["id", "check", "severity", "scenario", "state", "selector", "measurement", "threshold", "message", "evidence", "source", "assertion"]) if (!(k in f)) p.push(`${w}: missing ${k}`);
    if (!SEVERITY.includes(f.severity)) p.push(`${w}: bad severity`);
    if (ids.has(f.id)) p.push(`${w}: duplicate id`); ids.add(f.id);
    if (f.threshold && !["<=", ">=", "==", ">", "<"].includes(f.threshold.op)) p.push(`${w}: bad threshold op`);
    if (f.rect && !["x", "y", "w", "h"].every(k => Number.isFinite(f.rect[k]))) p.push(`${w}: rect must be numeric`);
    if (f.assertion && (f.assertion.check !== f.check || f.assertion.selector !== f.selector)) p.push(`${w}: assertion does not match the finding`);
  }
  return p;
}
module.exports = { paintedShare, deltaE, SCHEMA, THRESHOLDS, SEVERITY, lum, ratio, over, hex, isLarge, samplePixels, worstContrast, contrastOver, finding, findingId, judgeContrast, judgeControls, judgeClips, judgeFocus, judgeStates, judgeHeadings, sigDiff, newAtScale, sortFindings, summarize, validateDocument, cropOf, assertionOf, stable };
