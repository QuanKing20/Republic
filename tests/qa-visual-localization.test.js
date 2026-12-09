"use strict";
// Independent regression tests for defect LOCALISATION in the deterministic visual audit (tools/qa/visual).
// The combined rule under test:
//   * the LINE is the unit of contrast judgement (one illegible line of a long paragraph is a defect even when the
//     element's 5th percentile passes), and within a failing line the reported region is the failing band;
//   * clipped text is reported on the visible fragment of the lines the clipping chain cuts, and on the cut edge for
//     lines hidden altogether (nested clippers and the viewport are intersected);
//   * painted-share sampling follows a long paragraph instead of stepping over its rows;
//   * scoring reports both the historical hit test and a strict IoU, so a coarse box cannot pass as a localisation.
// These are synthetic facts and synthetic pixels: no browser, no model, no game state. The labelled fixtures and the
// browser benchmark are the second, visual proof (tools/qa/visual/localization-benchmark.js).
const test = require("node:test"), assert = require("node:assert/strict"), path = require("node:path");
const V = p => require(path.join(__dirname, "../tools/qa/visual", p));
const C = V("core.js"), PNG = V("png.js"), VIS = V("vision.js");
const ctx = { scenario: "localisation", state: { label: "initial", viewport: [800, 600] } };
const R = (x, y, w, h) => ({ x, y, w, h });
const iou = (a, b) => VIS.iou(a, b);
const item = o => ({ sel: ".multi", text: "Two lines", rects: [R(0, 0, 200, 30)], color: [242, 245, 248], alpha: 1, size: 16, bold: false, disabled: false, core: true, svg: false, halo: null, effects: [], covered: null, ...o });

// ---------------------------------------------------------------------------------------------- per-line contrast detection
test("contrast detection: a failing line under 5 % of a 36-line paragraph is found and located on that line", () => {
  const img = PNG.solid(600, 720, [255, 255, 255]);
  PNG.fillRect(img, 0, 340, 600, 12, [17, 17, 17]);
  const rects = Array.from({ length: 36 }, (_, i) => R(0, i * 20, 600, 12));
  const f = C.judgeContrast([item({ rects, color: [51, 51, 51], core: false })], img, ctx, null).findings;
  assert.equal(f.length, 1, "the element-wide percentile passes; the failing line must not be lost");
  assert.equal(f[0].check, "contrast.text");
  assert.ok(f[0].rect.y >= 339 && f[0].rect.y + f[0].rect.h <= 353, "the finding is the dark line: " + JSON.stringify(f[0].rect));
  assert.equal(f[0].measurement.line, 17, "zero-based index of the failing line");
  assert.equal(f[0].measurement.lines, 36);
  assert.ok(f[0].measurement.value < 2, "the dark line is measured as a failure: " + f[0].measurement.value);
});

test("contrast localisation: a failing second line is reported on the second line, not the first", () => {
  const img = PNG.solid(200, 60, [255, 255, 255]);
  PNG.fillRect(img, 0, 0, 200, 30, [13, 17, 23]);
  const f = C.judgeContrast([item({ rects: [R(0, 0, 200, 30), R(0, 30, 200, 30)] })], img, ctx, null).findings;
  assert.equal(f.length, 1);
  assert.ok(f[0].rect.y >= 30 && f[0].rect.y + f[0].rect.h <= 60, "rect stays inside the failing line: " + JSON.stringify(f[0].rect));
  assert.equal(f[0].measurement.line, 1);
  assert.equal(f[0].measurement.lines, 2);
  assert.ok(iou(f[0].rect, R(0, 30, 200, 30)) >= 0.85);
});

test("contrast localisation: a failure confined to the pale end of a line is narrowed to the failing bands", () => {
  const w = 400, h = 18, dark = 0x10, pale = 0xf6, lightFrom = 300;
  const img = PNG.solid(w, h, [dark, dark, dark]);
  for (let x = lightFrom; x < w; x++) { const v = Math.round(dark + (pale - dark) * (x - lightFrom) / Math.max(1, w - 1 - lightFrom)); PNG.fillRect(img, x, 0, 1, h, [v, v, v]); }
  const line = R(0, 0, 400, 18), need = C.THRESHOLDS.textContrast;
  // independent ground truth: the first column at which white ink loses the AA threshold
  let first = lightFrom;
  while (first < w && C.ratio([255, 255, 255], [pngPx(img, first), pngPx(img, first), pngPx(img, first)]) >= need) first++;
  const f = C.judgeContrast([item({ rects: [line], color: [255, 255, 255] })], img, ctx, null).findings.filter(x => x.check === "contrast.text");
  assert.equal(f.length, 1);
  assert.ok(f[0].rect.x >= first - C.THRESHOLDS.damageBandPx, `starts at the failing end (x=${f[0].rect.x}, first failing pixel ${first})`);
  assert.ok(f[0].rect.w < line.w * 0.5, `the damage is ${f[0].rect.w.toFixed(1)} px of a ${line.w} px line`);
  assert.ok(iou(f[0].rect, R(first, 0, w - first, h)) >= 0.6, "IoU against the independently derived failing band");
  assert.equal(f[0].measurement.localisation, "failing-bands");
  assert.ok(f[0].measurement.segments.length >= 1 && f[0].measurement.segments.every(s => s.x >= first - C.THRESHOLDS.damageBandPx));
  assert.deepEqual(C.validateDocument({ schema: C.SCHEMA, revision: "r", tool: {}, environment: {}, scenarios: [], findings: f, review: [], summary: C.summarize(f) }), []);
});

test("contrast localisation: a line that fails evenly keeps its whole line box (bands never invent a span)", () => {
  const img = PNG.solid(120, 20, [0xf4, 0xf4, 0xf4]), line = R(4, 2, 120, 17);
  const f = C.judgeContrast([item({ rects: [line], color: [255, 255, 255] })], img, ctx, null).findings.filter(x => x.check === "contrast.text");
  assert.equal(f.length, 1);
  assert.ok(Math.abs(f[0].rect.x - line.x) <= 1 && Math.abs(f[0].rect.y - line.y) <= 1, JSON.stringify(f[0].rect));
  assert.ok(Math.abs(f[0].rect.w - line.w) <= 1 && Math.abs(f[0].rect.h - line.h) <= 1);
});

test("contrast: an entirely legible multi-line run still reports nothing", () => {
  const img = PNG.solid(200, 60, [13, 17, 23]);
  assert.equal(C.judgeContrast([item({ rects: [R(0, 0, 200, 30), R(0, 30, 200, 30)] })], img, ctx, null).findings.length, 0);
});

test("painted-share sampling follows a long paragraph instead of stepping over its short rows", () => {
  const bg = PNG.solid(100, 720, [255, 255, 255]), txt = PNG.solid(100, 720, [255, 255, 255]);
  const rects = Array.from({ length: 36 }, (_, i) => R(0, i * 20, 100, 12));
  for (const r of rects) PNG.fillRect(txt, 10, r.y + 4, 6, 4, [0, 0, 0]);
  assert.ok(C.paintedShare(txt, bg, rects) > 0.01, "one coarse step over 720 px could sample between every row and report zero");
  assert.equal(C.paintedShare(rects.length ? PNG.solid(100, 720, [255, 255, 255]) : bg, bg, rects), 0, "unpainted text stays unpainted");
});

test("line grouping: several uncovered runs on one line are one unit; a second line is another", () => {
  const lines = C.lineRects([R(0, 0, 50, 16), R(60, 0, 40, 16), R(0, 20, 30, 16)]);
  assert.equal(lines.length, 2);
  assert.deepEqual(lines[0], R(0, 0, 100, 16));
  assert.deepEqual(lines[1], R(0, 20, 30, 16));
});

// ---------------------------------------------------------------------------------------------- clipping
const clip = o => ({ sel: "#c", text: "Long text", overX: 400, overY: 0, ellipsis: false, clamp: false, labelled: false, clippedBy: "#box", ...o });

test("clipping: a wide ancestor-clipped span is reported at the visible fragment, not the laid-out box", () => {
  const f = C.judgeClips([clip({ rect: R(20, 20, 600, 20), textRects: [R(20, 20, 600, 20)], clipRect: R(20, 20, 200, 24) })], ctx);
  assert.equal(f.length, 1);
  assert.equal(f[0].check, "clip.text");
  assert.deepEqual({ x: f[0].rect.x, w: f[0].rect.w }, { x: 20, w: 200 });
  assert.ok(f[0].rect.y >= 20 && f[0].rect.y + f[0].rect.h <= 44);
  assert.equal(f[0].measurement.localisation, "clipped-lines");
});

test("clipping: a vertically clipped paragraph is reported only on the visible lines", () => {
  const c = clip({ overX: 0, overY: 280, rect: R(20, 20, 300, 320), clipRect: R(20, 20, 300, 40), textRects: [R(20, 20, 300, 80), R(20, 100, 300, 80), R(20, 180, 300, 80), R(20, 260, 300, 80)] });
  const f = C.judgeClips([c], ctx)[0];
  assert.ok(f.rect.h <= 40, "only the visible lines are in the rect: " + JSON.stringify(f.rect));
  assert.equal(f.rect.w, 300); assert.equal(f.rect.y, 20);
});

test("clipping: a cut inside a line is reported on that line's visible fragment", () => {
  const c = clip({ overX: 0, overY: 27, rect: R(0, 0, 200, 50), clipRect: R(0, 0, 200, 50), textRects: [R(0, 0, 200, 17), R(0, 20, 200, 17), R(0, 40, 200, 17), R(0, 60, 180, 17)] });
  const d = C.clipDamage(c, ctx);
  assert.ok(d.y >= 38 && d.y + d.h <= 50.5, "damage stays on the cut edge: " + JSON.stringify(d));
  assert.ok(iou(d, R(0, 40, 200, 10)) >= 0.8);
  const f = C.judgeClips([c], ctx)[0];
  assert.deepEqual(f.rect, d);
  assert.equal(f.severity, "high");
  assert.ok(f.evidence.crop.h <= 40, "the evidence crop is the damaged band, not the whole element");
  assert.ok(f.evidence.crop.w >= f.rect.w && f.evidence.crop.h >= f.rect.h, "the crop is context around the exact region");
});

test("clipping: nested clippers are intersected, so the rect is what a person can actually see", () => {
  const c = clip({ rect: R(10, 2, 600, 18), textRects: [R(10, 2, 600, 18)], clipRects: [R(0, 0, 120, 24), R(0, 0, 220, 24)] });
  assert.deepEqual(C.clipDamage(c, ctx), R(10, 2, 110, 18), "inner card wins over the outer one");
  const vp = { ...ctx, state: { label: "initial", viewport: [100, 600] } };
  assert.deepEqual(C.clipDamage(c, vp), R(10, 2, 90, 18), "the viewport is part of the chain");
});

test("clipping: a cut between lines names the text that still reads, never the hidden remainder", () => {
  // first line fits, the second starts below the box bottom: nothing of it paints on its own line
  const c = clip({ overX: 0, overY: 27, rect: R(10, 10, 200, 37), clipRect: R(10, 10, 200, 37), textRects: [R(11, 11, 190, 17), R(11, 50, 190, 17)] });
  const d = C.clipDamage(c, ctx);
  assert.ok(d.y >= 10 && d.y <= 12 && d.y + d.h <= 29, "the visible line, not the hidden one and not the 37 px element box: " + JSON.stringify(d));
  assert.ok(d.h <= 18 && d.w >= 185, "the whole readable line is in the region");
});

test("clipping: text wholly outside the clipper points at the nearest cut edge, never at hidden text", () => {
  const at = (text, clipRect) => C.clipVisibleRect({ rect: R(400, 20, 50, 20), textRects: [text], clipRect }, ctx);
  const right = at(R(400, 20, 50, 20), R(20, 20, 200, 24));
  assert.ok(right.x >= 216 && right.w >= 2 && right.w <= 4, "hidden to the right: the right edge, not the hidden text: " + JSON.stringify(right));
  const left = at(R(-100, 20, 50, 20), R(20, 20, 200, 24));
  assert.equal(left.x, 20);
  const below = at(R(20, 300, 50, 20), R(20, 20, 200, 24));
  assert.ok(below.y >= 40 && below.y + below.h <= 44 && below.h >= 2 && below.h <= 4, "hidden below: the bottom edge: " + JSON.stringify(below));
  const above = at(R(20, -100, 50, 20), R(20, 20, 200, 24));
  assert.equal(above.y, 20);
});

test("clipping: callers without the new facts keep the old element rect (compatibility)", () => {
  const old = clip({ overX: 40, rect: R(10, 10, 120, 22) });
  assert.deepEqual(C.judgeClips([old], ctx)[0].rect, R(10, 10, 120, 22));
  assert.equal(C.judgeClips([old], ctx)[0].measurement.localisation, "element");
  assert.equal(C.judgeClips([clip({ overX: 1, rect: R(0, 0, 100, 20) })], ctx).length, 0, "sub-pixel rounding is still tolerated");
});

test("clipping: an unlabelled ellipsis stays advisory and carries the same localised rect", () => {
  const c = clip({ overX: 40, ellipsis: true, rect: R(0, 0, 100, 20), textRects: [R(0, 1, 180, 17)] });
  const f = C.judgeClips([c], ctx)[0];
  assert.equal(f.check, "clip.truncated"); assert.equal(f.severity, "low");
  assert.deepEqual(f.rect, C.clipDamage(c, ctx));
  assert.equal(C.judgeClips([clip({ ellipsis: true, labelled: true, rect: R(0, 0, 100, 20) })], ctx).length, 0);
});

// ---------------------------------------------------------------------------------------------- scoring
test("scoring: a coarse box is located but not strict, so recall cannot hide weak localisation", () => {
  const labels = [
    { id: "D1", fixture: "d", check: "contrast.text", region: R(300, 0, 100, 18) },
    { id: "D2", fixture: "d", check: "clip.text", region: R(0, 40, 200, 20) },
  ];
  const coarse = [{ fixture: "d", check: "contrast.text", rect: R(200, 0, 300, 18), selector: "#a" }, { fixture: "d", check: "clip.text", rect: R(0, 20, 200, 60), selector: "#b" }];
  const s = VIS.score(labels, coarse, {});
  assert.equal(s.recall, 1, "the historical hit test still counts both: the centre is inside each label");
  assert.equal(s.localisation.located, 2);
  assert.equal(s.localisation.strict, 0, "neither coarse box overlaps half of the damage");
  assert.equal(s.localisation.matched.length, 2);
  assert.ok(s.localisation.matched.every(m => m.rect && m.region && m.selector));
  const tight = [{ fixture: "d", check: "contrast.text", rect: R(300, 0, 100, 18) }, { fixture: "d", check: "clip.text", rect: R(0, 40, 200, 20) }];
  const t = VIS.score(labels, tight, {});
  assert.equal(t.localisation.strict, 2); assert.equal(t.localisation.meanIoU, 1);
  assert.equal(VIS.score(labels, tight, { strictIoU: 0.95 }).localisation.strict, 2);
  assert.equal(VIS.score(labels, [], {}).recall, 0, "silence never scores as a pass");
});

function pngPx(img, x, y) { const o = (y * img.w + x) * 4; return img.data[o]; }
