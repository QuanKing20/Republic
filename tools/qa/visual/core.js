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
  clipTolerancePx: 1.5, headingNearPx: 900, damageBandPx: 16, clipEdgePx: 4, clipEdgeMinPx: 2,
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
const rectIntersect = (a, b) => { if (!a || !b) return null; const x = Math.max(a.x, b.x), y = Math.max(a.y, b.y), x1 = Math.min(a.x + a.w, b.x + b.w), y1 = Math.min(a.y + a.h, b.y + b.h); return x1 - x > 0 && y1 - y > 0 ? { x, y, w: x1 - x, h: y1 - y } : null; };
const rectUnion = list => { const rs = list.filter(Boolean); if (!rs.length) return null; const x = Math.min(...rs.map(r => r.x)), y = Math.min(...rs.map(r => r.y)), x1 = Math.max(...rs.map(r => r.x + r.w)), y1 = Math.max(...rs.map(r => r.y + r.h)); return { x, y, w: x1 - x, h: y1 - y }; };
const sameRect = (a, b) => !!a && !!b && Math.abs(a.x - b.x) < 0.51 && Math.abs(a.y - b.y) < 0.51 && Math.abs(a.w - b.w) < 0.51 && Math.abs(a.h - b.h) < 0.51;
const clampN = (n, a, b) => Math.max(a, Math.min(b, n));
const viewportRect = ctx => ctx && ctx.state && ctx.state.viewport ? { x: 0, y: 0, w: ctx.state.viewport[0], h: ctx.state.viewport[1] } : null;
/** Line boxes of one text element. One line can arrive as several uncovered runs (clearRects), so runs sharing a
 *  vertical band are one line: the judgement and the reported region must name the line, not the first run on it. */
function lineRects(rects) {
  const groups = [];
  for (const r of rects.filter(r => r && r.w > 0 && r.h > 0).slice().sort((a, b) => a.y - b.y || a.x - b.x)) {
    const g = groups.find(g => Math.min(g.y + g.h, r.y + r.h) - Math.max(g.y, r.y) >= Math.min(g.h, r.h) * 0.5);
    if (!g) groups.push({ ...r });
    else Object.assign(g, { x: Math.min(g.x, r.x), y: Math.min(g.y, r.y), w: Math.max(g.x + g.w, r.x + r.w) - Math.min(g.x, r.x), h: Math.max(g.y + g.h, r.y + r.h) - Math.min(g.y, r.y) });
  }
  return groups;
}

/** Sample background pixels under the given rects (text hidden), at most ~`cap` points, keeping each point's
 *  coordinates so that a failure can be located as well as measured. */
function samplePoints(img, rects, cap = 600) {
  const pts = []; let area = 0;
  for (const r of rects) area += Math.max(0, r.w) * Math.max(0, r.h);
  const step = Math.max(1, Math.ceil(Math.sqrt(area / cap)));
  for (const r of rects) {
    const x0 = Math.max(0, Math.floor(r.x)), y0 = Math.max(0, Math.floor(r.y)), x1 = Math.min(img.w, Math.ceil(r.x + r.w)), y1 = Math.min(img.h, Math.ceil(r.y + r.h));
    for (let y = y0; y < y1; y += step) for (let x = x0; x < x1; x += step) { const o = (y * img.w + x) * 4; pts.push({ x, y, c: [img.data[o], img.data[o + 1], img.data[o + 2]] }); }
  }
  return pts;
}
function samplePixels(img, rects, cap = 600) { return samplePoints(img, rects, cap).map(p => p.c); }
/** Contrast at every sampled point, keeping the coordinates: a line is judged and located as a whole (Opencode's per-line
 *  judgement, with the point coordinates Freebuff's damage bands need). */
function contrastSamples(fg, alpha, points) {
  if (!points || !points.length) return null;
  // Background colours repeat heavily on a real page (flat panels, paper, ink); the ratio is a pure function of the colour,
  // so one lookup per distinct colour keeps per-line sampling cheap without changing a single measured value.
  const memo = new Map();
  const rows = points.map(p => { const bg = p.c || p.rgb, k = (bg[0] << 16) | (bg[1] << 8) | bg[2]; let r = memo.get(k); if (r === undefined) { r = ratio(over(fg, alpha, bg), bg); memo.set(k, r); } return { x: p.x, y: p.y, r, bg }; });
  const values = rows.map(s => s.r).sort((a, b) => a - b), worst = rows.reduce((a, b) => (b.r < a.r ? b : a));
  const at = q => values[Math.min(values.length - 1, Math.floor(q * values.length))];
  return { min: worst.r, p05: at(THRESHOLDS.bgPercentile), median: at(0.5), n: rows.length, worstBg: hex(worst.bg), samples: rows };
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
  let worst = null; const rs = [], memo = new Map();
  for (const b of bgPixels) { const k = (b[0] << 16) | (b[1] << 8) | b[2]; let r = memo.get(k); if (r === undefined) { r = ratio(over(fg, alpha, b), b); memo.set(k, r); } rs.push(r); if (!worst || r < worst.r) worst = { r, b }; }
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
/** Share of sampled pixels under the rects that differ between the normal screenshot and the one with the text
 *  hidden: ~0 means the glyphs are not painted there (covered by a painted bar, clipped, or fully transparent).
 *  Each line box is sampled on its own budget: one shared step over a 36-line paragraph can be coarser than the
 *  leading, run between every row of glyphs, and report a fully painted paragraph as not painted. */
function paintedShare(imgText, imgBg, rects) {
  if (!imgText) return 1; let n = 0, d = 0;
  for (const r of rects) {
    const area = Math.max(1, r.w * r.h), step = Math.max(1, Math.ceil(Math.sqrt(area / 800)));
    for (let y = Math.max(0, Math.floor(r.y)); y < Math.min(imgBg.h, Math.ceil(r.y + r.h)); y += step) for (let x = Math.max(0, Math.floor(r.x)); x < Math.min(imgBg.w, Math.ceil(r.x + r.w)); x += step) { const o = (y * imgBg.w + x) * 4; n++; if (Math.abs(imgText.data[o] - imgBg.data[o]) + Math.abs(imgText.data[o + 1] - imgBg.data[o + 1]) + Math.abs(imgText.data[o + 2] - imgBg.data[o + 2]) > 12) d++; }
  }
  return n ? d / n : 1;
}
/** Background pixels around the glyphs themselves: where the normal and the text-hidden screenshots differ (a glyph is painted there), widened by 2 px so strokes whose colour equals the background are still represented.
 *  Decorations inside the line box that are the same in both screenshots (a badge's ring, a rule, a shadow edge) are not the background the text is read against and stay out. Returns null when too few glyph pixels exist (tiny or unpainted text): the caller then samples the whole line box.
 *  Each point keeps its pixel coordinates, so a failure can be located instead of attributed to the whole line. */
function glyphPoints(img, imgText, rects, cap = 900) {
  if (!imgText) return null; const keep = new Map();
  for (const r of rects) {
    const x0 = Math.max(0, Math.floor(r.x)), y0 = Math.max(0, Math.floor(r.y)), x1 = Math.min(img.w, Math.ceil(r.x + r.w)), y1 = Math.min(img.h, Math.ceil(r.y + r.h));
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const o = (y * img.w + x) * 4; if (Math.abs(imgText.data[o] - img.data[o]) + Math.abs(imgText.data[o + 1] - img.data[o + 1]) + Math.abs(imgText.data[o + 2] - img.data[o + 2]) > 24) for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const xx = x + dx, yy = y + dy; if (xx >= x0 && xx < x1 && yy >= y0 && yy < y1) keep.set(yy * img.w + xx, 1); } }
  }
  if (keep.size < 12) return null; const ks = [...keep.keys()], step = Math.max(1, Math.ceil(ks.length / cap)), pts = [];
  for (let i = 0; i < ks.length; i += step) { const k = ks[i], o = k * 4; pts.push({ x: k % img.w, y: (k / img.w) | 0, c: [img.data[o], img.data[o + 1], img.data[o + 2]] }); }
  return pts;
}
function glyphPixels(img, imgText, rects, cap = 900) { const p = glyphPoints(img, imgText, rects, cap); return p ? p.map(q => q.c) : null; }
/** The line-box fallback (used when there are too few glyph pixels) with coordinates. */
function boxPoints(img, rects, cap = 600) {
  const pts = []; let area = 0; for (const r of rects) area += Math.max(0, r.w) * Math.max(0, r.h);
  const step = Math.max(1, Math.ceil(Math.sqrt(area / cap)));
  for (const r of rects) {
    const x0 = Math.max(0, Math.floor(r.x)), y0 = Math.max(0, Math.floor(r.y)), x1 = Math.min(img.w, Math.ceil(r.x + r.w)), y1 = Math.min(img.h, Math.ceil(r.y + r.h));
    for (let y = y0; y < y1; y += step) for (let x = x0; x < x1; x += step) { const o = (y * img.w + x) * 4; pts.push({ x, y, c: [img.data[o], img.data[o + 1], img.data[o + 2]] }); }
  }
  return pts;
}
/**
 * Where a contrast failure is, within one line. The line is cut into bands of about `damageBandPx`; each band's
 * 5th-percentile contrast is computed from the background pixels that belong to it, and failing bands are merged into
 * contiguous segments. The returned rect is the union of those segments, so the pale end of a readable line and the
 * illegible half of a split line are reported on their own rather than on the whole line box. When the line fails in
 * aggregate but no band does, this returns null and the caller reports the whole line: a diffuse failure has no honest
 * narrower region.
 */
function contrastDamage(points, units, fg, alpha, need) {
  if (!points || !points.length) return null;
  const groups = units.filter(r => r && r.w > 1 && r.h > 1).map(r => {
    const n = Math.max(1, Math.ceil(r.w / THRESHOLDS.damageBandPx));
    return { r, n, bands: Array.from({ length: n }, (_, i) => ({ x: r.x + r.w * i / n, x1: r.x + r.w * (i + 1) / n, y: r.y, h: r.h, ps: [] })) };
  });
  if (!groups.length) return null;
  for (const p of points) for (const g of groups) if (p.y >= g.r.y - 1 && p.y < g.r.y + g.r.h + 1 && p.x >= g.r.x && p.x < g.r.x + g.r.w) { g.bands[Math.min(g.n - 1, Math.floor((p.x - g.r.x) / (g.r.w / g.n)))].ps.push(p.c); break; }
  const bands = groups.flatMap(g => g.bands);
  for (const b of bands) b.m = b.ps.length ? worstContrast(fg, alpha, b.ps) : null;
  const measured = bands.filter(b => b.m); if (!measured.length) return null;
  const worst = measured.reduce((a, b) => (b.m.p05 < a.m.p05 ? b : a), measured[0]);
  const failing = measured.filter(b => b.m.p05 < need).sort((a, c) => a.y - c.y || a.x - c.x);
  if (!failing.length) return null;
  const segments = [];
  for (const b of failing) {
    const last = segments[segments.length - 1];
    // merge only bands that are adjacent on the same line; a second line is a second segment
    if (last && Math.abs(last.y - b.y) < 0.5 && Math.abs(last.x + last.w - b.x) < 0.51) { last.w += b.x1 - b.x; last.worst = Math.min(last.worst, b.m.p05); last.bands++; }
    else segments.push({ x: b.x, y: b.y, w: b.x1 - b.x, h: b.h, worst: b.m.p05, bands: 1 });
  }
  const x = Math.min(...segments.map(s => s.x)), y = Math.min(...segments.map(s => s.y)), X = Math.max(...segments.map(s => s.x + s.w)), Y = Math.max(...segments.map(s => s.y + s.h));
  return {
    rect: { x: round(x, 1), y: round(y, 1), w: round(X - x, 1), h: round(Y - y, 1) },
    worst: round(worst.m.p05), bands: measured.length, failing: failing.length, worstAt: { x: round(worst.x, 1), y: round(worst.y, 1) },
    segments: segments.slice(0, 6).map(s => ({ x: round(s.x, 1), y: round(s.y, 1), w: round(s.w, 1), h: round(s.h, 1), contrast: round(s.worst), bands: s.bands })),
  };
}
/** Every box that clips the text, nearest ancestor first. Nested clipping is the intersection of all of them; older
 *  facts carry a single `clipRect`. */
function clipRegions(c) { return (Array.isArray(c.clipRects) && c.clipRects.length ? c.clipRects : c.clipRect ? [c.clipRect] : []).filter(Boolean); }
/** A thin band along the side of `region` that `target` vanished behind, aligned with the target's extent. This is for
 *  text a person cannot see at all: the honest pointer is the cut edge, never a rectangle around hidden glyphs. */
function edgeBand(region, target, depth) {
  if (!region) return null;
  const d = Math.max(2, Math.min(depth, region.w, region.h));
  const gaps = [["left", Math.max(0, region.x - (target.x + target.w))], ["right", Math.max(0, target.x - (region.x + region.w))], ["top", Math.max(0, region.y - (target.y + target.h))], ["bottom", Math.max(0, target.y - (region.y + region.h))]].sort((a, b) => b[1] - a[1]);
  const side = gaps[0][1] > 0 ? gaps[0][0] : "bottom";
  if (side === "left" || side === "right") { const h = clampN(target.h, 2, region.h); return { x: side === "left" ? region.x : region.x + region.w - d, y: clampN(target.y, region.y, region.y + region.h - h), w: d, h }; }
  const w = clampN(target.w, 2, region.w);
  return { x: clampN(target.x, region.x, region.x + region.w - w), y: side === "top" ? region.y : region.y + region.h - d, w, h: d };
}
/**
 * The part of clipped text that is actually damaged: the visible fragment of every glyph line the clipping box cuts,
 * plus a thin band along the edge a line disappeared behind. Lines that fit contribute nothing, so a paragraph whose
 * third line is cut is not reported as its whole box. All clipping ancestors and the viewport are intersected, so a
 * card inside a card points at what a person can actually see. Falls back to the element box when no clip geometry was
 * collected (older facts and synthetic calls).
 */
function clipDamage(c, ctx) {
  const el = c.rect, lines = (Array.isArray(c.textRects) && c.textRects.length ? c.textRects : Array.isArray(c.lines) ? c.lines : []).filter(r => r && r.w > 1 && r.h > 1);
  if (!el) return null;
  const clips = clipRegions(c); if (!clips.length) return el;
  let vis = el; for (const q of clips) { vis = rectIntersect(vis, q); if (!vis) break; }
  const vp = viewportRect(ctx); if (vis && vp) vis = rectIntersect(vis, vp);
  if (!vis) { let region = clips[0]; if (vp) region = rectIntersect(region, vp) || region; return edgeBand(region, rectUnion(lines) || el, THRESHOLDS.clipEdgePx); }
  if (!lines.length) return vis;
  const cutPieces = [], visible = []; let whollyHidden = false;
  // A cut that falls inside a line names that line's visible fragment. When the cut falls between lines, the honest region is the text that still reads before it: the hidden remainder has no pixels to point at.
  for (const r of lines) {
    const x0 = Math.max(vis.x, r.x), x1 = Math.min(vis.x + vis.w, r.x + r.w), y0 = Math.max(vis.y, r.y), y1 = Math.min(vis.y + vis.h, r.y + r.h);
    const cut = r.x < vis.x - 1 || r.x + r.w > vis.x + vis.w + 1 || r.y < vis.y - 1 || r.y + r.h > vis.y + vis.h + 1;
    if (!cut) { visible.push({ x: x0, y: y0, w: x1 - x0, h: y1 - y0 }); continue; }
    if (x1 - x0 <= 1 || y1 - y0 <= 1) { whollyHidden = true; continue; }
    cutPieces.push({ x: x0, y: y0, w: x1 - x0, h: y1 - y0 });
  }
  const pieces = cutPieces.length ? cutPieces : whollyHidden ? visible : [];
  const u = rectUnion(pieces.filter(p => p && p.w > 1 && p.h > 1));
  if (!u) return vis;
  return { x: round(u.x, 1), y: round(u.y, 1), w: round(u.w, 1), h: round(u.h, 1) };
}
/** The visible fragment of clipped text (same rule; the name OpenCode's callers use). */
function clipVisibleRect(c, ctx) { return clipDamage(c, ctx); }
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
    // The line is the unit of judgement. One aggregate percentile over a whole paragraph lets a short illegible line hide under
    // the 5 % anti-aliasing allowance of a long legible one, and a finding drawn on the first line names the wrong place. Each
    // line is therefore sampled and measured on its own; the element-wide measurement survives only as a verdict guard.
    const rows = [];
    for (const unit of lineRects(rects)) {
      const gp = glyphPoints(img, imgText, [unit], 600), pts = gp || boxPoints(img, [unit]);
      const m = contrastSamples(t.color, t.alpha, halo ? pts.map(p => ({ ...p, c: halo })) : pts);
      if (m) rows.push({ unit, m, basis: halo ? "halo" : gp ? "glyph-pixels" : "line-box", points: pts });
    }
    const pooled = rows.flatMap(r => r.points), stride = Math.max(1, Math.ceil(pooled.length / 1200)), spread = pooled.filter((_, i) => i % stride === 0);
    const overall = spread.length ? contrastSamples(t.color, t.alpha, halo ? spread.map(p => ({ ...p, c: halo })) : spread) : null;
    if (!overall) continue;
    const large = isLarge(t.size, t.bold), need = large ? THRESHOLDS.largeTextContrast : THRESHOLDS.textContrast;
    const runBasis = halo ? "halo" : rows.length && rows[0].basis !== "line-box" ? "glyph-pixels" : "line-box";
    const worstOf = list => list.reduce((a, b) => (b.m.p05 < a.m.p05 ? b : a), list[0]);
    const worstRow = rows.length ? worstOf(rows) : { unit: base.rect, m: overall, basis: runBasis, points: spread };
    measured[worstRow.basis === "glyph-pixels" ? "glyph" : worstRow.basis === "halo" ? "halo" : "box"]++;
    const measurementOf = r => ({ metric: "contrast", value: round(r.m.p05), worst: round(r.m.min), unit: ":1", fg: hex(t.color) + (t.alpha < 1 ? ` @${round(t.alpha)}` : ""), worstBackground: r.m.worstBg, samples: r.m.n, basis: r.basis, ...(halo ? { halo: hex(halo) } : {}), sizePx: round(t.size, 1), large });
    // Each failing line is narrowed to its failing bands; a line that fails evenly keeps its own box.
    const locate = (threshold, failing) => {
      const segments = [], pieces = [];
      for (const r of failing) {
        const d = contrastDamage(r.points, [r.unit], t.color, t.alpha, threshold);
        if (d) { segments.push(...d.segments); pieces.push(d.rect); } else pieces.push(r.unit);
      }
      return { rect: rectUnion(pieces) || base.rect, segments };
    };
    if (t.disabled) continue; // WCAG exempts inactive components
    if (onReading) onReading({ selector: t.sel, text: t.text, value: round(worstRow.m.p05), threshold: need, basis: worstRow.basis });
    const failing = rows.filter(r => r.m.p05 < need);
    if (failing.length || overall.p05 < need) {
      const shown = failing.length ? worstOf(failing) : { m: overall, basis: runBasis, points: spread };
      const where = locate(need, failing);
      const measurement = { ...measurementOf(shown), localisation: where.segments.length ? "failing-bands" : "line", line: failing.length ? rows.indexOf(shown) : -1, lines: rows.length || 1, ...(where.segments.length ? { segments: where.segments.slice(0, 6), worstSegments: where.segments.length } : {}) };
      out.push(finding({ ...base, rect: where.rect, check: "contrast.text", severity: shown.m.p05 < 3 ? "high" : "medium", measurement, threshold: { op: ">=", value: need }, standard: "WCAG 2.2 1.4.3", message: `"${t.text}" has ${round(shown.m.p05)}:1 contrast, below ${need}:1` }));
    } else if (!large && t.core) {
      // the comfort target is a per-line measure for the same reason: one slightly dim line of an otherwise comfortable run
      const comfort = rows.filter(r => r.m.p05 < THRESHOLDS.comfortContrast);
      if (comfort.length || overall.p05 < THRESHOLDS.comfortContrast) {
        const shown = comfort.length ? worstOf(comfort) : { m: overall, basis: runBasis, points: spread };
        const where = locate(THRESHOLDS.comfortContrast, comfort);
        const measurement = { ...measurementOf(shown), localisation: where.segments.length ? "failing-bands" : "line", line: comfort.length ? rows.indexOf(shown) : -1, lines: rows.length || 1, ...(where.segments.length ? { segments: where.segments.slice(0, 6), worstSegments: where.segments.length } : {}) };
        out.push(finding({ ...base, rect: where.rect, check: "contrast.comfort", severity: "low", measurement, threshold: { op: ">=", value: THRESHOLDS.comfortContrast }, standard: "Republic reading-comfort target", message: `"${t.text}" meets AA but is below the ${THRESHOLDS.comfortContrast}:1 comfort target (${round(shown.m.p05)}:1)` }));
      }
    }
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

/** clips: [{sel,text,overX,overY,ellipsis,clamp,labelled,rect,textRects,clipRect,clipRects,kind}] */
function judgeClips(clips, ctx) {
  const out = [];
  for (const c of clips) {
    // c.rect is the laid-out element box; for ancestor-clipped text it can be hundreds of pixels wider (or taller) than
    // anything a person sees. Point at the visible fragment of the cut lines instead.
    const damage = clipDamage(c, ctx);
    const base = { scenario: ctx.scenario, state: ctx.state, selector: c.sel, text: c.text, rect: damage || c.rect }, over = Math.max(c.overX, c.overY);
    const localised = !!damage && !!c.rect && !sameRect(damage, c.rect);
    if (over <= THRESHOLDS.clipTolerancePx) continue;
    if (c.ellipsis || c.clamp) { if (!c.labelled) out.push(finding({ ...base, check: "clip.truncated", severity: "low", measurement: { metric: "hidden-px", value: round(over, 1), unit: "px", how: c.ellipsis ? "ellipsis" : "line-clamp", localisation: localised ? "clipped-lines" : "element" }, threshold: { op: "<=", value: 0 }, standard: "WCAG 2.2 1.4.4 (advisory)", message: `"${c.text}" is shortened with ${c.ellipsis ? "an ellipsis" : "a line clamp"} and the full text is not available as a title or label` })); continue; }
    out.push(finding({ ...base, check: "clip.text", severity: over > 12 || c.overY > c.rect.h * 0.3 ? "high" : "medium", measurement: { metric: "clipped-px", value: round(over, 1), unit: "px", overX: round(c.overX, 1), overY: round(c.overY, 1), by: c.clippedBy, localisation: localised ? "clipped-lines" : "element" }, threshold: { op: "<=", value: THRESHOLDS.clipTolerancePx }, standard: "WCAG 2.2 1.4.4 / 1.4.10", message: `"${c.text}" is cut off by ${c.clippedBy || "its container"} by ${round(over, 1)} px` }));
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
module.exports = { paintedShare, deltaE, SCHEMA, THRESHOLDS, SEVERITY, lum, ratio, over, hex, isLarge, samplePixels, samplePoints, glyphPoints, glyphPixels, boxPoints, contrastSamples, contrastDamage, lineRects, clipRegions, edgeBand, clipDamage, clipVisibleRect, worstContrast, contrastOver, finding, findingId, judgeContrast, judgeControls, judgeClips, judgeFocus, judgeStates, judgeHeadings, sigDiff, newAtScale, sortFindings, summarize, validateDocument, cropOf, assertionOf, stable };
