"use strict";
// Mutation testing of the visual detector on a controlled page: each injected defect is confirmed to exist by an independent predicate, then the
// detector must find it AND point at it; legitimate design variations and a no-op must produce nothing new.
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { chromium } = require("playwright");
const S = require("../tools/qa/eval/stats");
const D = require("../tools/qa/eval/detector");
const M = require("../tools/qa/eval/mutate");

const PAGE = "<!doctype html><meta charset=utf-8><style>body{margin:0;font:16px/1.4 Arial;background:#f6f1e7;color:#1b1b1b}header{padding:14px 24px;background:#1f2a37;color:#fff}" +
  "main{padding:24px;width:1100px}section{background:#fffdf8;border:1px solid #cfc7b5;padding:16px;margin:0 0 18px;width:760px}h2{margin:0 0 8px;font-size:22px}h3{margin:12px 0 4px;font-size:17px}p{margin:0 0 8px}" +
  "button{font:16px Arial;padding:10px 18px;margin:4px 8px 4px 0;background:#27476b;color:#fff;border:0;border-radius:4px;min-height:36px}</style>" +
  "<header><strong>Republic test page</strong></header><main>" +
  ["Water quality briefing", "Appointment checklist", "Utility rate schedule", "Public archive index"].map((t, i) =>
    "<section><h2>" + t + "</h2><p>The committee published the record for review on the third reading, with the supporting documents attached below.</p><h3>Effective date " + (i + 1) + "</h3><p>Applies to every district in the state from the first quarter.</p><button>Open record " + (i + 1) + "</button><button>Download summary</button></section>").join("") + "</main>";

let browser, page, det;
test.before(async () => { browser = await chromium.launch({ args: ["--force-color-profile=srgb", "--font-render-hinting=none"] }); det = D.load(path.join(__dirname, "..")); });
test.after(async () => { await browser.close(); });
async function fresh() {
  page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await page.setContent(PAGE); await page.evaluate(() => document.fonts.ready); await page.evaluate(M.LIB);
  return det.inspect(page, "controlled", "clean");
}

test("the controlled page is clean, so every new finding is attributable to the mutation", async () => {
  const base = await fresh(); await page.close();
  assert.equal(base.findings.length, 0, JSON.stringify(base.findings)); assert.equal(base.review.length, 0);
});
const EXPECT_DETECTED = ["contrast", "clip", "duplicateHeading", "emptySection", "occlude"];
for (const family of EXPECT_DETECTED) {
  test("defect '" + family + "' is real, then found, and the finding points at the mutated element", async () => {
    const base = await fresh();
    const r = await M.trial(page, det, { family, kind: "defect", k: 1, scenario: "controlled", baseline: base });
    await page.close();
    assert.equal(r.valid, true, "operator must apply: " + r.why);
    assert.ok(r.familyHit, family + ": a finding of the expected family"); assert.ok(r.detected, family + ": located on the element"); assert.equal(r.misplaced, false);
  });
}
test("tiny painted text and tiny non-inline targets are measured as what they are: tiny text is NOT reported (documented detector gap)", async () => {
  const base = await fresh();
  const tiny = await M.trial(page, det, { family: "tiny", kind: "defect", k: 1, scenario: "controlled", baseline: base });
  assert.equal(tiny.valid, true);
  assert.equal(tiny.detected, false, "text.tiny fires only for text that barely paints; 5 px painted text is not reported. If this starts failing the gap was closed: update the research note");
  await page.close();
});
test("an overflow that a scroll pane would contain is not counted as a missed defect", async () => {
  const base = await fresh();
  await page.evaluate(() => { document.body.style.cssText = "overflow:auto;height:300px;width:600px"; });
  const r = await M.trial(page, det, { family: "overflow", kind: "defect", k: 7, scenario: "controlled", baseline: { findings: [] } });
  await page.close(); void base;
  assert.equal(r.valid, false, "every block that could overflow lies inside the scroll pane");
  assert.match(r.why, /outside a scroll pane|scroll pane/);
});
for (const family of Object.keys(M.LEGIT)) {
  test("legitimate variation '" + family + "' is valid and raises no new finding", async () => {
    const base = await fresh();
    const r = await M.trial(page, det, { family, kind: "legit", k: 2, scenario: "controlled", baseline: base });
    await page.close();
    assert.equal(r.valid, true, "operator must apply: " + r.why); assert.equal(r.flagged, false, JSON.stringify(r.flags));
  });
}
test("a mutation whose independent predicate fails is invalid, not a miss", async () => {
  const base = await fresh();
  await page.evaluate(() => document.querySelectorAll("h2,h3").forEach(h => h.remove()));
  const r = await M.trial(page, det, { family: "duplicateHeading", kind: "defect", k: 0, scenario: "controlled", baseline: base });
  await page.close();
  assert.equal(r.valid, false); assert.equal(r.detected, undefined);
});
test("summaries exclude invalid applications and carry intervals", () => {
  const rec = (family, valid, detected) => ({ kind: "defect", family, valid, detected, familyHit: detected });
  const s = M.summarise([rec("a", true, true), rec("a", true, false), rec("a", false), { kind: "legit", family: "b", valid: true, flagged: false }, { kind: "legit", family: "b", valid: true, flagged: true }]);
  assert.equal(s.defects.a.valid, 2); assert.equal(s.defects.a.invalid, 1); assert.equal(s.defects.a.recall, 0.5); assert.deepEqual(s.defects.a.recallInterval, S.wilson(1, 2));
  assert.equal(s.legit.b.falsePositiveRate, 0.5);
});
test("geometry helpers: overlap and centre tests", () => {
  assert.equal(M.iou({ x: 0, y: 0, w: 10, h: 10 }, { x: 0, y: 0, w: 10, h: 10 }), 1); assert.equal(M.iou({ x: 0, y: 0, w: 10, h: 10 }, { x: 50, y: 50, w: 5, h: 5 }), 0);
  assert.equal(M.centreIn({ x: 4, y: 4, w: 2, h: 2 }, { x: 0, y: 0, w: 10, h: 10 }), true); assert.equal(M.centreIn({ x: 100, y: 4, w: 2, h: 2 }, { x: 0, y: 0, w: 10, h: 10 }, 0), false);
});

// ---- legitimate difference versus inconsistency (consistency.js) ----
const CONS = require("../tools/qa/eval/consistency");
const GROUP = "<!doctype html><meta charset=utf-8><style>body{margin:0;font:16px Arial;background:#fff;color:#111}.chip{display:inline-block;font:600 14px Arial;padding:6px 12px;margin:6px;border-radius:6px;border:1px solid #888}</style><div>" +
  Array.from({ length: 12 }, (_, i) => "<button class=chip>Option " + i + "</button>").join("") + "</div>";
async function consPage() { const p = await browser.newPage({ viewport: { width: 900, height: 400 } }); await p.setContent(GROUP); await p.evaluate(() => document.fonts.ready); return p; }
for (const prop of CONS.PROPS) {
  test("probe: one deviant sibling is an inconsistency, found at that element (" + prop + ")", async () => {
    const p = await consPage(); const r = await CONS.trial(p, { kind: "inconsistent", k: 5, prop }); await p.close();
    assert.equal(r.valid, true); assert.equal(r.detected, true, JSON.stringify(r)); assert.equal(r.located, true); assert.equal(r.elsewhere, 0, "no other element may be blamed");
  });
  test("probe: restyling every sibling together is a legitimate difference and is not flagged (" + prop + ")", async () => {
    const p = await consPage(); const r = await CONS.trial(p, { kind: "restyle", k: 5, prop }); await p.close();
    assert.equal(r.valid, true); assert.equal(r.flagged, false, JSON.stringify(r.flags));
  });
}
test("probe: a screen without a component group is reported invalid, not passed", async () => {
  const p = await browser.newPage({ viewport: { width: 400, height: 300 } }); await p.setContent("<p>Only one paragraph</p>");
  const r = await CONS.trial(p, { kind: "inconsistent", k: 1, prop: "fontSize" }); await p.close(); assert.equal(r.valid, false);
  const s = CONS.summarise([r]); assert.equal(s.inconsistent.valid, 0); assert.equal(s.invalid, 1);
});
test("probe: summaries carry intervals and exclude invalid trials", () => {
  const s = CONS.summarise([{ kind: "inconsistent", prop: "fontSize", valid: true, detected: true, located: true }, { kind: "inconsistent", prop: "fontSize", valid: true, detected: false }, { kind: "restyle", prop: "fontSize", valid: true, flagged: false }, { valid: false, kind: "restyle" }]);
  assert.equal(s.inconsistent.recall, 0.5); assert.deepEqual(s.inconsistent.interval, S.wilson(1, 2)); assert.equal(s.restyle.flagged, 0); assert.equal(s.invalid, 1);
});

// ---- a limitation observed in the audited detector, recorded as an expected behaviour that is not yet true ----
test("a heading half scrolled out of a reachable scroll pane is not a clipping defect", { todo: "#171 flags it as clip.text when an ancestor with overflow:hidden surrounds the pane (seen on the setup wizard, pane walk)" }, async () => {
  const p = await browser.newPage({ viewport: { width: 800, height: 400 } });
  await p.setContent('<body style="margin:0;font:16px sans-serif"><div class="wz" style="position:fixed;inset:0;overflow:hidden"><div id="stp" style="height:100%;overflow:auto;padding:12px 20px"><h2 style="margin:0 0 8px;font:700 28px serif">Choose your portrait</h2><p>Select the person you want to play.</p><div style="height:1500px"></div></div></div></body>');
  await p.evaluate(() => { document.getElementById("stp").scrollTop = 20; });
  const r = await det.inspect(p, "synthetic", "scrolled"); await p.close();
  assert.deepEqual(r.findings.map(f => f.check), []);
});
