"use strict";
// The judgement half of the objective visual audit and the rules for vision-model answers. Pure functions: no browser, no model. The browser half is proven against labelled
// fixtures by `node tools/qa/visual-audit.js --calibrate` (precision, recall, localisation, false positives on a clean twin).
const test = require("node:test"), assert = require("node:assert/strict"), path = require("node:path");
const V = p => require(path.join(__dirname, "../tools/qa/visual", p));
const C = V("core.js"), PNG = V("png.js"), VIS = V("vision.js"), LOC = V("locate.js");
const ctx = { scenario: "t", state: { label: "initial", viewport: [800, 600] } };
const R = (x, y, w, h) => ({ x, y, w, h });
const text = o => ({ sel: ".t", text: "Hello", rects: [R(0, 0, 40, 10)], color: [0, 0, 0], alpha: 1, size: 16, bold: false, disabled: false, core: true, svg: false, effects: [], covered: null, ...o });

test("contrast arithmetic matches the WCAG definition (21:1, 4.48:1 for #777 on white, 4.54:1 for #767676)", () => {
  assert.equal(C.ratio([0, 0, 0], [255, 255, 255]), 21); assert.equal(C.ratio([255, 255, 255], [255, 255, 255]), 1);
  assert.ok(Math.abs(C.ratio([0x77, 0x77, 0x77], [255, 255, 255]) - 4.48) < 0.01); assert.ok(Math.abs(C.ratio([0x76, 0x76, 0x76], [255, 255, 255]) - 4.54) < 0.01);
  assert.equal(C.isLarge(24, false), true); assert.equal(C.isLarge(19, true), true); assert.equal(C.isLarge(19, false), false); assert.equal(C.isLarge(18, true), false);
});
test("text contrast is measured on the real pixels behind the text, including gradients and translucent ink", () => {
  const grad = PNG.solid(100, 20, [255, 255, 255]); for (let x = 0; x < 100; x++) PNG.fillRect(grad, x, 0, 1, 20, [x * 2, x * 2, x * 2]); // black to near white
  const mid = C.judgeContrast([text({ color: [128, 128, 128], rects: [R(0, 0, 100, 20)] })], grad, ctx).findings;
  assert.equal(mid.length, 1, "grey text across a black-to-white strip fails somewhere along it"); assert.equal(mid[0].check, "contrast.text"); assert.ok(mid[0].measurement.value < 3, "value " + mid[0].measurement.value); assert.equal(mid[0].severity, "high");
  assert.equal(C.judgeContrast([text({ color: [255, 255, 255], rects: [R(0, 0, 30, 20)] })], grad, ctx).findings.length, 0, "white ink over the dark end of the strip passes");
  assert.equal(C.judgeContrast([text({ color: [255, 255, 255], rects: [R(70, 0, 30, 20)] })], grad, ctx).findings.length, 1, "and fails over the bright end of the same strip");
  const white = PNG.solid(100, 20, [255, 255, 255]);
  assert.equal(C.judgeContrast([text({ color: [0, 0, 0], alpha: 0.2 })], white, ctx).findings.filter(f => f.check === "contrast.text").length, 1, "ink at 20% opacity composites to a pale grey and fails");
  assert.equal(C.judgeContrast([text({ color: [0, 0, 0], alpha: 0.95 })], white, ctx).findings.filter(f => f.check === "contrast.text").length, 0);
});
test("the AA bar is applied exactly: 4.54 passes, 4.48 fails, large text needs 3, comfort target is advisory only", () => {
  const white = PNG.solid(60, 20, [255, 255, 255]);
  const at = (g, extra) => C.judgeContrast([text({ color: [g, g, g], ...extra })], white, ctx).findings;
  assert.equal(at(0x76).filter(f => f.check === "contrast.text").length, 0); assert.equal(at(0x77).filter(f => f.check === "contrast.text").length, 1);
  assert.equal(at(0x94, { size: 26 }).filter(f => f.check === "contrast.text").length, 0, "#949494 on white is 3.03:1: enough for large text"); assert.equal(at(0x94).filter(f => f.check === "contrast.text").length, 1, "and not for body text");
  const comfort = at(0x76); assert.equal(comfort.length, 1); assert.equal(comfort[0].check, "contrast.comfort"); assert.equal(comfort[0].severity, "low", "5:1 text meets AA but not the 7:1 target");
  assert.equal(at(0x76, { core: false }).length, 0, "the comfort target applies to core text only"); assert.equal(at(0x00).length, 0);
  assert.equal(at(0xcc, { disabled: true }).length, 0, "inactive controls are exempt (WCAG 1.4.3)");
});
test("text the pixels cannot judge goes to review, never to pass: covered text, blend modes, SVG text", () => {
  const white = PNG.solid(60, 20, [255, 255, 255]);
  const cov = C.judgeContrast([text({ color: [250, 250, 250], covered: "#bar" })], white, ctx); assert.equal(cov.findings.length + cov.review.length, 0, "text another element fully covers is not visible: not a contrast question"); assert.equal(cov.hidden, 1, "but it is counted");
  for (const [o, why] of [[{ effects: ["mix-blend-mode"] }, /mix-blend-mode/], [{ svg: true }, /SVG/]]) {
    const r = C.judgeContrast([text({ color: [250, 250, 250], ...o })], white, ctx); assert.equal(r.findings.length, 0); assert.equal(r.review.length, 1); assert.equal(r.review[0].severity, "review"); assert.match(r.review[0].message, why);
  }
});
test("SVG labels are measured: a solid fill is the ink, and a halo is the colour the glyph is read against", () => {
  const card = PNG.solid(120, 24, [90, 60, 50]);            // the state fill: dark-ish, and a border row at the bottom
  PNG.fillRect(card, 0, 20, 120, 4, [12, 21, 25]);           // the sea/border inside the line box, which the sampler would otherwise reach
  const textFact = extra => text({ rects: [R(0, 0, 120, 24)], color: [0, 0, 0], size: 11.3, ...extra });
  const plain = C.judgeContrast([textFact({ svg: false })], card, ctx, null).findings;
  assert.equal(plain.length, 1, "black ink over the sampled pixels fails, and the failure is reported");
  assert.ok(plain[0].measurement.value < 2, "value " + plain[0].measurement.value);
  const haloed = C.judgeContrast([textFact({ svg: false, halo: [242, 238, 225] })], card, ctx, null).findings;
  assert.equal(haloed.length, 0, "the same label with an opaque cream halo is read against the halo, not against the border in the corner");
  const bad = C.judgeContrast([textFact({ svg: false, halo: [20, 20, 20] })], card, ctx, null).findings;
  assert.equal(bad.length, 1, "a dark halo under dark ink is still a failure: the rule is a background, not an exemption");
  assert.equal(bad[0].measurement.basis, "halo"); assert.equal(bad[0].measurement.halo, "#141414"); assert.equal(bad[0].measurement.worstBackground, "#141414");
});
test("text that is not painted in the view (covered by painted content with no pointer events) goes to review instead of being measured against whatever covers it", () => {
  const bg = PNG.solid(60, 20, [255, 255, 255]), same = PNG.solid(60, 20, [255, 255, 255]), withText = PNG.solid(60, 20, [255, 255, 255]); PNG.fillRect(withText, 5, 5, 30, 8, [0, 0, 0]);
  const t = text({ color: [250, 250, 250], rects: [R(0, 0, 60, 20)] });
  const hidden = C.judgeContrast([t], bg, ctx, same); assert.equal(hidden.findings.length, 0); assert.match(hidden.review[0].message, /not painted/);
  assert.equal(C.judgeContrast([{ ...t, size: 6 }], bg, ctx, same).findings[0].check, "text.tiny", "6 px text that barely paints is a legibility finding, not a review item");
  assert.equal(C.judgeContrast([t], bg, ctx, withText).review.length, 0, "glyphs are there: it is measured"); assert.equal(C.judgeContrast([t], bg, ctx, withText).findings.length, 1);
  assert.ok(C.paintedShare(withText, bg, [R(0, 0, 60, 20)]) > 0.05 && C.paintedShare(same, bg, [R(0, 0, 60, 20)]) === 0);
});
test("occlusion: a control reached by 0% of its probe points is a blocker when no scroll position clears it, medium when it is only below the fold, and silent at the end of the page", () => {
  const hits = (n, by = "#bar") => Array.from({ length: 9 }, (_, i) => ({ hit: i < n ? "self" : "other", by: i < n ? null : by, centre: i === 4 }));
  const ctl = o => ({ sel: "button.x", name: "Decline", rect: R(10, 500, 160, 34), vis: 1, critical: true, hits: hits(0), disabled: false, inline: false, reach: { best: 1, clear: true }, ...o });
  const one = (o, c = ctx) => C.judgeControls([ctl(o)], c).filter(f => f.check === "occlusion.hit-test");
  assert.equal(one({ reach: { best: 0, clear: false } })[0].severity, "blocker"); assert.match(one({ reach: { best: 0, clear: false } })[0].message, /trapped/);
  assert.equal(one({})[0].severity, "medium"); assert.equal(one({ hits: hits(4) })[0].severity, "high", "half hidden at first view");
  assert.equal(one({ critical: false })[0].severity, "low", "an ordinary control that merely sits under the fixed bar at the fold is advisory; a critical one is held to first-view visibility");
  assert.equal(one({ critical: false, reach: { best: 0, clear: false } })[0].severity, "blocker", "trapped is a blocker whatever the control's role");
  assert.equal(one({}, { ...ctx, state: { label: "end-of-page" } }).length, 0, "scrolled past: not a defect"); assert.equal(one({ reach: { best: 0, clear: false } }, { ...ctx, state: { label: "end-of-page" } }).length, 1, "trapped is trapped everywhere");
  assert.equal(one({ hits: hits(9) }).length, 0); assert.equal(one({ hits: hits(8) }).length, 0, "one probe point of nine is within tolerance");
  assert.equal(C.judgeControls([ctl({ vis: 0.4, hits: hits(9), reach: { best: 0.4, clear: false } })], ctx).filter(f => f.check === "occlusion.cut-off").length, 1);
  assert.equal(C.judgeControls([ctl({ vis: 0.4, hits: hits(9), reach: { best: 1, clear: true } })], ctx).filter(f => f.check === "occlusion.cut-off").length, 0, "half visible at the fold of a scrolling page is normal");
});
test("occlusion: a covered edge strip or covered words are findings even when 80% or more of the probe grid reaches the control", () => {
  const grid = (cover, by = ".badge") => { const o = []; for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) { const c = cover(i, j); o.push({ hit: c ? "other" : "self", by: c ? by : null, centre: i === 3 && j === 2, edge: i === 0 || i === 6 || j === 0 || j === 4, row: j, col: i }); } return o; };
  const ctl = o => ({ sel: "button.y", name: "Sign the petition", rect: R(10, 400, 200, 40), vis: 1, critical: true, disabled: false, inline: false, reach: { best: 1, clear: true }, label: { n: 12, covered: 0, by: [] }, ...o });
  const run = (o, c = ctx) => C.judgeControls([ctl(o)], c).map(f => f.check);
  assert.deepEqual(run({ hits: grid(() => false) }), [], "nothing covered");
  assert.deepEqual(run({ hits: grid((i, j) => j === 4) }), ["occlusion.edge-strip"], "a whole bottom row (20% of the probe grid) is under a bar: exactly at the old 80% tolerance, so only the strip check sees it");
  assert.deepEqual(run({ hits: grid((i, j) => i === 6) }), ["occlusion.edge-strip"], "a right edge column");
  assert.deepEqual(run({ hits: grid((i, j) => i === 3 && j === 4) }), [], "one covered edge point is within tolerance, not a strip");
  assert.deepEqual(run({ hits: grid(() => false), label: { n: 12, covered: 4, by: [".badge"] } }), ["occlusion.label"], "words covered while the button is mostly clear");
  assert.deepEqual(run({ hits: grid(() => false), label: { n: 2, covered: 2, by: [".badge"] } }), [], "too few label points to say");
  assert.equal(C.judgeControls([ctl({ hits: grid(() => false), label: { n: 12, covered: 4, by: [".badge"] } })], ctx)[0].severity, "high", "words hidden on a critical control");
  assert.equal(C.judgeControls([ctl({ critical: false, hits: grid(() => false), label: { n: 12, covered: 4, by: [".badge"] } })], ctx)[0].severity, "low", "an ordinary control whose words sit under the fixed bar at the fold is advisory");
  assert.equal(C.judgeControls([ctl({ hits: grid(() => false), label: { n: 12, covered: 4, by: [".badge"] }, reach: { best: 0.8, clear: false } })], ctx)[0].severity, "blocker", "trapped under a cover that never moves");
  assert.deepEqual(run({ hits: grid(() => false), label: { n: 12, covered: 4, by: [".badge"] } }, { ...ctx, state: { label: "end-of-page" } }), [], "below the fold at the end of the page is not reported again");
  assert.deepEqual(run({ hits: grid((i, j) => j >= 3) }), ["occlusion.hit-test"], "a larger covered share is reported once, by the hit test");
});
test("clipping: cut-off text is a defect, a labelled ellipsis is not, an unlabelled one is advisory", () => {
  const clip = o => ({ sel: ".c", text: "Long text", overX: 30, overY: 0, ellipsis: false, clamp: false, labelled: false, rect: R(0, 0, 100, 20), clippedBy: ".box", ...o });
  assert.equal(C.judgeClips([clip({})], ctx)[0].check, "clip.text"); assert.equal(C.judgeClips([clip({ overX: 1 })], ctx).length, 0, "sub-pixel rounding is tolerated");
  assert.equal(C.judgeClips([clip({ ellipsis: true, labelled: true })], ctx).length, 0); assert.equal(C.judgeClips([clip({ ellipsis: true })], ctx)[0].severity, "low");
});
test("keyboard focus: no change or a change below 3:1 fails; a control covered after focus fails", () => {
  const f = o => ({ sel: "button.a", name: "Save", rect: R(0, 0, 80, 30), changedPx: 120, maxRatio: 8, ring: "solid 2px", fullyVisible: true, coveredBy: null, ...o });
  assert.equal(C.judgeFocus([f({})], ctx).length, 0); assert.equal(C.judgeFocus([f({ changedPx: 0 })], ctx)[0].severity, "high"); assert.equal(C.judgeFocus([f({ maxRatio: 1.4 })], ctx)[0].check, "focus.indicator");
  assert.equal(C.judgeFocus([f({ coveredBy: "#bar" })], ctx)[0].check, "focus.obscured");
});
test("state differentiation: a selected control that looks like its siblings fails; one marked by colour alone is advisory", () => {
  const sig = o => ({ bg: [255, 255, 255], color: [30, 30, 30], fontWeight: "400", deco: "none", border: "1px solid #888", outline: "none 0px", shadow: "none", opacity: "1", ...o });
  const grp = on => ({ sel: ".tabs", items: [{ sel: "a", name: "A", state: "on", sig: on, rect: R(0, 0, 10, 10) }, { sel: "b", name: "B", state: "off", sig: sig({}), rect: R(0, 0, 10, 10) }] });
  assert.equal(C.judgeStates([grp(sig({}))], ctx)[0].check, "state.indistinct");
  assert.equal(C.judgeStates([grp(sig({ bg: [27, 58, 107], color: [255, 255, 255], fontWeight: "700" }))], ctx).length, 0);
  assert.equal(C.judgeStates([grp(sig({ bg: [200, 220, 255] }))], ctx)[0].check, "state.colour-only");
  assert.equal(C.judgeStates([grp(sig({ bg: [252, 252, 252] }))], ctx)[0].check, "state.indistinct", "a 1.04:1 background change is not a difference");
  const a = sig({ bg: [48, 52, 59], color: [240, 203, 120] }), bb = { ...sig({}), bg: [36, 39, 45], color: [192, 199, 208] };
  assert.ok(C.ratio(a.color, bb.color) < 1.5 && C.deltaE(a.color, bb.color) > 15, "gold ink against grey ink has a small luminance ratio and a plain colour difference");
  assert.equal(C.judgeStates([{ sel: ".t", items: [{ sel: "a", name: "A", state: "on", sig: a, rect: R(0, 0, 1, 1) }, { sel: "b", name: "B", state: "off", sig: bb, rect: R(0, 0, 1, 1) }] }], ctx)[0].check, "state.colour-only", "seen as different, but by colour alone");
  assert.ok(C.deltaE([255, 255, 255], [255, 255, 255]) === 0 && C.deltaE([0, 0, 0], [255, 255, 255]) > 99, "deltaE: identical is 0, black to white is 100");
});
test("headings: a repeated title and a heading with nothing under it are found; a heading with an explanation is fine", () => {
  const h = (o) => ({ sel: "h2", text: "Gathering signatures", norm: "gathering signatures", level: 2, rect: R(0, 0, 100, 24), container: "#c", hasContentAfter: true, titleLike: true, order: 0, sectionText: 40, ...o });
  const dup = C.judgeHeadings([h({}), h({ sel: ".card-title", rect: R(0, 30, 100, 20) })], ctx); assert.equal(dup.length, 1); assert.equal(dup[0].check, "heading.duplicate");
  assert.equal(C.judgeHeadings([h({}), h({ sel: "h2.b", container: "#other", rect: R(0, 30, 100, 20) })], ctx).length, 0, "the same title in another section is not a repeat");
  assert.equal(C.judgeHeadings([h({}), h({ sel: "h2.b", rect: R(0, 3000, 100, 20) })], ctx).length, 0, "far apart on the page");
  const empty = C.judgeHeadings([h({ hasContentAfter: false, text: "People and Institutions", norm: "people and institutions" })], ctx); assert.equal(empty[0].check, "section.empty");
  assert.equal(C.judgeHeadings([h({ hasContentAfter: true })], ctx).length, 0);
});
test("findings carry every field the contract promises, ids are stable, and the document validator catches omissions", () => {
  const f = C.finding({ check: "contrast.text", severity: "high", scenario: "s", state: { label: "initial", viewport: [800, 600] }, selector: ".a", text: "x", rect: R(10, 10, 50, 20), measurement: { metric: "contrast", value: 2 }, threshold: { op: ">=", value: 4.5 }, message: "m" });
  for (const k of ["id", "check", "severity", "scenario", "state", "selector", "rect", "measurement", "threshold", "message", "evidence", "source", "assertion"]) assert.ok(k in f, k);
  assert.deepEqual(f.evidence.crop, { x: 2, y: 2, w: 66, h: 36 }); assert.equal(f.assertion.metric, "contrast"); assert.equal(f.assertion.op, ">=");
  assert.equal(C.finding({ check: "contrast.text", severity: "high", scenario: "s", state: { label: "initial" }, selector: ".a", measurement: {}, threshold: { op: ">=" }, message: "" }).id, C.finding({ check: "contrast.text", severity: "low", scenario: "s", state: { label: "initial" }, selector: ".a", measurement: {}, threshold: { op: ">=" }, message: "z" }).id, "same defect, same id");
  const doc = { schema: C.SCHEMA, revision: "r", tool: {}, environment: {}, scenarios: [], findings: [f], review: [], summary: C.summarize([f]) };
  assert.deepEqual(C.validateDocument(doc), []); assert.ok(C.validateDocument({ ...doc, schema: "x" }).length); assert.ok(C.validateDocument({ ...doc, findings: [f, f] }).some(p => /duplicate id/.test(p)));
  const bad = { ...f }; delete bad.assertion; assert.ok(C.validateDocument({ ...doc, findings: [bad] }).some(p => /missing assertion/.test(p)));
  assert.ok(C.validateDocument({ ...doc, findings: [{ ...f, rect: { x: 1 } }] }).some(p => /rect must be numeric/.test(p)));
});
test("PNG reader: round trip, and refusal of anything it cannot read exactly", () => {
  const img = PNG.solid(5, 4, [10, 20, 30]); PNG.fillRect(img, 1, 1, 2, 2, [200, 100, 50]); const back = PNG.decode(PNG.encode(img));
  assert.equal(back.w, 5); assert.deepEqual(PNG.px(back, 1, 1), [200, 100, 50, 255]); assert.deepEqual(PNG.px(back, 0, 0), [10, 20, 30, 255]);
  assert.throws(() => PNG.decode(Buffer.from("not a png at all, really not a png")), /not a PNG/);
});

// ------------------------------------------------------------------------------------------------------------------------------ vision protocol
const finding = (id, check = "occlusion.hit-test") => C.finding({ check, severity: "blocker", scenario: "decision", state: { label: "initial", viewport: [1440, 900] }, selector: "button." + id, text: "Decline to act", rect: R(10, 800, 100, 30), measurement: { metric: "hit-share", value: 0 }, threshold: { op: ">=", value: 0.8 }, message: "covered by #bar" });
const docOf = (fs, review = []) => ({ schema: C.SCHEMA, revision: "abc", tool: {}, environment: {}, scenarios: [], findings: fs, review, summary: C.summarize(fs), coverage: { complete: true } });
test("inspection pack: every deterministic finding becomes a targeted question with a crop and exact evidence ids; no open-ended request", () => {
  const d = docOf([finding("a"), finding("b", "contrast.text")]), p = VIS.buildPack(d);
  assert.equal(p.count, 2); assert.deepEqual(p.candidates[0].allowed, ["confirmed", "contradicted", "uncertain"]); assert.match(p.candidates[0].question, /covered by another element/); assert.match(p.candidates[1].question, /hard to read/);
  for (const c of p.candidates) { assert.equal(c.evidence.length, 2); assert.ok(c.evidence.every(e => /^ev:[0-9a-f]{8}$/.test(e.id))); }
  assert.equal(new Set(p.candidates.flatMap(c => c.evidence.map(e => e.id))).size, 4, "evidence ids are unique");
  assert.match(p.instructions, /EVERY candidate/); assert.ok(p.subjective.length >= 3, "subjective questions are separate from candidates");
  assert.equal(VIS.buildPack(d, { subjective: false }).subjective.length, 0);
  const low = C.finding({ check: "contrast.comfort", severity: "low", scenario: "s", state: { label: "initial" }, selector: ".l", measurement: {}, threshold: { op: ">=", value: 7 }, message: "advisory" });
  assert.equal(VIS.buildPack(docOf([finding("a"), low])).count, 1, "advisory findings are not put to a model by default"); assert.equal(VIS.buildPack(docOf([finding("a"), low]), { minSeverity: "low" }).count, 2);
});
test("a model answer is held to the pack: empty, malformed, truncated, partial, unknown ids and uncited verdicts are never accepted", () => {
  const d = docOf([finding("a"), finding("b", "contrast.text")]), p = VIS.buildPack(d), [a, b] = p.candidates, ev = c => [c.evidence[0].id];
  const ans = cl => ({ schema: VIS.ANSWER, pack: "abc", classifications: cl });
  assert.equal(VIS.validateAnswer(p, "").status, "no-decision"); assert.equal(VIS.validateAnswer(p, "{").status, "no-decision"); assert.equal(VIS.validateAnswer(p, {}).status, "no-decision"); assert.equal(VIS.validateAnswer(p, ans([])).status, "no-decision");
  assert.equal(VIS.validateAnswer(p, "{\"schema\":\"federalis.visual.inspection-answer/1\",\"classifications\":[{\"id\":\"" ).ok, false, "truncated JSON");
  const partial = VIS.validateAnswer(p, ans([{ id: a.id, verdict: "confirmed", evidence: ev(a) }])); assert.equal(partial.status, "partial"); assert.equal(partial.ok, false); assert.deepEqual(partial.omitted, [b.id]);
  assert.ok(VIS.validateAnswer(p, ans([{ id: "nope", verdict: "confirmed", evidence: ["x"] }, { id: a.id, verdict: "confirmed", evidence: ev(a) }, { id: b.id, verdict: "uncertain", evidence: ev(b) }])).problems.some(x => /unknown candidate id nope/.test(x)));
  assert.ok(VIS.validateAnswer(p, ans([{ id: a.id, verdict: "confirmed", evidence: [] }, { id: b.id, verdict: "confirmed", evidence: ev(b) }])).problems.some(x => /cites no evidence/.test(x)));
  assert.ok(VIS.validateAnswer(p, ans([{ id: a.id, verdict: "confirmed", evidence: ["ev:00000000"] }, { id: b.id, verdict: "confirmed", evidence: ev(b) }])).problems.some(x => /not supplied/.test(x)), "evidence from another candidate or invented");
  assert.ok(VIS.validateAnswer(p, ans([{ id: a.id, verdict: "maybe", evidence: ev(a) }, { id: b.id, verdict: "confirmed", evidence: ev(b) }])).problems.some(x => /verdict must be one of/.test(x)));
  assert.ok(VIS.validateAnswer(p, ans([{ id: a.id, verdict: "confirmed", evidence: ev(a) }, { id: a.id, verdict: "confirmed", evidence: ev(a) }, { id: b.id, verdict: "confirmed", evidence: ev(b) }])).problems.some(x => /more than once/.test(x)));
  assert.equal(VIS.validateAnswer(p, { ...ans([]), pack: "other" }).status, "no-decision");
  const ok = VIS.validateAnswer(p, { ...ans([{ id: a.id, verdict: "confirmed", evidence: ev(a), note: "the bar covers it" }, { id: b.id, verdict: "contradicted", evidence: ev(b) }]), opinions: [{ id: "subj:1", text: "Colours are consistent." }, { id: "bogus", text: "x" }] });
  assert.equal(ok.status, "complete"); assert.equal(ok.ok, true); assert.equal(ok.decisions[a.id].verdict, "confirmed"); assert.equal(ok.opinions.length, 1, "only questions that were asked count as opinions");
});
test("a model can corroborate or object, but cannot dismiss a measured defect or accept a screen; an empty answer is not acceptance", () => {
  const d = docOf([finding("a")], [C.finding({ check: "contrast.unresolved", severity: "review", scenario: "s", state: { label: "initial" }, selector: ".x", measurement: {}, threshold: { op: ">=", value: null }, message: "needs review" })]), p = VIS.buildPack(d), c = p.candidates[0];
  const contradicted = VIS.validateAnswer(p, { schema: VIS.ANSWER, pack: "abc", classifications: [{ id: c.id, verdict: "contradicted", evidence: [c.evidence[0].id] }, { id: p.candidates[1].id, verdict: "confirmed", evidence: [p.candidates[1].evidence[0].id] }] });
  const rec = VIS.reconcile(d, contradicted); assert.equal(rec.entries[0].open, true, "still an open defect"); assert.equal(rec.entries[0].needsHuman, true); assert.equal(rec.disagreements, 1); assert.equal(rec.accepted, false); assert.equal(rec.review[0].open, true, "review items are closed only by a person");
  const empty = VIS.reconcile(d, VIS.validateAnswer(p, "")); assert.equal(empty.modelStatus, "no-decision"); assert.equal(empty.entries[0].model, "none"); assert.equal(empty.entries[0].open, true);
  assert.equal(VIS.acceptance(d).pass, false, "an open blocker fails acceptance whatever the model said"); assert.equal(VIS.acceptance(docOf([])).pass, true);
  assert.equal(VIS.acceptance(d, [d.review[0].id]).pass, false); assert.equal(VIS.acceptance({ ...docOf([]), review: d.review }).pass, false, "unresolved review items block acceptance");
  assert.equal(VIS.acceptance({ ...docOf([]), review: d.review }, [d.review[0].id]).pass, true, "a person resolved it");
  assert.equal(VIS.acceptance({ ...docOf([]), coverage: { complete: false } }).pass, false, "an incomplete audit is not a pass");
});
test("scoring: precision, recall, localisation and false positives on clean fixtures are computed from independent labels; consequences named by a label corroborate rather than count as errors", () => {
  const labels = [{ id: "L1", fixture: "d", check: "contrast.text", region: R(0, 0, 100, 30) }, { id: "L2", fixture: "d", check: "occlusion.hit-test", region: R(0, 100, 100, 30), also: ["occlusion.click"] }];
  const hit = (check, r, fixture = "d") => ({ fixture, check, rect: r, selector: "s" });
  const good = VIS.score(labels, [hit("contrast.text", R(5, 5, 50, 20)), hit("occlusion.hit-test", R(0, 100, 100, 30)), hit("occlusion.click", R(0, 100, 100, 30))], { cleanFixtures: ["c"] });
  assert.equal(good.precision, 1); assert.equal(good.recall, 1); assert.equal(good.falsePositives, 0); assert.equal(good.corroborating, 1); assert.equal(good.localisation.located, 2);
  const bad = VIS.score(labels, [hit("contrast.text", R(500, 500, 10, 10)), hit("clip.text", R(0, 0, 5, 5), "c"), hit("occlusion.hit-test", R(0, 100, 100, 30))], { cleanFixtures: ["c"] });
  assert.equal(bad.recall, 0.5, "a hit in the wrong place is a miss"); assert.deepEqual(bad.missed, ["L1"]); assert.equal(bad.falsePositiveOnClean, 1); assert.ok(bad.precision < 0.5);
  assert.equal(VIS.score(labels, [], {}).recall, 0, "silence finds nothing: an empty answer scores zero recall, never a pass"); assert.equal(VIS.score(labels, [], {}).precision, 1);
  assert.equal(VIS.score(labels, [hit("contrast.comfort", R(0, 0, 10, 10))], { ignore: ["contrast.comfort"] }).falsePositives, 0);
});
test("source localisation: CSS rules keep their line numbers and the render site of a class is found", () => {
  const css = "/* c */\n.a { color: red; }\n\n@media (min-width: 1000px) {\n  .view .b, .c { background: #fff; color: #000 }\n}\n";
  const r = LOC.parseCss(css, "x.css"); assert.equal(r.length, 3); assert.equal(r[0].line, 2); assert.equal(r[1].line, 5); assert.equal(r[1].media, "@media (min-width: 1000px)"); assert.equal(r[2].selector, ".c"); assert.equal(r[1].props.color, "#000");
  const js = LOC.parseJs("function foo(){\n  return `<div class=\"card on\">`;\n}\nconst bar = () => `<b id=\"x1\">`;\n", "y.js"); assert.equal(js.get(".card")[0].fn, "foo"); assert.equal(js.get(".card")[0].line, 2); assert.equal(js.get("#x1")[0].fn, "bar");
  assert.deepEqual(LOC.tokensOf("main > article.case > div.dec:nth-of-type(5) > button.s.lk"), [".case", ".dec", ".s", ".lk"]);
  const hit = LOC.locate(path.join(__dirname, ".."), "contrast.text", "div.story-case-meta > div.tab"); assert.ok(hit.css.length > 0 && hit.css[0].file.startsWith("src/") && hit.css[0].line > 0, "found a real rule: " + JSON.stringify(hit.css[0]));
});
test("contrast: a line that a fixed bar covers is not measured against the bar's colour (a centre-only probe misses a line half under a bar)", () => {
  const { RGBA } = {}; void RGBA;
  const W = 200, H = 40, data = Buffer.alloc(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = (y * W + x) * 4, gold = x >= 100; data[o] = gold ? 0xd2 : 0x0b; data[o + 1] = gold ? 0xae : 0x0e; data[o + 2] = gold ? 0x57 : 0x14; data[o + 3] = 255; }
  const img = { w: W, h: H, data }, ctx2 = { scenario: "s", state: { label: "initial" } };
  const item = o => ({ sel: "p.note", text: "The count is final", rects: [{ x: 10, y: 10, w: 180, h: 16 }], color: [238, 242, 247], alpha: 1, size: 14, bold: false, disabled: false, core: true, svg: false, effects: [], bgImage: false, covered: null, ...o });
  assert.equal(C.judgeContrast([item({})], img, ctx2, null).findings.filter(f => f.check === "contrast.text").length, 1, "uncorrected: the gold half drags the measurement under 4.5:1");
  const cut = C.judgeContrast([item({ covered: "#bar > button", coveredShare: 0.2, clearRects: [{ x: 10, y: 10, w: 90, h: 16 }] })], img, ctx2, null);
  assert.equal(cut.findings.length, 0, "only the uncovered columns are measured; the text over the dark panel passes"); assert.equal(cut.hidden, 0);
  const most = C.judgeContrast([item({ covered: "#bar", coveredShare: 0.6, clearRects: [{ x: 10, y: 10, w: 40, h: 16 }] })], img, ctx2, null);
  assert.equal(most.findings.length, 0); assert.equal(most.hidden, 1, "a line mostly under the bar is counted as hidden here and measured where it is clear");
});
test("contrast: the background is read around the painted glyphs, not across decorations that share the line box (a badge ring, a rule)", () => {
  const W = 100, H = 30, mk = withGlyphs => { const d = Buffer.alloc(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = (y * W + x) * 4; let c = [0x0b, 0x0e, 0x14]; if (x >= 60 && x < 70) c = [0x78, 0x89, 0xa2]; if (withGlyphs && x >= 10 && x < 30 && y >= 10 && y < 20) c = [0xee, 0xf2, 0xf7]; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255; } return { w: W, h: H, data: d }; };
  const item = { sel: "span.hp", text: "?", rects: [{ x: 5, y: 8, w: 85, h: 14 }], color: [238, 242, 247], alpha: 1, size: 14, bold: false, disabled: false, core: true, svg: false, effects: [], bgImage: false, covered: null };
  const ctx2 = { scenario: "s", state: { label: "initial" } };
  const withMask = C.judgeContrast([item], mk(false), ctx2, mk(true)), without = C.judgeContrast([item], mk(false), ctx2, null);
  assert.equal(without.findings.filter(f => f.check === "contrast.text").length, 1, "line-box sampling counts the ring as background");
  assert.equal(withMask.findings.filter(f => f.check === "contrast.text").length, 0, "glyph-pixel sampling does not");
});
test("contrast: a line that touches a fixed bar in a scrolled view is deferred to the view where it is clear, but is still measured at rest", () => {
  const W = 60, H = 30, d = Buffer.alloc(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = (y * W + x) * 4, edge = y < 4; d[o] = edge ? 0x59 : 0x0b; d[o + 1] = edge ? 0x60 : 0x0e; d[o + 2] = edge ? 0x6a : 0x14; d[o + 3] = 255; }
  const img = { w: W, h: H, data: d }, item = { sel: "small.k", text: "Responsibilities", rects: [{ x: 2, y: 1, w: 50, h: 14 }], color: [217, 187, 129], alpha: 1, size: 11.5, bold: false, disabled: false, core: true, svg: false, effects: [], bgImage: false, covered: null, nearBar: true };
  const at = state => C.judgeContrast([item], img, { scenario: "s", state }, null);
  assert.equal(at({ label: "end-of-page", scroll: [0, 900] }).findings.length, 0); assert.equal(at({ label: "end-of-page", scroll: [0, 900] }).hidden, 1);
  assert.equal(at({ label: "initial", scroll: [0, 0] }).findings.length, 1, "at rest the same pixels are a real measurement");
});
